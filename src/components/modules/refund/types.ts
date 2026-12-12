import type { PaymentEntry, PaymentMethod } from "@/types/data-types/payment.types"
import type { Refund } from "@/types/data-types/refund/refund.types"
import type { PaymentStatus as SalePaymentStatus } from "@/types/data-types/sales/sales.types"

export type SaleStatus =
  | "DRAFT"
  | "PENDING"
  | "CONFIRMED"
  | "COMPLETED"
  | "PARTIALLY_RETURNED"
  | "RETURNED"
  | "CANCELLED"

export type PaymentStatus = SalePaymentStatus

export type RefundMethod = PaymentMethod

export interface SaleItem {
  id: string
  saleId: string
  variantId: string
  productName: string
  sku: string
  unitPrice: number
  quantity: number
  discount: number
  subtotal: number
  saleDiscountShare?: number
  netRefundableAmount?: number
  alreadyRefundedQty: number
  variant?: {
    size?: { size: string } | null
    productColor?: {
      colorName: string
      colorHex: string | null
      images?: string[]
    } | null
  } | null
}

export interface Sale {
  id: string
  invoiceNo: string
  customerId: string | null
  customer: { name: string; phone: string }
  status: SaleStatus
  total: number
  discount: number
  paidAmount: number
  dueAmount: number
  paymentStatus: PaymentStatus
  payments?: PaymentEntry[]
  refunds?: Refund[]
  createdAt: string
  items: SaleItem[]
}

export interface RefundResult {
  id: string
  amount: number
  appliedToDue?: number
  method: RefundMethod
  payments: PaymentEntry[]
  createdAt: string
}

export const REFUNDABLE_STATUSES: SaleStatus[] = [
  "COMPLETED",
  "PARTIALLY_RETURNED",
  "CONFIRMED",
]

export function remainingQty(item: SaleItem): number {
  return Math.max(0, item.quantity - item.alreadyRefundedQty)
}

export function isFullyRefunded(sale: Sale): boolean {
  return sale.items.every((item) => remainingQty(item) === 0)
}

export function ineligibleReason(sale: Sale): string | null {
  if (!REFUNDABLE_STATUSES.includes(sale.status)) {
    if (sale.status === "DRAFT")
      return "This sale is still a draft and cannot be refunded until it is confirmed."
    if (sale.status === "CANCELLED")
      return "This sale was cancelled, so there is nothing to refund."
    if (sale.status === "RETURNED")
      return "This sale has already been fully returned."
    return "This sale is not in a refundable state."
  }
  return isFullyRefunded(sale)
    ? "Every item on this sale has already been refunded."
    : null
}
