import { Badge } from "@/components/ui/badge"
import { type LoanProductCatalog } from "@/lib/loan-products"

export function LoanProductsList({ products }: { products: LoanProductCatalog["loan_products"] }) {
  if (products.length === 0) {
    return <p className="rounded-lg border border-dashed px-3 py-4 text-center text-sm text-muted-foreground">სესხის ტიპები ჯერ არ არის ჩატვირთული.</p>
  }

  return (
    <ul className="max-h-80 divide-y overflow-y-auto rounded-lg border">
      {products.map((product) => (
        <li key={product.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
          <span className="min-w-0 break-words">
            {product.name}
            {product.code ? <span className="block text-xs text-muted-foreground">{product.code}</span> : null}
          </span>
          {product.is_active ? null : <Badge variant="inactive">არააქტიური</Badge>}
        </li>
      ))}
    </ul>
  )
}
