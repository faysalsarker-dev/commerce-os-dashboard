import { useState } from "react"
import type { ReactNode } from "react"
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  Truck,
  UserRound,
} from "lucide-react"
import { Link, useParams } from "react-router"
import { Can } from "@/components/shared/permissions/Can"
import { PageContainer, PageHeader } from "@/components/shared/common"
import { StatusBadge } from "@/components/ui/status-badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  useGetOrderQuery,
  useUpdateOrderMutation,
} from "@/redux/features/order/order.api"
import type {
  OrderDetail,
  OrderShipment,
  OrderStatus,
} from "@/types/data-types/order/order.types"
import { SALE_CHANNEL_LABELS } from "@/types/data-types/sales/sales.types"
import { formatCurrency } from "@/lib/formatCurrency"
import { formatDate } from "@/lib/format"
import { getErrorMessage, handleAsyncMutation } from "@/utils/asyncHandler"
import { ORDER_STATUSES, SHIPMENT_STATUS_PRESENTATION } from "./order.config"

const DEMO_COURIER_HISTORY = [
  { courier: "Pathao", orders: 18, delivered: 15, returned: 2, cancelled: 1 },
  { courier: "Steadfast", orders: 7, delivered: 6, returned: 1, cancelled: 0 },
]

export default function OrderDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const { data: response, isLoading, error } = useGetOrderQuery(id ?? "", {
    skip: !id,
  })
  const [updateOrder, updateState] = useUpdateOrderMutation()
  const [nextStatus, setNextStatus] = useState<OrderStatus | "">("")
  const [showCourierHistory, setShowCourierHistory] = useState(false)
  const order = response?.data

  const saveStatus = async (status: OrderStatus) => {
    if (!id || !order || status === order.status) return

    await handleAsyncMutation(
      () => updateOrder({ id, data: { status } }).unwrap(),
      {
        successMessage:
          status === "CONFIRMED" ? "Order confirmed" : "Order status updated",
        errorMessage: "Unable to update order",
        onSuccess: () => setNextStatus(""),
      }
    )
  }

  const demoTotals = DEMO_COURIER_HISTORY.reduce(
    (totals, entry) => ({
      orders: totals.orders + entry.orders,
      delivered: totals.delivered + entry.delivered,
      returned: totals.returned + entry.returned,
      cancelled: totals.cancelled + entry.cancelled,
    }),
    { orders: 0, delivered: 0, returned: 0, cancelled: 0 }
  )
  const demoSuccessRate = Math.round(
    (demoTotals.delivered / demoTotals.orders) * 100
  )

  return (
    <PageContainer className="mx-auto max-w-6xl">
      <PageHeader
        title={order ? `Order ${order.sale.invoiceNo}` : "Order details"}
        description="Customer, courier, products, and order status."
        noAction
        actions={
          <Button variant="outline">
            <Link to="/app/orders">
              <ArrowLeft className="size-4" />
              Back to orders
            </Link>
          </Button>
        }
      />

      {isLoading ? (
        <div className="rounded-xl border p-5 text-sm text-muted-foreground">
          Loading order details...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          Order details could not be loaded:{" "}
          {getErrorMessage(error, "Please try again.")}
        </div>
      ) : !order ? (
        <div
          role="status"
          className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground"
        >
          No order details are available.
        </div>
      ) : (
        <div className="space-y-5">
          <section className="grid gap-4 lg:grid-cols-2">
            <CustomerDetails
              name={order.customer.name}
              phone={order.customer.phone}
              address={order.sale.shippingAddress}
            />
            <CourierDetails shipments={order.shipments} />
          </section>

          <ProductsSection order={order} />

          <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <CourierHistory
              isOpen={showCourierHistory}
              onToggle={() => setShowCourierHistory((open) => !open)}
              successRate={demoSuccessRate}
              totals={demoTotals}
            />
            <OrderTotals order={order} />
          </section>

          <Can I="edit" a="orders">
            <section className="rounded-2xl border bg-card p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-semibold">Confirm or update order</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Current status: {humanize(order.status)}
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  {["DRAFT", "PENDING"].includes(order.status) ? (
                    <Button
                      onClick={() => saveStatus("CONFIRMED")}
                      disabled={updateState.isLoading}
                    >
                      <CheckCircle2 className="size-4" />
                      {updateState.isLoading ? "Saving..." : "Confirm order"}
                    </Button>
                  ) : null}
                  <select
                    aria-label="Change order status"
                    value={nextStatus || order.status}
                    onChange={(event) =>
                      setNextStatus(event.target.value as OrderStatus)
                    }
                    className="h-10 min-w-44 rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    {ORDER_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {humanize(status)}
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="outline"
                    onClick={() => nextStatus && saveStatus(nextStatus)}
                    disabled={
                      !nextStatus ||
                      nextStatus === order.status ||
                      updateState.isLoading
                    }
                  >
                    Save status
                  </Button>
                </div>
              </div>
            </section>
          </Can>
        </div>
      )}
    </PageContainer>
  )
}

