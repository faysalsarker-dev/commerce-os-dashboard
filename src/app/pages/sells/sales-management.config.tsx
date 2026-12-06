import { dateRange, search, select } from "@/components/modules/filter"
import {
  action,
  column,
  createColumns,
} from "@/components/modules/table/column-builder"
import { StatusBadge } from "@/components/ui/status-badge"
import { formatCurrency } from "@/lib/formatCurrency"
import { SALE_CHANNEL_LABELS } from "@/types/data-types/sales/sales.types"
import type {
  PaymentStatus,
  SalesHistoryItem,
} from "@/types/data-types/sales/sales.types"

export const SALES_PAGE_CONFIG = {
  title: "Sales management",
  description: "Review completed sales, invoices, and payment details.",
} as const

export const SALES_FILTER_CONFIG = [
  search({
    name: "search",
    label: "Search",
    placeholder: "Search by invoice number...",
  }),
  dateRange({
    name: "date",
    label: "Sale date",
    placeholder: "Filter by sale date",
  }),
  select({
    name: "paymentStatus",
    label: "Payment status",
    placeholder: "All payment statuses",
    options: [
      { label: "Unpaid", value: "UNPAID" },
      { label: "Partially paid", value: "PARTIAL" },
      { label: "Paid", value: "PAID" },
      { label: "Refunded", value: "REFUNDED" },
      { label: "Partially refunded", value: "PARTIALLY_REFUND" },
    ],
  }),
  select({
    name: "sort",
    label: "Sort",
    placeholder: "Sort",
    options: [
      { label: "Newest", value: "-date", default: true },
      { label: "Oldest", value: "date" },
      { label: "Highest total", value: "-total" },
      { label: "Lowest total", value: "total" },
    ],
  }),
]

const PAYMENT_STATUS_PRESENTATION: Record<
  PaymentStatus,
  { label: string; variant: "success" | "danger" | "warning" | "info" }
> = {
  UNPAID: { label: "Unpaid", variant: "danger" },
  PARTIAL: { label: "Partially paid", variant: "warning" },
  PAID: { label: "Paid", variant: "success" },
  REFUNDED: { label: "Refunded", variant: "info" },
  PARTIALLY_REFUND: { label: "Partially refunded", variant: "info" },
}

function maskPhoneNumber(phone: string | null) {
  if (!phone) return "—"

  const digits = phone.replace(/\D/g, "")
  if (digits.length < 7) return "***"

  return `${digits.slice(0, 3)}***${digits.slice(-3)}`
}

export const createSalesTableColumns = ({
  onView,
}: {
  onView: (sale: SalesHistoryItem) => void
}) =>
  createColumns<SalesHistoryItem>({
    resource: "sell",
    columns: [
      column("invoiceNo", {
        label: "Sale",
        render: (sale) => (
          <div className="min-w-0 space-y-0.5">
            <p className="truncate font-medium">{sale.invoiceNo}</p>
            <p className="truncate text-sm">
              {sale.customerName || "Walk-in Customer"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {maskPhoneNumber(sale.customerPhone)}
            </p>
          </div>
        ),
      }),
      column.number("totalProducts", {
        label: "Quantity",
        align: "right",
      }),
      column("date", {
        label: "Date",
        formatter: (value) => {
          if (!value) return "—"
          const date = new Date(String(value))
          return Number.isNaN(date.getTime())
            ? "—"
            : new Intl.DateTimeFormat(undefined, {
                year: "numeric",
                month: "short",
                day: "numeric",
              }).format(date)
        },
      }),
      column("channel", {
        label: "Channel",
        formatter: (value) =>
          typeof value === "string"
            ? (SALE_CHANNEL_LABELS[
                value as keyof typeof SALE_CHANNEL_LABELS
              ] ?? value)
            : "—",
      }),
      column("total", {
        label: "Price",
        align: "right",
        render: (sale) => (
          <div className="flex flex-col items-end tabular-nums">
            {sale.discount > 0 ? (
              <span className="text-xs text-muted-foreground line-through">
                {formatCurrency(sale.subtotal + sale.shippingFee)}
              </span>
            ) : null}
            <span className="font-medium">{formatCurrency(sale.total)}</span>
          </div>
        ),
      }),
      column("paymentStatus", {
        label: "Payment status",
        render: (sale) => {
          const status = PAYMENT_STATUS_PRESENTATION[sale.paymentStatus]
          return (
            <StatusBadge
              value={sale.paymentStatus}
              text={status.label}
              variant={status.variant}
            />
          )
        },
      }),
      column.actions([action.view<SalesHistoryItem>({ onClick: onView })]),
    ],
  })
