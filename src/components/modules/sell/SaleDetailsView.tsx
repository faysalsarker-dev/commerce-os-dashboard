import type { ReactNode } from "react"
import { useMemo, useState } from "react"
import { z } from "zod"
import { CircleDollarSign, Eye, Package, RotateCcw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/ui/status-badge"
import { EntityFormDialog } from "@/components/modules/form/EntityFormDialog"
import RefundDetailsDialog from "@/components/modules/refund/RefundDetailsDialog"
import { formatCurrency } from "@/lib/formatCurrency"
import {
  PAYMENT_METHOD_LABEL,
  type PaymentMethod,
} from "@/types/data-types/payment.types"
import {
  useCollectSalePaymentMutation,
  useGetSaleByInvoiceQuery,
} from "@/redux/features/sales/sales.api"
import type {
  CollectSalePaymentPayload,
  PaymentStatus,
  SaleByInvoice,
  SaleStatus,
} from "@/types/data-types/sales/sales.types"
import type { Refund } from "@/types/data-types/refund/refund.types"
import { SALE_CHANNEL_LABELS } from "@/types/data-types/sales/sales.types"
import { getErrorMessage } from "@/utils/asyncHandler"
import type { EntityFormConfig } from "@/types/form/form.types"

const SALE_STATUS_VARIANT: Record<
  SaleStatus,
  "success" | "danger" | "warning" | "info" | "secondary"
> = {
  DRAFT: "secondary",
  PENDING: "warning",
  CONFIRMED: "success",
  COMPLETED: "success",
  CANCELLED: "danger",
  PARTIALLY_RETURNED: "warning",
  RETURNED: "info",
}

const PAYMENT_STATUS_VARIANT: Record<
  PaymentStatus,
  "success" | "danger" | "warning" | "info"
> = {
  UNPAID: "danger",
  PARTIAL: "warning",
  PAID: "success",
  REFUNDED: "info",
  PARTIALLY_REFUNDED: "info",
}

const CHANNEL_DOT_CLASS: Record<keyof typeof SALE_CHANNEL_LABELS, string> = {
  ONLINE: "bg-emerald-400",
  OFFLINE: "bg-amber-400",
  SOCIAL: "bg-violet-400",
  FACEBOOK: "bg-blue-400",
  INSTAGRAM: "bg-pink-400",
  TIKTOK: "bg-slate-300",
  WHATSAPP: "bg-green-400",
  GOOGLE: "bg-sky-400",
  YOUTUBE: "bg-red-400",
  OTHER: "bg-primary-foreground/70",
}

const COLLECTABLE_PAYMENT_METHODS = [
  "CASH",
  "BKASH",
  "NAGAD",
  "ROCKET",
  "CARD",
  "BANK_TRANSFER",
] as const satisfies readonly Exclude<PaymentMethod, "MIX">[]

const collectSalePaymentSchema = z.object({
  amount: z.number().positive("Enter an amount greater than zero."),
  method: z.enum(COLLECTABLE_PAYMENT_METHODS),
  reference: z
    .string()
    .trim()
    .max(120, "Reference must be 120 characters or fewer.")
    .optional()
    .or(z.literal("")),
  notes: z
    .string()
    .trim()
    .max(500, "Notes must be 500 characters or fewer.")
    .optional()
    .or(z.literal("")),
})

type CollectSalePaymentFormValues = z.infer<typeof collectSalePaymentSchema>

function createCollectSalePaymentFormConfig(
  dueAmount: number
): EntityFormConfig<CollectSalePaymentFormValues> {
  return [
    {
      name: "amount",
      label: "Amount received",
      kind: "number",
      min: 0.01,
      max: dueAmount,
      step: 0.01,
      prefix: "$",
      description: `Outstanding balance: ${formatAmount(dueAmount)}`,
      colSpan: 2,
    },
    {
      name: "method",
      label: "Payment method",
      kind: "select",
      placeholder: "Choose how the customer paid",
      options: COLLECTABLE_PAYMENT_METHODS.map((method) => ({
        value: method,
        label: PAYMENT_METHOD_LABEL[method],
      })),
      colSpan: 2,
    },
    {
      name: "reference",
      label: "Reference",
      kind: "text",
      placeholder: "Transaction ID (optional)",
      description: "Useful for transfers and digital payments.",
    },
    {
      name: "notes",
      label: "Notes",
      kind: "textarea",
      placeholder: "Add payment notes (optional)",
      colSpan: 2,
    },
  ]
}

export function SaleDetailsView({ invoiceNo }: { invoiceNo: string }) {
  const {
    data: response,
    isLoading,
    error,
  } = useGetSaleByInvoiceQuery(invoiceNo, { skip: !invoiceNo })
  const detail = response?.data

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-5xl rounded-2xl border border-border bg-card p-8 text-sm text-muted-foreground shadow-sm">
        Loading invoice details...
      </div>
    )
  }

  if (error) {
    return (
      <div
        role="alert"
        className="mx-auto w-full max-w-5xl rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
      >
        Invoice details could not be loaded:{" "}
        {getErrorMessage(error, "Please try again.")}
      </div>
    )
  }

  if (!detail) {
    return (
      <div
        role="status"
        className="mx-auto w-full max-w-5xl rounded-xl border border-dashed p-6 text-sm text-muted-foreground"
      >
        No invoice details are available for this sale.
      </div>
    )
  }

  return (
    <>
      <SaleInvoice detail={detail} />
      <SalePrintReceipt detail={detail} />
    </>
  )
}

