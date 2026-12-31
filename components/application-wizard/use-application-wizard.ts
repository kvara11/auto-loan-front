"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"

import { useClientStep } from "@/components/application-wizard/use-client-step"
import { useLoanProducts } from "@/components/application-wizard/use-loan-products"
import { CLIENT_FIELDS, DEFAULT_FORM, type SetField, type WizardErrors, type WizardForm } from "@/components/application-wizard/wizard-form"
import { fromApplication, toApplicationPayload } from "@/components/application-wizard/wizard-payload"
import { clientErrors, mapServerErrors, submitErrors } from "@/components/application-wizard/wizard-validation"
import { fetchApplication, performAction, saveApplication } from "@/lib/applications"
import { getApiErrorMessage, getApiFieldErrors } from "@/lib/axios"
import { type LoanProduct } from "@/lib/loan-products"
import { fetchSettings } from "@/lib/settings"

const PERSONAL_ID = /^\d{11}$/

export type WizardState = ReturnType<typeof useApplicationWizard>

// The new/edit application wizard: step 1 client, step 2 loan + vehicle; "მონახაზად შენახვა"
// saves a Draft (partial is fine), "გაგზავნა რისკებში" saves and submits (T-402, T-409).
export function useApplicationWizard(applicationId?: string, personalId?: string) {
  // A new application from a client page (?personal_id=) starts with that client looked up.
  const prefill = !applicationId && personalId && PERSONAL_ID.test(personalId) ? personalId : ""
  const router = useRouter()
  const client = useClientStep()
  const [form, setForm] = useState<WizardForm>(() => ({ ...DEFAULT_FORM, personal_id: prefill }))
  const [errors, setErrors] = useState<WizardErrors>({})
  const [step, setStep] = useState<1 | 2>(1)
  const [appId, setAppId] = useState<number | null>(null)
  const [applicationNo, setApplicationNo] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string>()
  const [loading, setLoading] = useState(Boolean(applicationId))
  const [banner, setBanner] = useState<string>()
  const [saving, setSaving] = useState<"next" | "draft" | "submit" | null>(null)
  // Max LTV is the administrator's setting: shown read-only, never sent (the server applies it).
  const [maxLtv, setMaxLtv] = useState<string>()
  const [b6Import, setB6Import] = useState(false)
  // Approved applications go to B6 under a product, so the loan type is needed to submit.
  const [productRequired, setProductRequired] = useState(false)
  // Edit mode: the saved loan type stays selectable even if it has been deactivated since.
  const [currentProduct, setCurrentProduct] = useState<LoanProduct | null>(null)
  const products = useLoanProducts(form.loan_product_id, currentProduct)

  const shownForm = useMemo(() => (maxLtv ? { ...form, max_ltv: maxLtv } : form), [form, maxLtv])

  // Edit mode: prefill from the application; only the officer's own Draft/Returned is editable.
  useEffect(() => {
    if (!applicationId) return
    let active = true

    fetchApplication(applicationId)
      .then(({ application, can_edit }) => {
        if (!active) return
        if (!can_edit) {
          setLoadError("ამ განაცხადის რედაქტირება ახლა შეუძლებელია: მხოლოდ საკუთარი მონახაზი ან დაბრუნებული განაცხადი რედაქტირდება.")
          return
        }
        const prefilled = fromApplication(application)
        setForm(prefilled)
        setCurrentProduct(application.loan_product ?? null)
        setAppId(application.id)
        setApplicationNo(application.application_no)
        client.adopt(prefilled, application.client.id)
      })
      .catch((err) => active && setLoadError(getApiErrorMessage(err)))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per id
  }, [applicationId])

  const set: SetField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    if (field === "personal_id") client.clearError()

    // Typing the 11th digit looks the client up (new applications only).
    if (field === "personal_id" && typeof value === "string" && PERSONAL_ID.test(value) && client.status === "idle") {
      void lookup(value)
    }
  }

  // Our registry first; then, by itself, B6: an unknown person is brought in, a known one is linked.
  const lookup = async (personalId = form.personal_id, fromB6 = b6Import) => {
    setBanner(undefined)
    const result = await client.lookup(personalId)
    if (!result) return
    const { fields, linkable } = result
    if (fields) {
      setForm((current) => {
        const merged = { ...current, ...fields }
        client.remember(merged)
        return merged
      })
    }
    if (fromB6 && linkable) await importFromB6(personalId, fields !== null)
  }

  const importFromB6 = async (personalId = form.personal_id, existing = client.status === "existing") => {
    const result = await client.importFromB6(personalId, existing)
    if (!result) return
    setErrors({})
    setBanner(undefined)
    setForm((current) => {
      const registry = { ...current, ...result.fields }
      client.remember(registry)
      if (!result.created) return registry
      // B6 may lack a field the officer has already typed: keep it, "შემდეგი" then saves it.
      const filled = Object.fromEntries(Object.entries(result.fields).filter(([, value]) => value !== "" && value !== false))
      return { ...current, ...filled }
    })
  }

  useEffect(() => {
    let active = true
    fetchSettings()
      .then((data) => {
        if (!active) return false
        setMaxLtv(String(data.limits.max_ltv))
        setB6Import(Boolean(data.b6?.customer_import))
        setProductRequired(Boolean(data.b6?.application_registration))
        return Boolean(data.b6?.customer_import)
      })
      .catch(() => false)
      // After the settings: the lookup continues in B6 only when that is available.
      .then((fromB6) => {
        if (active && prefill) void lookup(prefill, fromB6)
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, [])

  // "კლიენტის მოხსნა": takes the client off this form (the client itself isn't touched) and starts a new lookup.
  const resetClient = () => {
    client.reset()
    setForm((current) => ({ ...current, ...Object.fromEntries(CLIENT_FIELDS.map((field) => [field, DEFAULT_FORM[field]])) }))
    setErrors({})
  }

  const fail = (err: unknown) => {
    const fieldErrors = mapServerErrors(getApiFieldErrors(err))
    setErrors(fieldErrors)
    setBanner(getApiErrorMessage(err))
  }

  // Saves the client (step 1); returns false when step 1 isn't valid.
  const saveClientStep = async () => {
    const found = clientErrors(form)
    if (Object.keys(found).length) {
      setErrors(found)
      setStep(1)
      return null
    }
    // An unfinished lookup: POST /api/clients would return an existing client and drop what was typed.
    if (client.status === "idle") {
      setStep(1)
      setBanner("ჯერ მოძებნეთ კლიენტი პირადი ნომრით („ძებნა“).")
      return null
    }
    return client.save(form)
  }

  const run = async (kind: "next" | "draft" | "submit", work: () => Promise<void>) => {
    setSaving(kind)
    setBanner(undefined)
    try {
      await work()
    } catch (err) {
      fail(err)
    } finally {
      setSaving(null)
    }
  }

  const next = () => run("next", async () => {
    if (await saveClientStep()) setStep(2)
  })

  const persist = async () => {
    const clientId = await saveClientStep()
    if (!clientId) return null
    const saved = await saveApplication(appId, { ...toApplicationPayload(form, products.rules), client_id: clientId })
    setAppId(saved.id)
    return saved.id
  }

  const saveDraft = () => run("draft", async () => {
    const id = await persist()
    if (id) router.push(`/dashboard/applications/${id}`)
  })

  const submit = () => run("submit", async () => {
    const missing = { ...clientErrors(form), ...submitErrors(form, products.rules, productRequired) }
    if (Object.keys(missing).length) {
      setErrors(missing)
      setBanner("შეავსეთ მონიშნული ველები რისკებში გაგზავნამდე.")
      return
    }
    const id = await persist()
    if (!id) return
    await performAction(id, "submit")
    router.push(`/dashboard/applications/${id}`)
  })

  return {
    form: shownForm, errors, set, step, setStep, client, lookup, resetClient, next, saveDraft, submit,
    saving, banner, loading, loadError, isEdit: Boolean(applicationId), applicationNo,
    b6Import, importFromB6, products, productRequired,
  }
}
