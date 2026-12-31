"use client"

import { Field } from "@/components/application-wizard/form-field"
import { type CardProps } from "@/components/application-wizard/wizard-form"
import { Textarea } from "@/components/ui/textarea"

export function OfficerCommentField({ form, errors, set }: CardProps) {
  return (
    <Field id="officer_comment" label="ოფიცრის კომენტარი" error={errors.officer_comment} className="sm:col-span-2">
      <Textarea id="officer_comment" rows={3} value={form.officer_comment} onChange={(event) => set("officer_comment", event.target.value)}
        placeholder="შეიყვანეთ ოფიცრის კომენტარი..." />
    </Field>
  )
}