function SalePrintReceipt({ detail }: { detail: SaleByInvoice }) {
  const customerName =
    detail.customer?.name ??
    (detail.customerId ? "Customer details unavailable" : "Walk-in customer")

  return (
    <article
      id="sale-print-receipt"
      aria-label={`Printable invoice ${detail.invoiceNo}`}
      className="hidden"
    >
      <header className="border-b-2 border-dashed border-black pb-4 text-center">
        <p className="text-xl font-bold tracking-widest">COMMERZOS</p>
        <p className="mt-1 text-xs uppercase tracking-[0.2em]">Sales receipt</p>
      </header>

      <section className="grid grid-cols-2 gap-3 border-b border-dashed border-black py-4 text-sm">
        <div>
          <p className="text-xs uppercase">Invoice no.</p>
          <p className="font-semibold">{detail.invoiceNo}</p>
        </div>
        <div className="text-right">
          <p className="text-xs uppercase">Date</p>
          <p>{formatDateTime(detail.createdAt)}</p>
        </div>
        <div>
          <p className="text-xs uppercase">Customer</p>
          <p className="font-semibold">{customerName}</p>
        </div>
        <div className="text-right">
          <p className="text-xs uppercase">Phone</p>
          <p>{detail.customer?.phone ?? "—"}</p>
        </div>
      </section>

      <table className="w-full border-b border-dashed border-black text-left text-sm">
        <thead>
          <tr className="border-b border-black">
            <th className="py-2 pr-2">Product</th>
            <th className="px-1 py-2 text-right">Qty</th>
            <th className="px-1 py-2 text-right">Price</th>
            <th className="py-2 pl-1 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {detail.items.map((item) => (
            <tr key={item.id} className="align-top">
              <td className="py-2 pr-2">
                <p className="font-medium">{item.productName}</p>
                <p className="text-xs">SKU: {item.sku}</p>
              </td>
              <td className="px-1 py-2 text-right">{item.quantity}</td>
              <td className="px-1 py-2 text-right">
                {formatAmount(item.unitPrice)}
              </td>
              <td className="py-2 pl-1 text-right font-medium">
                {formatAmount(item.subtotal)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="space-y-2 py-4 text-sm">
        <ReceiptAmountRow label="Subtotal" value={formatAmount(detail.subtotal)} />
        {Number(detail.discount) > 0 ? (
          <ReceiptAmountRow
            label="Discount"
            value={`−${formatAmount(detail.discount)}`}
          />
        ) : null}
        {Number(detail.shippingFee) > 0 ? (
          <ReceiptAmountRow
            label="Shipping"
            value={formatAmount(detail.shippingFee)}
          />
        ) : null}
        <ReceiptAmountRow
          label="Grand total"
          value={formatAmount(detail.total)}
          emphasized
        />
        <ReceiptAmountRow label="Paid" value={formatAmount(detail.paidAmount)} />
        {Number(detail.dueAmount) > 0 ? (
          <ReceiptAmountRow
            label="Balance due"
            value={formatAmount(detail.dueAmount)}
          />
        ) : null}
      </section>

      <footer className="border-t-2 border-dashed border-black pt-4 text-center text-xs">
        <p className="font-semibold">Thank you for shopping with us!</p>
        {detail.soldBy?.name ? (
          <p className="mt-1">Served by {detail.soldBy.name}</p>
        ) : null}
      </footer>
    </article>
  )
}

function ReceiptAmountRow({
  label,
  value,
  emphasized = false,
}: {
  label: string
  value: string
  emphasized?: boolean
}) {
  return (
    <div
      className={`flex justify-between gap-4 ${
        emphasized ? "border-t border-black pt-2 text-base font-bold" : ""
      }`}
    >
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  )
}

function SaleInvoice({ detail }: { detail: SaleByInvoice }) {
  const dueAmount = Number(detail.dueAmount)
  const refundedAmount = Number(detail.refundedAmount ?? 0)
  const [isCollectPaymentOpen, setIsCollectPaymentOpen] = useState(false)
  const [selectedRefund, setSelectedRefund] = useState<Refund | null>(null)
  const attribution = [
    ["Source", detail.utmSource],
    ["Medium", detail.utmMedium],
    ["Campaign", detail.utmCampaign],
    ["Content", detail.utmContent],
    ["Term", detail.utmTerm],
  ] as const
  return (
    <article className="mx-auto w-full max-w-5xl overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm">
      <header className="bg-primary px-5 py-6 text-primary-foreground sm:px-8">
        <p className="text-xs font-semibold tracking-[0.2em] uppercase opacity-80">
          Sales invoice
        </p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h2 className="break-all text-2xl font-bold tracking-tight sm:text-3xl">
              {detail.invoiceNo}
            </h2>
            <p className="mt-1 text-sm opacity-80">
              Issued {formatDateTime(detail.createdAt)}
            </p>
          </div>
          {detail.channel ? (
            <div className="rounded-xl border border-primary-foreground/20 bg-primary-foreground/10 px-4 py-3 text-left">
              <p className="text-[11px] font-medium tracking-wide uppercase opacity-75">
                Sales channel
              </p>
              <p className="mt-1 flex items-center gap-2 font-semibold">
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${CHANNEL_DOT_CLASS[detail.channel]}`}
                />
                {SALE_CHANNEL_LABELS[detail.channel]}
              </p>
            </div>
          ) : null}
        </div>
      </header>

      <div className="space-y-7 p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            value={detail.status}
            text={humanize(detail.status)}
            variant={SALE_STATUS_VARIANT[detail.status]}
          />
          <StatusBadge
            value={detail.paymentStatus}
            text={humanize(detail.paymentStatus)}
            variant={PAYMENT_STATUS_VARIANT[detail.paymentStatus]}
          />
        </div>

        <section className="grid gap-4 md:grid-cols-2">
          <CustomerPanel detail={detail} />
          <section className="rounded-xl border border-border/70 p-4 sm:p-5">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Invoice details
            </h3>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4">
              <DetailValue
                label="Sold by"
                value={detail.soldBy?.name ?? "—"}
              />
              {detail.soldBy?.email ? (
                <DetailValue label="Email" value={detail.soldBy.email} />
              ) : null}
              <DetailValue
                label="Created"
                value={formatDateTime(detail.createdAt)}
              />
              {detail.updatedAt ? (
                <DetailValue
                  label="Last updated"
                  value={formatDateTime(detail.updatedAt)}
                />
              ) : null}
              {detail.channel ? (
                <DetailValue
                  label="Channel"
                  value={SALE_CHANNEL_LABELS[detail.channel]}
                />
              ) : null}
            </dl>
          </section>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold">Items</h3>
            <span className="text-sm text-muted-foreground">
              {detail.items.length} line
              {detail.items.length === 1 ? "" : "s"} ·{" "}
              {detail.items.reduce((quantity, item) => quantity + item.quantity, 0)}{" "}
              units
            </span>
          </div>

          {detail.items.length ? (
            <div className="space-y-3">
              {detail.items.map((item) => {
                const imageUrl = item.variant?.productColor?.images?.[0]
                const unitPrice = Number(item.unitPrice)
                const discount = Number(item.discount)
                const lineTotalBeforeDiscount = unitPrice * item.quantity

                return (
                  <article
                    key={item.id}
                    className="flex min-w-0 flex-col gap-4 rounded-xl border border-border/70 bg-card p-3 sm:flex-row sm:p-4"
                  >
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={item.productName}
                        className="size-20 shrink-0 rounded-lg border border-border/70 bg-muted object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="flex size-20 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted text-muted-foreground"
                      >
                        <Package className="size-7" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-semibold">{item.productName}</h4>
                          <p className="mt-1 break-all text-xs text-muted-foreground">
                            SKU: {item.sku}
                          </p>
                        </div>
                        {item.alreadyRefundedQty ? (
                          <Badge variant="secondary">
                            {item.alreadyRefundedQty} refunded
                          </Badge>
                        ) : null}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {item.variant?.productColor ? (
                          <Badge variant="outline" className="gap-1.5">
                            <span
                              aria-hidden="true"
                              className="size-2.5 rounded-full border border-border"
                              style={{
                                backgroundColor:
                                  item.variant.productColor.colorHex ??
                                  undefined,
                              }}
                            />
                            {item.variant.productColor.colorName}
                          </Badge>
                        ) : null}
                        {item.variant?.size?.size ? (
                          <Badge variant="outline">
                            Size {item.variant.size.size}
                          </Badge>
                        ) : null}
                      </div>

                      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border/70 pt-3 sm:grid-cols-4">
                        <div>
                          <dt className="text-xs text-muted-foreground">
                            Unit price
                          </dt>
                          <dd className="mt-1 font-medium tabular-nums">
                            {formatAmount(item.unitPrice)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted-foreground">
                            Quantity
                          </dt>
                          <dd className="mt-1 font-medium tabular-nums">
                            {item.quantity}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted-foreground">
                            Discount
                          </dt>
                          <dd className="mt-1 font-medium tabular-nums">
                            {discount > 0 ? `−${formatAmount(discount)}` : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-medium text-muted-foreground">
                            Customer pays
                          </dt>
                          <dd className="mt-1 font-semibold tabular-nums">
                            {discount > 0 ? (
                              <>
                                <span className="mr-2 text-xs font-normal text-muted-foreground line-through">
                                  {formatAmount(lineTotalBeforeDiscount)}
                                </span>
                                {formatAmount(item.subtotal)}
                              </>
                            ) : (
                              formatAmount(item.subtotal)
                            )}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
              No items are available for this invoice.
            </p>
          )}
        </section>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-3">
            <h3 className="font-semibold">Payment history</h3>
            {detail.payments?.length ? (
              <div className="divide-y divide-border/70 rounded-xl border border-border/70">
                {detail.payments.map((payment, index) => (
                  <div
                    key={payment.id ?? `${payment.method}-${index}`}
                    className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-start"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">
                        {PAYMENT_METHOD_LABEL[payment.method]}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {payment.paidAt
                          ? formatDateTime(payment.paidAt)
                          : "Payment date unavailable"}
                      </p>
                      {payment.reference ? (
                        <p className="mt-1 break-all text-xs text-muted-foreground">
                          Reference: {payment.reference}
                        </p>
                      ) : null}
                      {payment.notes ? (
                        <p className="mt-2 whitespace-pre-wrap text-sm">
                          {payment.notes}
                        </p>
                      ) : null}
                    </div>
                    <p className="shrink-0 font-semibold tabular-nums">
                      {formatAmount(payment.amount)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                No payment records are available.
              </p>
            )}
            {detail.refunds?.length ? (
              <RefundHistory
                refunds={detail.refunds}
                onViewRefund={setSelectedRefund}
              />
            ) : null}
          </div>

          <section className="h-fit rounded-xl border border-border/70 p-4 sm:p-5">
            <h3 className="font-semibold">Invoice total</h3>
            <div className="mt-4 space-y-3 text-sm">
              <AmountRow label="Subtotal" value={formatAmount(detail.subtotal)} />
              {Number(detail.discount) > 0 ? (
                <AmountRow
                  label="Discount"
                  value={`−${formatAmount(detail.discount)}`}
                />
              ) : null}
              {Number(detail.shippingFee) > 0 ? (
                <AmountRow
                  label="Shipping"
                  value={formatAmount(detail.shippingFee)}
                />
              ) : null}
              <AmountRow
                label="Grand total"
                value={formatAmount(detail.total)}
                emphasized
              />
              <AmountRow label="Paid" value={formatAmount(detail.paidAmount)} />
              {dueAmount > 0 ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-amber-800 dark:text-amber-300">
                        Balance due
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Remaining amount to collect
                      </p>
                    </div>
                    <p className="shrink-0 text-xl font-bold tracking-tight text-amber-800 tabular-nums dark:text-amber-300">
                      {formatAmount(dueAmount)}
                    </p>
                  </div>
                  {detail.dueDate ? (
                    <p className="mt-3 border-t border-amber-500/20 pt-2 text-xs text-muted-foreground">
                      Due by {formatDate(detail.dueDate)}
                    </p>
                  ) : null}
                  <div className="mt-4 flex justify-end border-t border-amber-500/20 pt-3">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setIsCollectPaymentOpen(true)}
                    >
                      <CircleDollarSign className="size-4" />
                      Record payment
                    </Button>
                  </div>
                </div>
              ) : dueAmount === 0 ? (
                <div className="flex items-center justify-between gap-4 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
                  <div>
                    <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                      Paid in full
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      No balance remaining
                    </p>
                  </div>
                  <p className="shrink-0 font-bold text-emerald-800 tabular-nums dark:text-emerald-300">
                    {formatAmount(dueAmount)}
                  </p>
                </div>
              ) : (
                <AmountRow label="Balance due" value={formatAmount(dueAmount)} />
              )}
              {refundedAmount > 0 ? (
                <AmountRow
                  label="Refunded"
                  value={formatAmount(refundedAmount)}
                />
              ) : null}
            </div>
          </section>
        </section>

        {(detail.shippingAddress || detail.notes || attribution.some(([, value]) => value)) ? (
          <section className="grid gap-4 border-t border-border/70 pt-6 sm:grid-cols-2">
            {detail.shippingAddress ? (
              <AdditionalInfo label="Shipping address">
                {detail.shippingAddress}
              </AdditionalInfo>
            ) : null}
            {detail.notes ? (
              <AdditionalInfo label="Notes">{detail.notes}</AdditionalInfo>
            ) : null}
            {attribution.some(([, value]) => value) ? (
              <AdditionalInfo label="Campaign attribution">
                <dl className="grid grid-cols-2 gap-3">
                  {attribution.map(([label, value]) =>
                    value ? (
                      <DetailValue key={label} label={label} value={value} />
                    ) : null
                  )}
                </dl>
              </AdditionalInfo>
            ) : null}
          </section>
        ) : null}

        <footer className="border-t border-border/70 pt-4 text-center text-xs text-muted-foreground">
          Invoice {detail.invoiceNo} · Created {formatDateTime(detail.createdAt)}
        </footer>
      </div>
      <CollectSalePaymentDialog
        open={isCollectPaymentOpen}
        onOpenChange={setIsCollectPaymentOpen}
        invoiceNo={detail.invoiceNo}
        dueAmount={dueAmount}
      />
      <RefundDetailsDialog
        refund={selectedRefund}
        onOpenChange={(open) => {
          if (!open) setSelectedRefund(null)
        }}
      />
    </article>
  )
}

function RefundHistory({
  refunds,
  onViewRefund,
}: {
  refunds: Refund[]
  onViewRefund: (refund: Refund) => void
}) {
  const totalRefunded = refunds.reduce(
    (total, refund) => total + Number(refund.amount || 0),
    0,
  )

  return (
    <section className="overflow-hidden rounded-xl border border-primary/20 bg-primary/[0.025]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/10 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <RotateCcw className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">Return & refund history</h3>
            <p className="text-xs text-muted-foreground">
              Refund activity recorded for this sale
            </p>
          </div>
        </div>
        <Badge variant="secondary">
          {refunds.length} refund{refunds.length === 1 ? "" : "s"}
        </Badge>
      </header>

      <div className="divide-y divide-border/70">
        {refunds.map((refund) => {
          const itemCount = refund.items?.reduce(
            (total, item) => total + item.quantity,
            0,
          )
          const refundDate = refund.refundedAt ?? refund.createdAt

          return (
            <article
              key={refund.id}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className="font-semibold tabular-nums">
                    {formatAmount(refund.amount)}
                  </p>
                  {refund.method ? (
                    <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
                      {refund.method.replaceAll("_", " ")}
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {refundDate ? formatDateTime(refundDate) : "Date unavailable"}
                  {itemCount != null
                    ? ` · ${itemCount} item${itemCount === 1 ? "" : "s"} returned`
                    : ""}
                  {refund.reason ? ` · ${refund.reason}` : ""}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`View refund ${refund.id}`}
                title="View refund details"
                onClick={() => onViewRefund(refund)}
              >
                <Eye className="size-4" />
              </Button>
            </article>
          )
        })}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-primary/10 bg-muted/30 px-4 py-3 text-sm">
        <span className="font-medium text-muted-foreground">Total refunded</span>
        <span className="font-semibold tabular-nums">
          {formatAmount(totalRefunded)}
        </span>
      </div>
    </section>
  )
}

function CollectSalePaymentDialog({
  open,
  onOpenChange,
  invoiceNo,
  dueAmount,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  invoiceNo: string
  dueAmount: number
}) {
  const [collectSalePayment] = useCollectSalePaymentMutation()
  const schema = useMemo(
    () =>
      collectSalePaymentSchema.refine(
        ({ amount }) =>
          Math.round(amount * 100) <= Math.round(dueAmount * 100),
        {
          message: `Payment cannot exceed the outstanding balance of ${formatAmount(dueAmount)}.`,
          path: ["amount"],
        }
      ),
    [dueAmount]
  )
  const config = useMemo(
    () => createCollectSalePaymentFormConfig(dueAmount),
    [dueAmount]
  )
  const defaultValues = useMemo(
    () => ({
      amount: Math.round(dueAmount * 100) / 100,
      method: "CASH" as const,
    }),
    [dueAmount]
  )

  const handleSubmit = async (values: CollectSalePaymentFormValues) => {
    const payload: CollectSalePaymentPayload = {
      invoiceNo,
      amount: Math.round(values.amount * 100) / 100,
      method: values.method,
      ...(values.reference ? { reference: values.reference } : {}),
      ...(values.notes ? { notes: values.notes } : {}),
    }

    await collectSalePayment(payload).unwrap()
  }

  return (
    <EntityFormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Record payment"
      description={`Record a payment toward invoice ${invoiceNo}. Outstanding balance: ${formatAmount(dueAmount)}.`}
      schema={schema}
      config={config}
      defaultValues={defaultValues}
      submitLabel="Save payment"
      onSubmit={handleSubmit}
    />
  )
}

function CustomerPanel({ detail }: { detail: SaleByInvoice }) {
  const customer = detail.customer

  return (
    <section className="rounded-xl border border-border/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Bill to
          </h3>
          <p className="mt-2 font-semibold">
            {customer?.name ??
              (detail.customerId
                ? "Customer details unavailable"
                : "Walk-in customer")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {customer?.phone ?? "Phone number unavailable"}
          </p>
        </div>
        {typeof customer?.isMember === "boolean" ? (
          <Badge variant={customer.isMember ? "default" : "outline"}>
            {customer.isMember ? "Member" : "Non-member"}
          </Badge>
        ) : null}
      </div>

      {customer &&
      (customer.totalOrders !== undefined ||
        customer.totalSpent !== undefined ||
        customer.totalDue !== undefined) ? (
        <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-border/70 pt-4">
          {customer.totalOrders !== undefined ? (
            <CustomerMetric label="Orders" value={String(customer.totalOrders)} />
          ) : null}
          {customer.totalSpent !== undefined ? (
            <CustomerMetric
              label="Lifetime spend"
              value={formatAmount(customer.totalSpent)}
            />
          ) : null}
          {customer.totalDue !== undefined ? (
            <CustomerMetric
              label="Customer due"
              value={formatAmount(customer.totalDue)}
            />
          ) : null}
        </dl>
      ) : null}
    </section>
  )
}

function CustomerMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="wrap-break-word text-sm font-semibold tabular-nums">
        {value}
      </dd>
    </div>
  )
}

function DetailValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="wrap-break-word text-sm font-medium">{value}</dd>
    </div>
  )
}

function AdditionalInfo({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0 space-y-2">
      <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </h3>
      <div className="whitespace-pre-wrap wrap-break-word text-sm">{children}</div>
    </div>
  )
}

function AmountRow({
  label,
  value,
  emphasized = false,
}: {
  label: string
  value: string
  emphasized?: boolean
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 ${
        emphasized ? "border-t border-border/70 pt-3 font-semibold" : ""
      }`}
    >
      <span className={emphasized ? "" : "text-muted-foreground"}>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  )
}

function formatAmount(value: number | string) {
  const amount = Number(value)
  return Number.isFinite(amount) ? formatCurrency(amount) : "—"
}

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"

  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date)
}

function formatDateTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
}

function humanize(value: string) {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}