function CustomerDetails({
  name,
  phone,
  address,
}: {
  name: string
  phone: string | null
  address: string | null
}) {
  return (
    <section className="rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <UserRound className="size-4 text-primary" />
        <h2 className="font-semibold">Customer details</h2>
      </div>
      <dl className="mt-4 space-y-3 text-sm">
        <InfoRow label="Name" value={name} />
        <InfoRow
          label="Phone"
          value={phone || "Not provided"}
          icon={<Phone className="size-3.5" />}
        />
        <InfoRow
          label="Delivery address"
          value={address || "No delivery address"}
          icon={<MapPin className="size-3.5" />}
        />
      </dl>
    </section>
  )
}

function CourierDetails({
  shipments,
}: {
  shipments: OrderShipment[]
}) {
  return (
    <section className="rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <Truck className="size-4 text-primary" />
        <h2 className="font-semibold">Courier details</h2>
      </div>
      {shipments.length ? (
        <div className="mt-4 space-y-3">
          {shipments.map((shipment) => {
            const status = SHIPMENT_STATUS_PRESENTATION[shipment.status]
            return (
              <div
                key={shipment.id}
                className="rounded-xl border border-border/70 bg-muted/20 p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{shipment.courierAccount.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {shipment.courierAccount.provider} ·{" "}
                      {formatDate(shipment.createdAt)}
                    </p>
                  </div>
                  <StatusBadge
                    value={shipment.status}
                    text={status.label}
                    variant={status.variant}
                  />
                </div>
                <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  <InfoRow
                    label="Tracking"
                    value={
                      shipment.trackingCode ||
                      shipment.consignmentId ||
                      "Not assigned"
                    }
                  />
                  <InfoRow
                    label="Cash on delivery"
                    value={formatCurrency(Number(shipment.codAmount))}
                  />
                  {shipment.deliveryCharge != null ? (
                    <InfoRow
                      label="Delivery charge"
                      value={formatCurrency(Number(shipment.deliveryCharge))}
                    />
                  ) : null}
                </dl>
              </div>
            )
          })}
        </div>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed p-3 text-sm text-muted-foreground">
          No courier shipment has been created for this order.
        </p>
      )}
    </section>
  )
}

function ProductsSection({
  order,
}: { order: OrderDetail }) {
  return (
    <section className="rounded-2xl border bg-card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Package className="size-4 text-primary" />
          <h2 className="font-semibold">Products</h2>
        </div>
        <span className="text-sm text-muted-foreground">
          {order.sale.items.length} item
          {order.sale.items.length === 1 ? "" : "s"}
        </span>
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <Table className="min-w-[560px]">
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead>Product</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead className="text-right">Unit price</TableHead>
              <TableHead className="text-right">Subtotal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.sale.items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <p className="font-medium">{item.productName}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.sku} · {item.variant.productColor.colorName} ·{" "}
                    {item.variant.size.size}
                  </p>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {item.quantity}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCurrency(Number(item.unitPrice))}
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  {formatCurrency(Number(item.subtotal))}
                </TableCell>
              </TableRow>
            ))}
            {!order.sale.items.length ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="py-8 text-center text-muted-foreground"
                >
                  No products are available for this order.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>
    </section>
  )
}

