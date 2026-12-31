"use client"

import { useEffect, useMemo, useState } from "react"

import { DEFAULT_PRODUCT_FORM, fetchLoanProducts, type LoanProduct } from "@/lib/loan-products"

// The active loan types, plus the application's saved one even when it has been deactivated since.
export function useLoanProducts(selectedId: number, current: LoanProduct | null) {
  const [products, setProducts] = useState<LoanProduct[]>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    fetchLoanProducts()
      .then((items) => active && setProducts(items))
      .catch(() => active && setFailed(true))
    return () => {
      active = false
    }
  }, [])

  const options = useMemo(() => {
    const listed = products ?? []
    return current && !listed.some((product) => product.id === current.id) ? [current, ...listed] : listed
  }, [products, current])

  // Which fields the chosen type uses; without one, the auto loan form.
  const rules = options.find((product) => product.id === selectedId)?.form ?? DEFAULT_PRODUCT_FORM

  return { options, rules, failed, empty: products?.length === 0 }
}

export type LoanProductsState = ReturnType<typeof useLoanProducts>
