import { FormNotice } from "@/components/settings/settings-section"

const FIELD_LABELS: Record<string, string> = {
  first_name: "სახელი",
  last_name: "გვარი",
  birth_date: "დაბადების თარიღი",
  phone: "ტელეფონი",
  email: "ელ-ფოსტა",
  address: "ფაქტიური მისამართი",
  legal_address: "იურიდიული მისამართი",
  marital_status: "ოჯახური მდგომარეობა",
}

// The result of fetching the client from B6 (automatic after the lookup): the backend's message and the fields where B6 says something else.
export function B6ImportNotice({ message, differences }: { message: string; differences: string[] }) {
  return (
    <>
      <FormNotice tone="success">{message}</FormNotice>
      {differences.length ? (
        <div className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm">
          B6-ში განსხვავებულია: {differences.map((field) => FIELD_LABELS[field] ?? field).join(", ")}
        </div>
      ) : null}
    </>
  )
}