function CourierHistory({
  isOpen,
  onToggle,
  successRate,
  totals,
}: {
  isOpen: boolean
  onToggle: () => void
  successRate: number
  totals: { orders: number; delivered: number; returned: number; cancelled: number }
}) {
  return (
    <section className="rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 size-4 text-primary" />
          <div>
            <h2 className="font-semibold">Courier customer history</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Demo courier report · replace with live provider data later
            </p>
          </div>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onToggle}>
          {isOpen ? "Hide report" : "View report"}
        </Button>
      </div>

      {isOpen ? (
        <div className="mt-4 space-y-4">
          <div className="rounded-xl bg-primary/5 p-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground">
                  Delivery success rate
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  {successRate}%
                </p>
              </div>
              <p className="text-xs text-muted-foreground">
                {totals.delivered} of {totals.orders} orders delivered
              </p>
            </div>
            <div
              role="progressbar"
              aria-label="Demo delivery success rate"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={successRate}
              className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${successRate}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <HistoryMetric label="Delivered" value={totals.delivered} />
            <HistoryMetric label="Returned" value={totals.returned} />
            <HistoryMetric label="Cancelled" value={totals.cancelled} />
          </div>

          <div className="divide-y rounded-xl border">
            {DEMO_COURIER_HISTORY.map((entry) => (
              <div
                key={entry.courier}
                className="flex items-center justify-between gap-3 p-3 text-sm"
              >
                <span className="font-medium">{entry.courier}</span>
                <span className="text-right text-xs text-muted-foreground">
                  {entry.delivered}/{entry.orders} delivered · {entry.returned}{" "}
                  returned
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  )
}

function OrderTotals({
  order,
}: { order: OrderDetail }) {
  return (
    <section className="h-fit rounded-2xl border bg-card p-4 sm:p-5">
      <h2 className="font-semibold">Order summary</h2>
      <div className="mt-3 space-y-1 border-b pb-3 text-xs text-muted-foreground">
        <p>Channel: {SALE_CHANNEL_LABELS[order.sale.channel]}</p>
        {order.sale.campaign ? (
          <p>
            Campaign: {order.sale.campaign.name} ·{" "}
            {order.sale.campaign.platform}
          </p>
        ) : null}
      </div>
      <div className="mt-4 space-y-3 text-sm">
        <AmountRow label="Subtotal" amount={order.sale.subtotal} />
        <AmountRow label="Discount" amount={order.sale.discount} />
        <AmountRow label="Shipping" amount={order.sale.shippingFee} />
        <AmountRow label="Paid" amount={order.sale.paidAmount} />
        <AmountRow label="Due" amount={order.sale.dueAmount} />
        <div className="border-t pt-3">
          <AmountRow label="Total" amount={order.sale.total} emphasized />
        </div>
      </div>
    </section>
  )
}

function InfoRow({
  label,
  value,
  icon,
}: {
  label: string
  value: string
  icon?: ReactNode
}) {
  return (
    <div className="flex min-w-0 items-start gap-2">
      {icon ? <span className="mt-0.5 text-muted-foreground">{icon}</span> : null}
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 break-words font-medium">{value}</dd>
      </div>
    </div>
  )
}

function HistoryMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border p-3 text-center">
      <p className="text-lg font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  )
}

function AmountRow({
  label,
  amount,
  emphasized = false,
}: {
  label: string
  amount: number | string
  emphasized?: boolean
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 ${
        emphasized ? "font-semibold" : "text-muted-foreground"
      }`}
    >
      <span>{label}</span>
      <span className="tabular-nums">{formatCurrency(Number(amount))}</span>
    </div>
  )
}

function humanize(value: string) {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}
