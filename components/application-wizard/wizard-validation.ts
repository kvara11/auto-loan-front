import { toNumber, type WizardErrors, type WizardForm } from "@/components/application-wizard/wizard-form"
import { type ProductForm } from "@/lib/loan-products"

const REQUIRED = "სავალდებულო ველი"

// Step 1: the client. The backend requires names; the officer's process also needs these.
export function clientErrors(form: WizardForm): WizardErrors {
  const errors: WizardErrors = {}

  if (!/^\d{11}$/.test(form.personal_id)) errors.personal_id = "პირადი ნომერი უნდა შედგებოდეს 11 ციფრისგან"
  for (const field of ["first_name", "last_name", "birth_date", "phone"] as const) {
    if (!form[field].trim()) errors[field] = REQUIRED
  }
  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = "იმეილის ფორმატი არასწორია"

  return errors
}

// Submitting to risks: mirrors ApplicationWorkflowService::missingForSubmit() and the loan type's required
// fields. The backend stays the authority (its 424 errors, limits included, are shown on the same fields).
export function submitErrors(form: WizardForm, rules: ProductForm, productRequired: boolean): WizardErrors {
  const errors: WizardErrors = {}
  const positive = [
    "requested_amount", "loan_term_months",
    ...(rules.payment_day ? ["payment_day"] as const : []),
    ...(rules.vehicle ? ["car_year", "market_value"] as const : []),
  ] as const

  for (const field of positive) {
    if (!((toNumber(form[field]) ?? 0) > 0)) errors[field] = REQUIRED
  }
  if (toNumber(form.annual_interest_rate) === undefined) errors.annual_interest_rate = REQUIRED
  if (rules.vehicle) {
    for (const field of ["car_make_id", "car_model_id", "fuel_type_id", "transmission_id"] as const) {
      if (!form[field]) errors[field] = REQUIRED
    }
  }
  if (productRequired && !form.loan_product_id) errors.loan_product_id = REQUIRED
  for (const { code, required } of rules.attributes) {
    if (required && !form.product_attributes[code]?.length) errors[`product_attributes.${code}`] = REQUIRED
  }

  return errors
}

// Backend 424 keys → form fields: "income.monthly_income" → "monthly_income",
// "income.lease_items.0.amount" → "lease_income_items" (shown under the lease list).
export function mapServerErrors(errors: Record<string, string>): WizardErrors {
  const mapped: WizardErrors = {}

  for (const [key, message] of Object.entries(errors)) {
    const field = key.startsWith("income.lease_items")
      ? "lease_income_items"
      : key === "income.source_type"
        ? "income_source_type"
        : key.replace(/^income\./, "")
    mapped[field] ??= message
  }

  return mapped
}
