import { FileOutput, Users } from "lucide-react"
import type { ReactNode } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

// Features with no backend yet: disabled with a "მალე" badge, never faked (same pattern as the wizard).
export function SoonButton({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <Button type="button" variant="outline" className="h-10" disabled title="მალე">
      {icon}
      {children}
      <Badge variant="info">მალე</Badge>
    </Button>
  )
}

// Document generation (Q-12, templates pending) and, for the risk reviewer, escalation to the committee (Q-04/Q-05).
export function SoonActions({ canDecide }: { canDecide: boolean }) {
  return (
    <>
      {canDecide ? <SoonButton icon={<Users className="size-4" />}>კომიტეტზე გატანა</SoonButton> : null}
      <SoonButton icon={<FileOutput className="size-4" />}>დოკუმენტების გენერაცია</SoonButton>
    </>
  )
}
