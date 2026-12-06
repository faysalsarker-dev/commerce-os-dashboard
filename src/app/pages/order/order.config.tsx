import { createColumnHelper } from "@tanstack/react-table"
import { ArrowUpRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/ui/status-badge"
import { search, select } from "@/components/modules/filter"
import type {
  OrderListItem,
  OrderStatus,
  ShipmentStatus,
} from "@/types/data-types/order/order.types"
import {
  SALE_CHANNEL_LABELS,
} from "@/types/data-types/sales/sales.types"
import { SELECTABLE_SALE_CHANNELS } from "@/lib/config/sales"
import { formatCurrency } from "@/lib/formatCurrency"
import { formatDate } from "@/lib/format"
import type { EntityFormConfig } from "@/types/form/form.types"
import type { OrderCreateFormValues } from "@/types/validations/order/order-create.validation"

export const ORDER_PAGE_CONFIG = {
  title: "Orders",
  description:
    "Track customer orders, payment status, and fulfillment progress.",
} as const

export const ORDER_PAGE_SIZE = 10

export const ORDER_CREATE_FORM_CONFIG: EntityFormConfig<OrderCreateFormValues> =
  [
    {
      name: "advanceAmount",
      label: "Customer advance",
      kind: "number",
      min: 0,
      step: 0.01,
      prefix: "৳",
      description: "Optional amount received when this order is placed.",
      placeholder: "0.00",
    },
    {
      name: "courierCharge",
      label: "Courier charge",
      kind: "number",
      min: 0,
      step: 0.01,
      prefix: "৳",
      description: "Added to the order total.",
      placeholder: "0.00",
    },
    {
      name: "estimatedDeliveryDate",
      label: "Estimated delivery date",
      kind: "date",
      description: "Optional expected delivery date.",
    },
  ]

export const ORDER_STATUSES: OrderStatus[] = [
  "DRAFT",
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "COMPLETED",
  "CANCELLED",
  "RETURNED",
]

export const ORDER_SORT_OPTIONS = [
  { label: "Newest first", value: "-createdAt", default: true },
  { label: "Oldest first", value: "createdAt" },
  { label: "Recently updated", value: "-updatedAt" },
  { label: "Least recently updated", value: "updatedAt" },
]

export const ORDER_FILTER_CONFIG = [
  search({
    name: "searchTerm",
    label: "Search",
    placeholder: "Search invoice, customer, or phone...",
  }),
  select({
    name: "status",
    label: "Status",
    placeholder: "All statuses",
    options: ORDER_STATUSES.map((status) => ({ label: status, value: status })),
  }),
  select({
    name: "channel",
    label: "Channel",
    placeholder: "All channels",
    options: SELECTABLE_SALE_CHANNELS.map((channel) => ({
      label: SALE_CHANNEL_LABELS[channel],
      value: channel,
    })),
  }),
  select({
    name: "campaignId",
    label: "Campaign",
    placeholder: "All campaigns",
    options: [{ label: "All campaigns", value: "" }],
  }),
  select({
    name: "sort",
    label: "Sort",
    placeholder: "Sort by",
    options: ORDER_SORT_OPTIONS,
  }),
]

const column = createColumnHelper<OrderListItem>()

export const SHIPMENT_STATUS_PRESENTATION: Record<
  ShipmentStatus,
  { label: string; variant: "success" | "danger" | "warning" | "info" }
> = {
  PENDING_DISPATCH: { label: "Pending dispatch", variant: "warning" },
  DISPATCH_FAILED: { label: "Dispatch failed", variant: "danger" },
  CREATED: { label: "Created", variant: "info" },
  PICKED_UP: { label: "Picked up", variant: "info" },
  IN_TRANSIT: { label: "In transit", variant: "info" },
  DELIVERED: { label: "Delivered", variant: "success" },
  PARTIAL_DELIVERED: { label: "Partially delivered", variant: "warning" },
  RETURNED: { label: "Returned", variant: "warning" },
  CANCELLED: { label: "Cancelled", variant: "danger" },
}

export function createOrderTableColumns({
  onDetails,
}: {
  onDetails: (order: OrderListItem) => void
}) {
  return [
    column.display({
      id: "order",
      header: "Order",
      cell: ({ row }) => (
        <div className="min-w-32">
          <p className="font-medium">{row.original.sale.invoiceNo}</p>
          <p className="text-xs text-muted-foreground">
            {formatDate(row.original.createdAt)}
          </p>
        </div>
      ),
    }),
    column.display({
      id: "customer",
      header: "Customer",
      cell: ({ row }) => (
        <p className="max-w-40 truncate font-medium">
          {row.original.customer.name}
        </p>
      ),
    }),
    column.display({
      id: "channelCampaign",
      header: "Channel / campaign",
      cell: ({ row }) => {
        const { channel, campaign } = row.original.sale
        return (
          <div className="min-w-32 space-y-1">
            <StatusBadge
              value={channel}
              text={SALE_CHANNEL_LABELS[channel]}
              variant="info"
              className="whitespace-nowrap"
            />
            {campaign ? (
              <p
                className="max-w-40 truncate text-xs text-muted-foreground"
                title={`${campaign.name} · ${campaign.platform}`}
              >
                {campaign.name} · {campaign.platform}
              </p>
            ) : null}
          </div>
        )
      },
    }),
    column.accessor((order) => Number(order.sale.total), {
      id: "total",
      header: "Total",
      cell: ({ getValue }) => (
        <span className="font-medium tabular-nums">
          {formatCurrency(getValue())}
        </span>
      ),
    }),
    column.display({
      id: "status",
      header: "Status",
      cell: ({ row }) => {
        const { status, sale } = row.original
        return (
          <div className="flex min-w-28 flex-wrap gap-1">
            <StatusBadge
              value={status}
              text={status.replaceAll("_", " ")}
              variant={
                status === "COMPLETED"
                  ? "success"
                  : status === "CANCELLED" || status === "RETURNED"
                    ? "danger"
                    : "info"
              }
            />
            <StatusBadge
              value={sale.paymentStatus}
              text={sale.paymentStatus.replaceAll("_", " ")}
              variant={
                sale.paymentStatus === "PAID"
                  ? "success"
                  : sale.paymentStatus === "UNPAID"
                    ? "danger"
                    : "warning"
              }
            />
          </div>
        )
      },
    }),
    column.display({
      id: "shipmentStatus",
      header: "Shipment status",
      cell: ({ row }) => {
        const shipments = row.original.shipments ?? []
        const { _count } = row.original
        if (!shipments.length) {
          return (
            <span className="text-xs text-muted-foreground">
              {_count.shipments > 0 ? "Status unavailable" : "No shipment"}
            </span>
          )
        }

        const firstShipment = shipments[0]
        const status = SHIPMENT_STATUS_PRESENTATION[firstShipment.status]
        return (
          <div className="flex min-w-28 items-center gap-1.5">
            <StatusBadge
              value={firstShipment.status}
              text={status.label}
              variant={status.variant}
              className="whitespace-nowrap"
            />
            {shipments.length > 1 ? (
              <span className="text-xs text-muted-foreground">
                +{shipments.length - 1}
              </span>
            ) : null}
          </div>
        )
      },
    }),
    column.display({
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-primary"
          onClick={(event) => {
            event.stopPropagation()
            onDetails(row.original)
          }}
        >
          Details <ArrowUpRight className="size-3.5" />
        </Button>
      ),
    }),
  ]
}
