import { dateRange, search, select } from "@/components/modules/filter"
import {
  column,
  createColumns,
} from "@/components/modules/table/column-builder"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/ui/status-badge"
import { Eye } from "lucide-react"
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
      { label: "Partially refunded", value: "PARTIALLY_REFUNDED" },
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
  PARTIALLY_REFUNDED: { label: "Partially refunded", variant: "info" },
}

const CHANNEL_PRESENTATION: Record<
  keyof typeof SALE_CHANNEL_LABELS,
  string
> = {
  ONLINE:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  OFFLINE:
    "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  SOCIAL:
    "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-400",
  FACEBOOK:
    "border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-400",
  INSTAGRAM:
    "border-pink-500/25 bg-pink-500/10 text-pink-700 dark:text-pink-400",
  TIKTOK:
    "border-slate-500/25 bg-slate-500/10 text-slate-700 dark:text-slate-300",
  WHATSAPP:
    "border-green-500/25 bg-green-500/10 text-green-700 dark:text-green-400",
  GOOGLE:
    "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  YOUTUBE:
    "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400",
  OTHER:
    "border-muted-foreground/20 bg-muted text-muted-foreground",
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
        render: (sale) => {
          const label = SALE_CHANNEL_LABELS[sale.channel]
          const isOnline = sale.channel === "ONLINE"
          const isOffline = sale.channel === "OFFLINE"

          return (
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium ${CHANNEL_PRESENTATION[sale.channel]}`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${
                  isOnline
                    ? "bg-emerald-500"
                    : isOffline
                      ? "bg-amber-500"
                      : "bg-current"
                }`}
              />
              {label}
            </span>
          )
        },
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
      column("saleId", {
        label: "Action",
        align: "center",
        render: (sale) => (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`View sale ${sale.invoiceNo}`}
            title="View sale"
            className="size-8 text-muted-foreground hover:bg-primary/10 hover:text-primary"
            onClick={() => onView(sale)}
          >
            <Eye className="size-4" />
          </Button>
        ),
      }),
    ],
  })
