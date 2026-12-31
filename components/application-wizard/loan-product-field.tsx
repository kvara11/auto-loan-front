"use client"

import { Field } from "@/components/application-wizard/form-field"
import { type LoanProductsState } from "@/components/application-wizard/use-loan-products"
import { type CardProps } from "@/components/application-wizard/wizard-form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { type NumberRange, type ProductForm } from "@/lib/loan-products"
import { formatNumber } from "@/lib/format"

// Radix Select can't use "" as an item value.
const NONE = "none"

function rangeText(label: string, range: NumberRange | null, unit = "") {
  if (!range) return null
  const from = range.min === null ? null : `${formatNumber(range.min)}${unit}-დან`
  const to = range.max === null ? null : `${formatNumber(range.max)}${unit}-მდე`
  return `${label}: ${[from, to].filter(Boolean).join(" ")}`
}

// The type's limits; the backend checks them when the application is submitted.
const limitsText = (rules: ProductForm) => [
  rangeText("თანხა", rules.amount_range, " ₾"),
  rangeText("განაკვეთი", rules.interest_rate_range, "%"),
  rules.payment_day ? rangeText("გადახდის დღე", rules.payment_day_range) : null,
].filter(Boolean).join(" · ")

// "სესხის ტიპი": decides which cards and fields the form shows. Required once applications are sent to B6.
export function LoanProductField({ form, errors, set, products, required }: CardProps & { products: LoanProductsState; required: boolean }) {
  const { options, failed, empty, rules } = products
  const hint = failed
    ? "სესხის ტიპები ვერ ჩაიტვირთა. განაცხადის შენახვა ტიპის გარეშეც შეიძლება."
    : empty
      ? "სესხის ტიპები ჯერ არ არის ჩატვირთული B6-დან."
      : limitsText(rules)

  return (
    <Field id="loan_product_id" label="სესხის ტიპი" required={required} error={errors.loan_product_id} className="sm:col-span-2">
      <Select
        value={form.loan_product_id ? String(form.loan_product_id) : NONE}
        onValueChange={(value) => set("loan_product_id", value === NONE ? 0 : Number(value))}
        disabled={options.length === 0}
      >
        <SelectTrigger id="loan_product_id" className="h-10 w-full" aria-invalid={Boolean(errors.loan_product_id)}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>არ არის არჩეული</SelectItem>
          {options.map((product) => (
            <SelectItem key={product.id} value={String(product.id)}>
              {product.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </Field>
  )
}
