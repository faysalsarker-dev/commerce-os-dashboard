import type {
  PaymentEntry,
  PaymentMethod,
  TenderPayment,
} from "@/types/data-types/payment.types"
import type { Customer } from "../customer/customer.types"
import type { User } from "../user"

export type RefundMethod =
  | "CASH"
  | "BKASH"
  | "NAGAD"
  | "ROCKET"
  | "CARD"
  | "BANK_TRANSFER"
  | "BANK"
  | "OTHER"
  | "MIX"

export interface RefundItemPayload {
  saleItemId: string
  quantity: number
  amount?: number
}

export interface CreateRefundPayload {
  idempotencyKey: string
  saleId: string
  items: RefundItemPayload[]
  method?: RefundMethod
  payments?: TenderPayment[]
  reason?: string
}

export interface RefundItem {
  id: string
  refundId: string
  saleItemId: string
  variantId: string
  quantity: number
  amount: number
  createdAt: string
  saleItem?: {
    id: string
    saleId: string
    productName: string
    sku: string
    quantity: number
    unitPrice: number
    subtotal: number
    variant?: {
      id: string
      sku: string
      size?: {
        id: string
        size: string
      }
      productColor?: {
        id: string
        colorName: string
        colorHex: string | null
        images: string[]
        product?: {
          id: string
          name: string
          description: string | null
          category?: {
            id: string
            name: string
          } | null
        }
      }
    }
  }
}

export interface Refund {
  id: string
  saleId?: string
  invoiceNo?: string
  invoiceDate?: string
  paymentDate?: string
  quantity?: number
  customer?: (Customer & { email?: string | null }) | null
  amount: number | string
  method?: PaymentMethod | string
  payments?: PaymentEntry[]
  reason?: string | null
  processedById?: string
  processedBy?: User | null
  refundedAt?: string
  createdAt?: string
  items?: RefundItem[]
  sale?: {
    id: string
    invoiceNo: string
    total: number | string
    createdAt?: string
    customer?: {
      id: string
      name: string
      phone: string | null
    } | null
  }
}

export interface CreatedRefund {
  id: string
  amount: number | string
  method: PaymentMethod
  payments?: PaymentEntry[]
  items?: RefundItem[]
  refundedAt?: string
  createdAt: string
}

export interface CreateRefundResponse {
  refund: CreatedRefund
  sale: { id: string; invoiceNo?: string }
}

export interface CreateExchangePayload {
  saleId: string
  items: Array<{
    saleItemId: string
    replacementVariantId: string
    quantity: number
  }>
  isFullPayment: boolean
  paymentMethod?: Exclude<PaymentMethod, "MIX">
  payments?: TenderPayment[]
  dueDate?: string
  refundMethod?: Exclude<PaymentMethod, "MIX">
  refundReference?: string
  reason?: string
}

export interface ExchangeItem {
  id: string
  exchangeId: string
  originalSaleItemId: string
  originalVariantId: string
  replacementVariantId: string
  quantity: number
  unitPriceDifference: number | string
  returnedAmount?: number | string
  replacementAmount?: number | string
  originalSaleItem?: { id: string; productName: string; sku: string }
  originalVariant?: { id: string; sku: string }
  replacementVariant?: { id: string; sku: string }
}

export interface Exchange {
  id: string
  saleId: string
  status: "COMPLETED" | "CANCELLED"
  reason: string | null
  processedById: string | null
  createdAt: string
  items: ExchangeItem[]
  returnAmount?: number | string
  dueOffsetAmount?: number | string
  payoutAmount?: number | string
  payoutMethod?: PaymentMethod | null
  payoutReference?: string | null
  replacementSaleId?: string | null
  replacementSale?: {
    id: string
    invoiceNo: string
    total: number | string
    paidAmount: number | string
    dueAmount: number | string
    paymentStatus: string
    items?: Array<{
      id: string
      productName: string
      sku: string
      quantity: number
      unitPrice: number | string
      subtotal: number | string
    }>
    payments?: PaymentEntry[]
  } | null
  returnRefund?: Refund | null
  processedBy?: { id: string; name: string } | null
}

export interface CreateExchangeResponse {
  exchange: Exchange
  sale: {
    id: string
    invoiceNo: string
    dueAmount: number | string
    refundedAmount: number | string
    status: string
    paymentStatus: string
  }
  replacementSale: NonNullable<Exchange["replacementSale"]>
}

export interface RefundFilters {
  saleId?: string
  processedById?: string
  page?: number
  limit?: number
  searchTerm?: string
  search?: string
  sortBy?: string
  sortOrder?: "asc" | "desc"
}

export interface PaginatedRefundResponse {
  data: Refund[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface RefundResponse {
  success: boolean
  message: string
  data: Refund
}

export interface RefundsResponse {
  success: boolean
  message: string
  data: Refund[]
}
