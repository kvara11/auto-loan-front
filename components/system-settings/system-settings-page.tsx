"use client"

import { useEffect, useState } from "react"
import { Save } from "lucide-react"

import { FormNotice, SettingsSection } from "@/components/settings/settings-section"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getApiErrorMessage } from "@/lib/axios"
import { fetchMaxLtv, saveMaxLtv } from "@/lib/system-settings"

type Notice = { tone: "error" | "success"; text: string }

// Administrator: the global Max LTV (%). Every application's LTV is compared with it on the server.
export function SystemSettingsPage() {
  const [saved, setSaved] = useState("")
  const [draft, setDraft] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<Notice>()

  useEffect(() => {
    let active = true
    fetchMaxLtv()
      .then((value) => {
        if (!active) return
        setSaved(value)
        setDraft(value)
      })
      .catch((error) => active && setNotice({ tone: "error", text: getApiErrorMessage(error) || "პარამეტრების ჩატვირთვა ვერ მოხერხდა." }))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const handleSave = async () => {
    setSaving(true)
    setNotice(undefined)
    try {
      const message = await saveMaxLtv(draft.trim())
      setSaved(draft.trim())
      setNotice({ tone: "success", text: message || "პარამეტრი შენახულია." })
    } catch (error) {
      setNotice({ tone: "error", text: getApiErrorMessage(error) || "პარამეტრის შენახვა ვერ მოხერხდა." })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-xl">
      <SettingsSection
        title="Max LTV"
        description="მაქსიმალური დასაშვები LTV (%). ზღვარს ზემოთ განაცხადს გაფრთხილება ეძლევა, თუმცა შენახვა და გაგზავნა არ იბლოკება. ცვლილება ჩანს ცვლილებების ჟურნალში."
        footer={
          <Button type="button" className="h-10" onClick={handleSave} disabled={loading || saving || draft.trim() === "" || draft.trim() === saved}>
            <Save className="size-4" />
            {saving ? "ინახება..." : "შენახვა"}
          </Button>
        }
      >
        {notice ? <FormNotice tone={notice.tone}>{notice.text}</FormNotice> : null}
        <div className="space-y-2">
          <Label htmlFor="max_ltv">მაქს. LTV (%)</Label>
          <Input
            id="max_ltv"
            className="h-10 max-w-40 tabular-nums"
            type="number"
            inputMode="decimal"
            min={1}
            max={100}
            step="0.01"
            disabled={loading}
            value={draft}
            onChange={(event) => {
              setNotice(undefined)
              setDraft(event.target.value)
            }}
          />
          <p className="text-xs text-muted-foreground">1-დან 100-მდე. ახალი მნიშვნელობა გამოიყენება განაცხადის შემდეგ შენახვაზე ან გაგზავნაზე.</p>
        </div>
      </SettingsSection>
    </div>
  )
}
