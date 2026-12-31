"use client"

import { useEffect, useRef, useState } from "react"
import { RefreshCw } from "lucide-react"

import { type B6Registration } from "@/components/applications/applications-types"
import { FormNotice } from "@/components/settings/settings-section"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { fetchApplication, sendToB6 } from "@/lib/applications"
import { getEnvelopeErrorMessage } from "@/lib/axios"
import { formatDateTime } from "@/lib/format"

const STATES: Record<B6Registration["state"], { label: string; variant: "inactive" | "info" | "success" | "destructive" }> = {
  not_sent: { label: "არ არის გაგზავნილი", variant: "inactive" },
  queued: { label: "რიგშია", variant: "info" },
  sending: { label: "იგზავნება", variant: "info" },
  registered: { label: "რეგისტრირებულია", variant: "success" },
  failed: { label: "ვერ გაიგზავნა", variant: "destructive" },
}

const POLL_MS = 3000
const MAX_POLLS = 20

type B6CardProps = { applicationId: number; b6: B6Registration; onChange: (b6: B6Registration) => void }

// Where the approved application stands in B6. Approval sends it by itself (a queued job on the backend);
// the button is for repeating a failed attempt.
export function B6Card({ applicationId, b6, onChange }: B6CardProps) {
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string>()
  const polls = useRef(0)
  const waiting = b6.state === "queued" || b6.state === "sending"

  // Follow the background job for a minute; after that a page reload shows the result.
  // `b6` is a new object after every answer, which schedules the next check.
  useEffect(() => {
    if (!waiting) {
      polls.current = 0
      return
    }
    if (polls.current >= MAX_POLLS) return
    let active = true
    const timer = setTimeout(() => {
      polls.current += 1
      fetchApplication(applicationId)
        .then((details) => active && onChange(details.b6 ?? { ...b6 }))
        .catch(() => active && onChange({ ...b6 }))
    }, POLL_MS)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [applicationId, b6, onChange, waiting])

  const send = async () => {
    setSending(true)
    setError(undefined)
    try {
      onChange(await sendToB6(applicationId))
    } catch (err) {
      setError(getEnvelopeErrorMessage(err, "B6-ში გაგზავნა ვერ მოხერხდა."))
    } finally {
      setSending(false)
    }
  }

  const state = STATES[b6.state]

  return (
    <section className="flex flex-col gap-3 rounded-xl border bg-card p-5 shadow-sm sm:p-[22px]">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-[17px] font-semibold">B6</h2>
        {b6.is_test ? <Badge variant="warning">სატესტო</Badge> : null}
        <Badge variant={state.variant}>{state.label}</Badge>
      </div>
      {b6.is_test ? <p className="text-xs text-muted-foreground">პასუხები სატესტო ფაილებიდანაა, რეალურ B6-ში არაფერი იგზავნება.</p> : null}
      {b6.remote_state_label ? (
        <p className="text-sm">
          სტატუსი B6-ში: <span className="font-semibold">{b6.remote_state_label}</span>
          {b6.remote_checked_at ? <span className="block text-xs text-muted-foreground tabular-nums">შემოწმდა {formatDateTime(b6.remote_checked_at)}</span> : null}
        </p>
      ) : null}
      {b6.error ? <FormNotice tone="error">{b6.error}</FormNotice> : null}
      {error ? <FormNotice tone="error">{error}</FormNotice> : null}
      {b6.can_send ? (
        <Button type="button" variant="outline" className="h-10 self-start" onClick={() => void send()} disabled={sending}>
          <RefreshCw className="size-4" />
          {b6.state === "not_sent" ? "B6-ში გაგზავნა" : "თავიდან გაგზავნა"}
        </Button>
      ) : null}
    </section>
  )
}
