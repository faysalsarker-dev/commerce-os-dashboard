import Dexie, { type Table } from "dexie"
import type {
  PaymentMethod,
  TenderAmounts,
} from "@/types/data-types/payment.types"
import type { SaleChannel } from "@/types/data-types/sales/sales.types"

export interface SavedCartLine {
  code: string
  quantity: number
  discount: number
  discountPercent?: number
}

export interface SellCounterDraft {
  id: "active"
  lines: SavedCartLine[]
  customerPhone: string | null
  discount: number
  paymentMethod: PaymentMethod
  payments: TenderAmounts
  dueDate: string | null
  channel: SaleChannel
  campaignId: string
  updatedAt: number
}

class CommerceDatabase extends Dexie {
  sellCounterDrafts!: Table<SellCounterDraft, "active">

  constructor() {
    super("commerce-os-dashboard")
    this.version(1).stores({})
    this.version(2).stores({
      sellCounterDrafts: "&id",
    })
  }
}

export const db = new CommerceDatabase()
