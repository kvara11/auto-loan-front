"use client"

import { useEffect, useState } from "react"
import { RefreshCw } from "lucide-react"

import { FormNotice, SettingsSection } from "@/components/settings/settings-section"
import { LoanProductsList } from "@/components/system-settings/loan-products-list"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getEnvelopeErrorMessage } from "@/lib/axios"
import { formatDateTime } from "@/lib/format"
import { fetchLoanProductCatalog, syncLoanProducts, type B6Status, type LoanProductCatalog } from "@/lib/loan-products"
import { cn } from "@/lib/utils"

type Notice = { tone: "error" | "success"; text: string }

const STATUS: Record<B6Status, { label: string; variant: "inactive" | "warning" | "success" }> = {
  disabled: { label: "გამორთულია", variant: "inactive" },
  unconfigured: { label: "არ არის კონფიგურირებული", variant: "warning" },
  mock: { label: "სატესტო პასუხები", variant: "warning" },
  ready: { label: "მზადაა", variant: "success" },
}

// Administrator (reference-data.manage): the loan types mirrored from B6, refreshed on a schedule (b6:sync) or by hand.
export function LoanProductsCard() {
  const [catalog, setCatalog] = useState<LoanProductCatalog>()
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [notice, setNotice] = useState<Notice>()

  useEffect(() => {
    let active = true
    fetchLoanProductCatalog()
      .then((data) => active && setCatalog(data))
      .catch((error) => active && setNotice({ tone: "error", text: getEnvelopeErrorMessage(error, "სესხის ტიპების ჩატვირთვა ვერ მოხერხდა.") }))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const sync = async () => {
    setSyncing(true)
    setNotice(undefined)
    try {
      const { changes, message, ...data } = await syncLoanProducts()
      setCatalog(data)
      setNotice({
        tone: "success",
        text: `${message} დაემატა: ${changes.added}, შეიცვალა: ${changes.updated}, გაითიშა: ${changes.deactivated}.`,
      })
    } catch (error) {
      setNotice({ tone: "error", text: getEnvelopeErrorMessage(error, "სესხის ტიპების განახლება ვერ მოხერხდა.") })
    } finally {
      setSyncing(false)
    }
  }

  return (
    <SettingsSection
      title="სესხის ტიპები (B6)"
      description="ტიპები B6-დან იტვირთება და აქ არ რედაქტირდება. ტიპი განსაზღვრავს განაცხადის ფორმის ველებს."
      footer={
        <Button type="button" className="h-10" onClick={() => void sync()} disabled={syncing || !catalog || !["ready", "mock"].includes(catalog.b6_status)}>
          <RefreshCw className={cn("size-4", syncing && "animate-spin")} />
          {syncing ? "ახლდება..." : "განახლება B6-დან"}
        </Button>
      }
    >
      {notice ? <FormNotice tone={notice.tone}>{notice.text}</FormNotice> : null}
      {loading ? <Skeleton className="h-28 rounded-lg" aria-busy="true" /> : null}
      {catalog ? (
        <>
          <dl className="flex flex-col gap-2 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-muted-foreground">B6-თან კავშირი</dt>
              <dd>
                <Badge variant={STATUS[catalog.b6_status].variant}>{STATUS[catalog.b6_status].label}</Badge>
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted-foreground">აქტიური ტიპები</dt>
              <dd className="font-semibold tabular-nums">{catalog.loan_products.filter((product) => product.is_active).length}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted-foreground">ბოლო განახლება</dt>
              <dd className="font-semibold tabular-nums">{formatDateTime(catalog.last_synced_at)}</dd>
            </div>
          </dl>
          <LoanProductsList products={catalog.loan_products} />
        </>
      ) : null}
    </SettingsSection>
  )
}
