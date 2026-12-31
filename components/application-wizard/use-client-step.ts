"use client"

import { useState } from "react"
import { isAxiosError } from "axios"

import { clientFormFields, toClientPayload } from "@/components/application-wizard/wizard-payload"
import { type WizardForm } from "@/components/application-wizard/wizard-form"
import { api, getEnvelopeErrorMessage } from "@/lib/axios"
import { importClientFromB6 } from "@/lib/clients"

export type LookupStatus = "idle" | "existing" | "new"

type ClientRecord = Partial<Record<keyof WizardForm, unknown>> & { id: number; b6_linked?: boolean }

// Step 1: find the client by personal ID, then create it or save its changes (shared registry, Q-17).
export function useClientStep() {
  const [status, setStatus] = useState<LookupStatus>("idle")
  const [clientId, setClientId] = useState<number | null>(null)
  const [snapshot, setSnapshot] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  // A failed lookup or B6 import; a successful import leaves its message and the differing fields.
  const [error, setError] = useState<string>()
  const [imported, setImported] = useState<{ message: string; differences: string[] }>()

  // Whether the found client can still be linked to B6 (offered only for a looked-up client).
  const [linkable, setLinkable] = useState(false)
  const [missingInB6, setMissingInB6] = useState(false)

  // Takes a registry client; returns its fields to merge into the form.
  const found = (client: ClientRecord) => {
    // The typed personal ID stays as entered.
    const fields = clientFormFields(client)
    delete fields.personal_id
    setClientId(client.id)
    setStatus("existing")
    setLinkable(client.b6_linked === false)
    return fields
  }

  // What the registry says: the found client's fields, a new client, or null for a failed lookup (status stays "idle").
  const lookup = async (personalId: string): Promise<{ fields: Partial<WizardForm> | null; linkable: boolean } | null> => {
    setLoading(true)
    setError(undefined)
    try {
      const response = await api.get<{ client?: ClientRecord }>(`/api/clients/personal/${encodeURIComponent(personalId)}`)
      const client = response.data?.client
      if (!client?.id) {
        setStatus("new")
        return { fields: null, linkable: true }
      }

      return { fields: found(client), linkable: client.b6_linked === false }
    } catch (err) {
      // Only a 404 means "not registered"; anything else must not look like a new client.
      if (isAxiosError(err) && err.response?.status === 404) {
        setStatus("new")
        return { fields: null, linkable: true }
      }
      setError(getEnvelopeErrorMessage(err, "კლიენტის მოძიება ვერ მოხერხდა. სცადეთ თავიდან."))
      return null
    } finally {
      setLoading(false)
    }
  }

  // Runs by itself after a lookup; the buttons repeat it after an error. The API creates or links the client.
  // null on failure (nothing is lost). `existing`: the client is already in the registry.
  const importFromB6 = async (personalId: string, existing: boolean) => {
    setLoading(true)
    setError(undefined)
    try {
      const { client, outcome, differences, message } = await importClientFromB6(personalId)
      setImported({ message, differences })
      // An existing client is only linked: the form, with any unsaved edits, stays as it is.
      const fields = found(client)
      return existing ? null : { fields, created: outcome === "created" }
    } catch (err) {
      // Not in B6 either: an ordinary new client, registered there when the application is approved.
      if (isAxiosError(err) && err.response?.status === 404) setMissingInB6(true)
      else setError(getEnvelopeErrorMessage(err, existing ? "B6-თან დაკავშირება ვერ მოხერხდა." : "B6-დან წამოღება ვერ მოხერხდა. შეავსეთ მონაცემები ხელით."))
      return null
    } finally {
      setLoading(false)
    }
  }

  const clearError = () => setError(undefined)

  // Edit mode: the application's client is fixed.
  const adopt = (form: WizardForm, id: number) => {
    setClientId(id)
    setStatus("existing")
    setSnapshot(JSON.stringify(toClientPayload(form)))
  }

  const remember = (form: WizardForm) => setSnapshot(JSON.stringify(toClientPayload(form)))

  const reset = () => {
    setStatus("idle")
    setClientId(null)
    setSnapshot(null)
    setLinkable(false)
    setMissingInB6(false)
    setError(undefined)
    setImported(undefined)
  }

  // Creates or updates the client when needed; returns its id. Throws the API error (424 → fields).
  const save = async (form: WizardForm): Promise<number> => {
    setError(undefined)
    const payload = toClientPayload(form)
    const current = JSON.stringify(payload)

    if (clientId && status === "existing") {
      if (current !== snapshot) {
        await api.put(`/api/clients/${clientId}`, payload)
        setSnapshot(current)
      }
      return clientId
    }

    const response = await api.post<{ client?: { id: number } }>("/api/clients", payload)
    const id = response.data?.client?.id
    if (!id) throw new Error(response.message || "კლიენტის შენახვა ვერ მოხერხდა")

    setClientId(id)
    setStatus("existing")
    setSnapshot(current)
    return id
  }

  return { status, clientId, loading, linkable, missingInB6, error, imported, lookup, importFromB6, clearError, adopt, remember, reset, save }
}
