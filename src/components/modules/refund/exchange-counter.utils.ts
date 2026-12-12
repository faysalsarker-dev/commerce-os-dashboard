import type { SaleByInvoice } from "@/types/data-types/sales/sales.types"

export function getSelectedReturnValueCents(
  item: SaleByInvoice["items"][number],
  quantity: number,
  alreadyProcessed: number,
  netRefundableCents: number
) {
  if (quantity <= 0 || item.quantity <= 0) return 0

  return (
    Math.round(
      (netRefundableCents * (alreadyProcessed + quantity)) / item.quantity
    ) - Math.round((netRefundableCents * alreadyProcessed) / item.quantity)
  )
}
