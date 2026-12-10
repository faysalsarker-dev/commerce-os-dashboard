import { search, select } from "@/components/modules/filter"
import {
  column,
  createColumns,
} from "@/components/modules/table/column-builder"
import { Button } from "@/components/ui/button"
import { Eye } from "lucide-react"
import type { Refund } from "@/types/data-types/refund/refund.types"

function formatRefundAmount(value: unknown) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return "—"
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "BDT",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

function formatDateTime(value?: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date)
}

export const REFUND_PAGE_CONFIG = {
  title: "Refund management",
  description: "Review processed refunds and their payment details.",
} as const

export const REFUND_SORT_OPTIONS = [
  { label: "Refund date (newest first)", value: "-createdAt", default: true },
  { label: "Refund date (oldest first)", value: "createdAt" },
  { label: "Amount (high to low)", value: "-amount" },
  { label: "Amount (low to high)", value: "amount" },
]

export const REFUND_FILTER_CONFIG = [
  search({
    name: "searchTerm",
    label: "Search",
    placeholder: "Search refund, invoice, or customer...",
  }),
  select({
    name: "sort",
    label: "Sort",
    placeholder: "Sort refunds",
    options: REFUND_SORT_OPTIONS,
  }),
]

export const createRefundTableColumns = ({
  onOpen,
}: {
  onOpen: (refund: Refund) => void
}) =>
  createColumns<Refund>({
    resource: "refund",
    columns: [
      
      column("invoiceNo", {
        label: "Invoice",
        render: (refund) => (
          <div className="min-w-0 space-y-0.5">
            <p className="truncate font-medium">
              {refund.invoiceNo ?? refund.sale?.invoiceNo ?? "—"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              Invoice date: {formatDateTime(refund.invoiceDate)}
            </p>
          </div>
        ),
      }),
      column("customer", {
        label: "Customer",
        render: (refund) => {
          const customer = refund.customer ?? refund.sale?.customer
          return (
            <div className="min-w-0 space-y-0.5">
              <p className="truncate font-medium">
                {customer?.name ?? "Walk-in customer"}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {customer?.phone  ?? "—"}
              </p>
            </div>
          )
        },
      }),
      column("amount", {
        label: "Amount",
        align: "right",
        formatter: formatRefundAmount,
      }),
      column("quantity", {
        label: "Quantity",
        align: "right",
        formatter: (value, refund) => {
          const quantity =
            value ??
            refund.items?.reduce((total, item) => total + item.quantity, 0)
          return quantity == null ? "—" : Number(quantity).toLocaleString()
        },
      }),
      column("paymentDate", {
        label: "Payment date",
        render: (refund) => (
          <span className="text-sm whitespace-nowrap">
            {formatDateTime(
              refund.paymentDate ?? refund.refundedAt ?? refund.createdAt
            )}
          </span>
        ),
      }),
      column("processedBy", {
        label: "Processed by",
        render: (refund) => (
          <div className="min-w-0 space-y-0.5">
            <p className="truncate font-medium">
              {refund.processedBy?.name ?? "—"}
            </p>
            {refund.processedBy?.email ? (
              <p className="truncate text-xs text-muted-foreground">
                {refund.processedBy.email}
              </p>
            ) : null}
          </div>
        ),
      }),
      column("id", {
        label: "Action",
        align: "center",
        render: (refund) => (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`View refund ${refund.id}`}
            title="View refund"
            className="size-8 text-muted-foreground hover:bg-primary/10 hover:text-primary"
            onClick={(event) => {
              event.stopPropagation()
              onOpen(refund)
            }}
          >
            <Eye className="size-4" />
          </Button>
        ),
      }),
    ],
  })
