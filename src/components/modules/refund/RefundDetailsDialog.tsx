import { Package } from "lucide-react"
import type { ReactNode } from "react"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui"
import { useGetRefundQuery } from "@/redux/hooks"
import type { Refund } from "@/types/data-types/refund/refund.types"
import { getErrorMessage } from "@/utils/asyncHandler"

export default function RefundDetailsDialog({
  refund,
  onOpenChange,
}: {
  refund: Refund | null
  onOpenChange: (open: boolean) => void
}) {
  const {
    data: response,
    isLoading,
    error,
  } = useGetRefundQuery(refund?.id ?? "", { skip: !refund })
  const detail = response?.data ?? refund
  const customer = detail?.customer ?? detail?.sale?.customer
  const refundedQuantity =
    detail?.quantity ??
    detail?.items?.reduce((total, item) => total + item.quantity, 0)

  return (
    <Dialog open={!!refund} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(90dvh,56rem)] w-[calc(100%-2rem)] max-w-5xl flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl">
        <DialogHeader className="shrink-0 border-b border-border/60 px-4 py-4 pr-14 sm:px-6 sm:py-5">
          <DialogTitle className="text-lg">
            {detail ? `Refund ${detail.id.slice(-8)}` : "Refund details"}
          </DialogTitle>
          <DialogDescription>
            Review the refunded items, customer, invoice, and payment details.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {isLoading ? (
            <p className="mb-4 rounded-xl border border-border/60 p-3 text-sm text-muted-foreground">
              Loading refund details...
            </p>
          ) : null}
          {error ? (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
            >
              Detailed refund information could not be loaded:{" "}
              {getErrorMessage(error, "Please try again.")}
            </div>
          ) : null}

          {detail ? (
            <div className="space-y-4">
              <div className="grid gap-3 rounded-xl border border-primary/15 bg-primary/[0.04] p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Total refunded
                  </p>
                  <p className="numeric mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                    {formatRefundAmount(detail.amount)}
                  </p>
                  <p className="mt-1 text-xs break-all text-muted-foreground">
                    Refund ID: {detail.id}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <Badge variant="outline">
                    {detail.method?.replaceAll("_", " ") ?? "Refund"}
                  </Badge>
                  <Badge variant="secondary">
                    {refundedQuantity == null
                      ? "Quantity unavailable"
                      : `${refundedQuantity.toLocaleString()} item${refundedQuantity === 1 ? "" : "s"}`}
                  </Badge>
                </div>
              </div>

              <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                <DetailSection title="Invoice & payment">
                  <DetailValue
                    label="Invoice number"
                    value={detail.invoiceNo ?? detail.sale?.invoiceNo ?? "—"}
                  />
                  <DetailValue
                    label="Invoice date"
                    value={formatDateTime(
                      detail.invoiceDate ?? detail.sale?.createdAt
                    )}
                  />
                  <DetailValue
                    label="Refund date"
                    value={formatDateTime(
                      detail.paymentDate ??
                        detail.refundedAt ??
                        detail.createdAt
                    )}
                  />
                  <DetailValue
                    label="Invoice total"
                    value={
                      detail.sale?.total == null
                        ? "—"
                        : formatRefundAmount(detail.sale.total)
                    }
                  />
                </DetailSection>

                <DetailSection title="Customer">
                  <DetailValue
                    label="Name"
                    value={customer?.name ?? "Walk-in customer"}
                  />
                  <DetailValue label="Phone" value={customer?.phone ?? "—"} />
                  <DetailValue
                    label="Customer ID"
                    value={customer?.id ?? "—"}
                  />
                </DetailSection>

                <DetailSection title="Processed by">
                  <DetailValue
                    label="Name"
                    value={detail.processedBy?.name ?? "—"}
                  />
                  <DetailValue
                    label="Email"
                    value={detail.processedBy?.email ?? "—"}
                  />
                  <DetailValue
                    label="Phone"
                    value={detail.processedBy?.phone ?? "—"}
                  />
                  <DetailValue
                    label="User ID"
                    value={
                      detail.processedBy?.id ?? detail.processedById ?? "—"
                    }
                  />
                </DetailSection>

                {detail.reason ? (
                  <DetailSection title="Reason">
                    <p className="col-span-full rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
                      {detail.reason}
                    </p>
                  </DetailSection>
                ) : null}

                <DetailSection title="Payment breakdown">
                  {detail.payments?.length ? (
                    <div className="col-span-full divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60">
                      {detail.payments.map((payment, index) => (
                        <div
                          key={`${payment.method}-${index}`}
                          className="flex items-center justify-between gap-4 bg-background p-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="font-medium">
                              {payment.method.replaceAll("_", " ")}
                            </p>
                            {payment.reference ? (
                              <p className="truncate text-xs text-muted-foreground">
                                Ref: {payment.reference}
                              </p>
                            ) : null}
                          </div>
                          <span className="shrink-0 tabular-nums">
                            {formatRefundAmount(payment.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : detail.method ? (
                    <DetailValue
                      label="Payment method"
                      value={detail.method.replaceAll("_", " ")}
                    />
                  ) : (
                    <p className="col-span-full text-sm text-muted-foreground">
                      No separate payment breakdown is available.
                    </p>
                  )}
                </DetailSection>
              </div>

              <DetailSection title="Refunded items">
                {detail.items?.length ? (
                  <div className="col-span-full space-y-3">
                    {detail.items.map((item) => {
                      const variant = item.saleItem?.variant
                      const color = variant?.productColor
                      const product = color?.product
                      const imageUrl = color?.images?.[0]
                      const productName =
                        product?.name ??
                        item.saleItem?.productName ??
                        item.saleItem?.sku ??
                        "Product"

                      return (
                        <article
                          key={item.id}
                          className="grid min-w-0 gap-3 rounded-xl border border-border/70 bg-background p-3 md:grid-cols-[5rem_minmax(0,1fr)_auto] md:items-center md:gap-4"
                        >
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={productName}
                              className="size-16 rounded-lg border border-border/70 bg-muted object-cover md:size-20"
                              loading="lazy"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="flex size-16 items-center justify-center rounded-lg border border-border/70 bg-muted text-muted-foreground md:size-20"
                            >
                              <Package className="size-6" />
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="font-semibold break-words text-foreground">
                              {productName}
                            </p>
                            {product?.description ? (
                              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                {product.description}
                              </p>
                            ) : null}
                            <p className="mt-1 text-xs break-all text-muted-foreground">
                              SKU: {variant?.sku ?? item.saleItem?.sku ?? "—"}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {color ? (
                                <Badge
                                  variant="outline"
                                  className="h-6 gap-1.5 px-2 text-xs"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="size-2.5 rounded-full border border-border"
                                    style={{
                                      backgroundColor:
                                        color.colorHex ?? undefined,
                                    }}
                                  />
                                  {color.colorName}
                                </Badge>
                              ) : null}
                              {variant?.size ? (
                                <Badge
                                  variant="outline"
                                  className="h-6 px-2 text-xs"
                                >
                                  Size {variant.size.size}
                                </Badge>
                              ) : null}
                              {product?.category?.name ? (
                                <Badge
                                  variant="secondary"
                                  className="h-6 px-2 text-xs"
                                >
                                  {product.category.name}
                                </Badge>
                              ) : null}
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground">
                              Quantity refunded:{" "}
                              <span className="font-medium text-foreground">
                                {item.quantity}
                              </span>
                              {item.saleItem?.unitPrice != null ? (
                                <>
                                  {" · "}Unit price:{" "}
                                  <span className="font-medium text-foreground">
                                    {formatRefundAmount(
                                      item.saleItem.unitPrice
                                    )}
                                  </span>
                                </>
                              ) : null}
                            </p>
                          </div>

                          <div className="border-t border-border/60 pt-3 text-left md:border-t-0 md:pt-0 md:text-right">
                            <p className="text-xs text-muted-foreground">
                              Refunded
                            </p>
                            <p className="numeric font-semibold text-foreground tabular-nums">
                              {formatRefundAmount(item.amount)}
                            </p>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                ) : (
                  <p className="col-span-full rounded-lg border border-dashed border-border/70 p-3 text-sm text-muted-foreground">
                    Item-level breakdown is unavailable. Total quantity:{" "}
                    {refundedQuantity ?? "—"}.
                  </p>
                )}
              </DetailSection>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function formatRefundAmount(value: number | string) {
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

function DetailSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="min-w-0 space-y-3 rounded-xl border border-border/70 p-3">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <div className="grid min-w-0 gap-x-3 gap-y-3 sm:grid-cols-2">
        {children}
      </div>
    </section>
  )
}

function DetailValue({ label, value }: { label: string; value: string }) {
  return (
    <dl className="min-w-0 space-y-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium break-words text-foreground">
        {value}
      </dd>
    </dl>
  )
}
