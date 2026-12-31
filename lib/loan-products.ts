import { api } from "@/lib/axios"
import { API_ROUTES } from "@/lib/routes"

// Loan types: the API's local mirror of B6 LoanProduct. The B6 id is never shown or sent by the frontend.
export type NumberRange = { min: number | null; max: number | null }

// A field that only this loan type has. A non-empty `values` makes it a choice.
export type ProductAttribute = {
  code: string
  name: string
  required: boolean
  type: "text" | "number" | "integer" | "boolean" | "date"
  values: string[]
  multiple: boolean
}

// What a loan type asks for (the API's LoanProductForm): which sections apply, its limits and its own fields.
export type ProductForm = {
  vehicle: boolean
  co_borrower: boolean
  purpose: boolean
  payment_day: boolean
  payment_day_range: NumberRange | null
  amount_range: NumberRange | null
  interest_rate_range: NumberRange | null
  attributes: ProductAttribute[]
}

// Mirrors LoanProductForm::DEFAULT: an application without a loan type is an auto loan.
export const DEFAULT_PRODUCT_FORM: ProductForm = {
  vehicle: true, co_borrower: true, purpose: true, payment_day: true,
  payment_day_range: null, amount_range: null, interest_rate_range: null, attributes: [],
}

export type LoanProduct = { id: number; code: string | null; name: string; form: ProductForm }

// "mock": the API answers from its JSON test files instead of B6.
export type B6Status = "disabled" | "unconfigured" | "mock" | "ready"

export type LoanProductCatalog = {
  loan_products: Array<Omit<LoanProduct, "form"> & { is_active: boolean }>
  b6_status: B6Status
  last_synced_at: string | null
}

export type LoanProductChanges = { added: number; updated: number; deactivated: number }

// Active types only, for the application form.
export async function fetchLoanProducts() {
  const response = await api.get<{ loan_products?: LoanProduct[] }>(API_ROUTES.loanProducts)
  if (!response.success) throw new Error(response.message || "სესხის ტიპების ჩატვირთვა ვერ მოხერხდა")

  return response.data?.loan_products ?? []
}

// The administrator's view (reference-data.manage): every type plus the B6 state.
export async function fetchLoanProductCatalog() {
  const response = await api.get<LoanProductCatalog>(API_ROUTES.admin.loanProducts)
  if (!response.success || !response.data) throw new Error(response.message || "სესხის ტიპების ჩატვირთვა ვერ მოხერხდა")

  return response.data
}

export async function syncLoanProducts() {
  const response = await api.post<LoanProductCatalog & { changes: LoanProductChanges }>(API_ROUTES.admin.loanProductsSync)
  if (!response.success || !response.data) throw new Error(response.message || "სესხის ტიპების განახლება ვერ მოხერხდა")

  return { ...response.data, message: response.message }
}
