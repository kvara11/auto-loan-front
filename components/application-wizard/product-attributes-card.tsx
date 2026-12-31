"use client"

import { Field, numberInputProps } from "@/components/application-wizard/form-field"
import { type CardProps, type WizardForm } from "@/components/application-wizard/wizard-form"
import { WizardSection } from "@/components/application-wizard/wizard-section"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { type ProductAttribute } from "@/lib/loan-products"
import { cn } from "@/lib/utils"

type AttributeValue = WizardForm["product_attributes"][string]

// Radix Select can't use "" as an item value.
const NONE = "none"

const YES_NO = [{ value: "true", label: "კი" }, { value: "false", label: "არა" }]

function AttributeInput({ attribute, value, invalid, onChange }: {
  attribute: ProductAttribute
  value: AttributeValue
  invalid: boolean
  onChange: (value: AttributeValue) => void
}) {
  const id = `product_attributes.${attribute.code}`
  const text = typeof value === "string" ? value : ""

  if (attribute.multiple) {
    const chosen = Array.isArray(value) ? value : []
    return (
      <div id={id} role="group" aria-label={attribute.name} className="flex flex-wrap gap-x-5">
        {attribute.values.map((option) => (
          <label key={option} className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
            <Checkbox
              checked={chosen.includes(option)}
              onChange={(event) => onChange(event.target.checked ? [...chosen, option] : chosen.filter((item) => item !== option))}
            />
            {option}
          </label>
        ))}
      </div>
    )
  }

  if (attribute.values.length || attribute.type === "boolean") {
    const options = attribute.values.length ? attribute.values.map((option) => ({ value: option, label: option })) : YES_NO
    return (
      <Select value={text || NONE} onValueChange={(next) => onChange(next === NONE ? "" : next)}>
        <SelectTrigger id={id} className="h-10 w-full" aria-invalid={invalid}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>არ არის არჩეული</SelectItem>
          {options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
        </SelectContent>
      </Select>
    )
  }

  const numeric = attribute.type === "number" ? numberInputProps("decimal") : attribute.type === "integer" ? numberInputProps("integer") : {}
  return (
    <Input
      id={id}
      type={attribute.type === "date" ? "date" : undefined}
      maxLength={attribute.type === "text" ? 1000 : undefined}
      value={text}
      onChange={(event) => onChange(event.target.value)}
      aria-invalid={invalid}
      {...numeric}
      className={cn("h-10", numeric.className)}
    />
  )
}

// The chosen loan type's own fields; the list comes from B6 (ApplicationAttributes), so a new type needs no new form.
export function ProductAttributesCard({ form, errors, set, attributes }: CardProps & { attributes: ProductAttribute[] }) {
  return (
    <WizardSection title="სესხის ტიპის დამატებითი მონაცემები" description="ველები დამოკიდებულია არჩეულ სესხის ტიპზე.">
      {attributes.map((attribute) => {
        const key = `product_attributes.${attribute.code}`
        return (
          <Field key={attribute.code} id={key} label={attribute.name} required={attribute.required} error={errors[key]} className={cn(attribute.multiple && "sm:col-span-2")}>
            <AttributeInput
              attribute={attribute}
              value={form.product_attributes[attribute.code] ?? ""}
              invalid={Boolean(errors[key])}
              onChange={(value) => set("product_attributes", { ...form.product_attributes, [attribute.code]: value })}
            />
          </Field>
        )
      })}
    </WizardSection>
  )
}
