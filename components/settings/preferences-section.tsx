"use client"

import { useState, type ReactNode } from "react"
import { Save, Volume2 } from "lucide-react"

import { FormNotice, SettingsSection } from "@/components/settings/settings-section"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getAuthUser, saveAuthUser } from "@/lib/auth-storage"
import { getApiErrorMessage } from "@/lib/axios"
import { updatePreferences, type Preferences } from "@/lib/settings"
import { applyTheme, setStoredTheme } from "@/lib/ui-preferences"

const EDITABLE_KEYS = ["theme", "alert_sound"] as const

export function PreferencesSection({ preferences }: { preferences: Preferences }) {
  const [saved, setSaved] = useState(preferences)
  const [draft, setDraft] = useState(preferences)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string }>()

  const isDirty = EDITABLE_KEYS.some((key) => draft[key] !== saved[key])
  const update = <Key extends keyof Preferences>(key: Key, value: Preferences[Key]) => {
    setNotice(undefined)
    setDraft((current) => ({ ...current, [key]: value }))
  }

  const handleSave = async () => {
    setSaving(true)
    setNotice(undefined)
    try {
      const { theme, alert_sound } = draft
      const response = await updatePreferences({ theme, alert_sound })
      const next = response.preferences ?? draft

      setSaved(next)
      setDraft(next)
      // The theme takes effect only once it is saved.
      applyTheme(next.theme)
      setStoredTheme(next.theme)
      // The bell reads the sound setting from the cached user.
      const user = getAuthUser()
      if (user) {
        saveAuthUser({ ...user, settings: { alert_sound: next.alert_sound ? 1 : 0 } })
      }
      setNotice({ tone: "success", text: response.message || "პარამეტრები შენახულია." })
    } catch (error) {
      setNotice({ tone: "error", text: getApiErrorMessage(error) || "პარამეტრების შენახვა ვერ მოხერხდა." })
    } finally {
      setSaving(false)
    }
  }

  return (
    <SettingsSection
      title="ინტერფეისის პარამეტრები"
      description="თემა და ხმოვანი სიგნალი."
      footer={
        <Button type="button" className="h-10" disabled={!isDirty || saving} onClick={handleSave}>
          <Save className="size-4" />
          {saving ? "ინახება..." : "შენახვა"}
        </Button>
      }
    >
      <div className="space-y-2">
        <Label htmlFor="theme">თემა</Label>
        <Select value={draft.theme} onValueChange={(value) => update("theme", value === "dark" ? "dark" : "light")}>
          <SelectTrigger id="theme" className="h-10 w-full sm:w-60">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="light">ღია</SelectItem>
            <SelectItem value="dark">მუქი</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <ToggleRow
        icon={<Volume2 className="text-muted-foreground size-4" />}
        title="ხმოვანი სიგნალი"
        description="ხმა ახალი შეტყობინების მოსვლისას"
        active={draft.alert_sound}
        onToggle={() => update("alert_sound", !draft.alert_sound)}
      />

      {notice ? <FormNotice tone={notice.tone}>{notice.text}</FormNotice> : null}
    </SettingsSection>
  )
}

function ToggleRow({ icon, title, description, active, onToggle }: {
  icon: ReactNode
  title: string
  description: string
  active: boolean
  onToggle: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
      <div className="flex items-center gap-3">
        {icon}
        <div>
          <p className="text-sm font-medium sm:text-base">{title}</p>
          <p className="text-muted-foreground text-xs sm:text-sm">{description}</p>
        </div>
      </div>
      <Button type="button" variant={active ? "default" : "outline"} className="h-10 min-w-28" aria-pressed={active} onClick={onToggle}>
        {active ? "ჩართული" : "გამორთული"}
      </Button>
    </div>
  )
}
