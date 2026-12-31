import { type ApplicationRecord } from "@/components/applications/applications-types"
import { InfoCard } from "@/components/application-detail/info-card"
import { type ProductAttribute } from "@/lib/loan-products"
import { formatDate, formatNumber } from "@/lib/format"

function display(attribute: ProductAttribute, value: string | number | boolean | string[] | null | undefined) {
  if (value === null || value === undefined || value === "") return null
  if (Array.isArray(value)) return value.join(", ")
  if (typeof value === "boolean") return value ? "კი" : "არა"
  if (attribute.type === "date") return formatDate(String(value))
  if (!attribute.values.length && (attribute.type === "number" || attribute.type === "integer")) return formatNumber(value)
  return String(value)
}

// The loan type's own fields; nothing when the type has none.
export function ProductAttributesInfo({ app }: { app: ApplicationRecord }) {
  const attributes = app.loan_product?.form.attributes ?? []
  if (attributes.length === 0) return null

  return (
    <InfoCard
      title="სესხის ტიპის დამატებითი მონაცემები"
      items={attributes.map((attribute) => ({
        label: attribute.name,
        value: display(attribute, app.product_attributes?.[attribute.code]),
        numeric: attribute.type !== "text",
      }))}
    />
  )
}
