import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { SystemSettingsPage } from "@/components/system-settings/system-settings-page"

export default function SystemSettingsRoute() {
  return (
    <DashboardShell title="სისტემური ცვლადები">
      <SystemSettingsPage />
    </DashboardShell>
  )
}
