"use client"

import { useEffect, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { type UserRecord } from "@/components/users/users-types"
import { api, getEnvelopeErrorMessage } from "@/lib/axios"
import { API_ROUTES } from "@/lib/routes"
import { fetchSettings } from "@/lib/settings"

type UserB6LinkProps = { user: UserRecord; onChanged: (userId: string, linked: boolean) => void }

// In the edit dialog: which B6 user this is. An officer whose B6 login equals the username here is linked by itself
// when their first application goes to B6; this is for a different login. Hidden while B6 is off.
export function UserB6Link({ user, onChanged }: UserB6LinkProps) {
  const [ready, setReady] = useState(false)
  // Kept locally: changing the dialog's user would reset the form being edited.
  const [linked, setLinked] = useState(user.b6Linked)
  const [login, setLogin] = useState(user.username)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  useEffect(() => {
    let active = true
    fetchSettings()
      .then((data) => active && setReady(Boolean(data.b6?.ready)))
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  if (!ready) return null

  const change = async (next: boolean) => {
    setBusy(true)
    setError(undefined)
    try {
      const url = API_ROUTES.admin.userB6Link(user.id)
      await (next ? api.post(url, { login_name: login.trim() }) : api.delete(url))
      setLinked(next)
      onChanged(user.id, next)
    } catch (err) {
      setError(getEnvelopeErrorMessage(err, "B6-თან კავშირის შეცვლა ვერ მოხერხდა."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2 rounded-lg border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Label htmlFor="b6_login" className="mr-auto">B6 მომხმარებელი</Label>
        <Badge variant={linked ? "success" : "inactive"}>{linked ? "დაკავშირებულია" : "არ არის დაკავშირებული"}</Badge>
      </div>
      {linked ? (
        <Button type="button" variant="outline" className="h-10" disabled={busy} onClick={() => void change(false)}>
          კავშირის გაუქმება
        </Button>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input id="b6_login" className="h-10" autoComplete="off" maxLength={100} value={login} onChange={(event) => setLogin(event.target.value)} placeholder="სახელი B6-ში (LoginName)" />
          <Button type="button" variant="outline" className="h-10" disabled={busy || !login.trim()} onClick={() => void change(true)}>
            დაკავშირება
          </Button>
        </div>
      )}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  )
}
