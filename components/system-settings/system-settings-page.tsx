import { LoanProductsCard } from "@/components/system-settings/loan-products-card"
import { MaxLtvCard } from "@/components/system-settings/max-ltv-card"

export function SystemSettingsPage() {
  return (
    <div className="flex max-w-xl flex-col gap-5">
      <MaxLtvCard />
      <LoanProductsCard />
    </div>
  )
}
