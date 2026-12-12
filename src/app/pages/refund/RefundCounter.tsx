import { useMemo, useReducer, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Info, RotateCcw } from "lucide-react"
import trollyImg from "@/assets/system/trolly.png"
import { EmptyState } from "@/components/common/EmptyState"
import { PageHeader } from "@/components/modules/Products/PageHeader"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { SaleSearch } from "@/components/modules/refund/SaleSearch"
import { SaleSummaryCard } from "@/components/modules/refund/SaleSummaryCard"
import { RefundItemList } from "@/components/modules/refund/RefundItemList"
import { RefundConfirmPanel } from "@/components/modules/refund/RefundConfirmPanel"
import { ineligibleReason, type Sale } from "@/components/modules/refund/types"
import { PageContainer } from "@/components/shared/common"
import {
  getTenderPayments,
  sumTenderAmounts,
} from "@/types/data-types/payment.types"
import {
  initialRefundCounterState,
  refundCounterReducer,
} from "@/logics/refundCounterReducer"
import {
  useCreateRefundMutation,
  useLazyGetSaleByInvoiceQuery,
} from "@/redux/hooks"
import type { SaleByInvoice } from "@/types/data-types/sales/sales.types"
import type { Refund } from "@/types/data-types/refund/refund.types"
import RefundDetailsDialog from "@/components/modules/refund/RefundDetailsDialog"
import { useNavigate } from "react-router"

export function RefundCounter() {
  const pendingRequest = useRef<{
    fingerprint: string
    idempotencyKey: string
  } | null>(null)
  const [selectedRefund, setSelectedRefund] = useState<Refund | null>(null)
  const [state, dispatch] = useReducer(
    refundCounterReducer,
    initialRefundCounterState
  )
  const {
    sale,
    searched,
    quantities,
    paymentMethod,
    payments,
    reason,
    error,
  } = state
  const navigate = useNavigate()
  const [getSaleByInvoice, { isFetching: isSearching }] =
    useLazyGetSaleByInvoiceQuery()
  const [createRefund, { isLoading: isSubmitting }] = useCreateRefundMutation()

  const blockedReason = sale ? ineligibleReason(sale) : null

  const selectedItems = useMemo(() => {
    if (!sale) return []
    return sale.items
      .filter((i) => (quantities[i.id] ?? 0) > 0)
      .map((i) => {
        const quantity = quantities[i.id] ?? 0
        const netRefundableCents = Math.max(
          0,
          Math.round((i.netRefundableAmount ?? i.subtotal) * 100),
        )
        const amount =
          i.quantity > 0
            ? Math.round((netRefundableCents * quantity) / i.quantity) / 100
            : 0
        return { saleItemId: i.id, quantity, amount }
      })
  }, [sale, quantities])

  const amount =
    Math.round(selectedItems.reduce((sum, i) => sum + i.amount, 0) * 100) / 100
  const dueOffsetAmount = sale
    ? Math.min(amount, Math.max(0, sale.dueAmount))
    : 0
  const cashPayoutAmount =
    Math.round(Math.max(0, amount - dueOffsetAmount) * 100) / 100

  const handleSearch = async (query: string) => {
    dispatch({ type: "SEARCH_STARTED" })

    try {
      const response = await getSaleByInvoice(query).unwrap()
      dispatch({ type: "SALE_FOUND", sale: toRefundSale(response.data) })
    } catch {
      // No matching sale is shown as an empty result.
    }
  }

  const handleQuantityChange = (saleItemId: string, qty: number) => {
    dispatch({ type: "SET_QUANTITY", saleItemId, quantity: qty })
  }

  const handleSubmit = async () => {
    const paymentEntries =
      cashPayoutAmount > 0 ? getTenderPayments(payments) : []
    if (
      !sale ||
      (cashPayoutAmount > 0 &&
        (paymentEntries.length === 0 ||
          Math.round(sumTenderAmounts(payments) * 100) !==
            Math.round(cashPayoutAmount * 100)))
    ) {
      return
    }

    dispatch({ type: "SET_ERROR", error: null })
    const refundRequest = {
      saleId: sale.id,
      items: selectedItems.map(
        ({ saleItemId, quantity, amount: itemAmount }) => ({
          saleItemId,
          quantity,
          amount: itemAmount,
        })
      ),
      method: cashPayoutAmount > 0 ? paymentMethod : "CASH" as const,
      payments: paymentEntries,
      reason: reason.trim() || undefined,
    }
    const fingerprint = JSON.stringify(refundRequest)
    const idempotencyKey =
      pendingRequest.current?.fingerprint === fingerprint
        ? pendingRequest.current.idempotencyKey
        : crypto.randomUUID()
    pendingRequest.current = { fingerprint, idempotencyKey }

    try {
      const response = await createRefund({
        ...refundRequest,
        idempotencyKey,
      }).unwrap()
      pendingRequest.current = null
      const refund = response.data.refund
      const cashPaidCents = (refund.payments ?? []).reduce(
        (sum, payment) => sum + Math.round(Number(payment.amount) * 100),
        0,
      )
      navigate("/refund-receipt", {
        state: {
          refund: {
            id: refund.id,
            amount: Number(refund.amount),
            appliedToDue:
              Math.max(
                0,
                Math.round(Number(refund.amount) * 100) - cashPaidCents,
              ) / 100,
            method: refund.method,
            payments: refund.payments ?? paymentEntries,
            createdAt: refund.createdAt,
          },
        },
      })
    } catch {
      // Selections are intentionally preserved so the operator can retry.
      dispatch({
        type: "SET_ERROR",
        error:
          getRefundErrorMessage(error) ??
          "Couldn't process the refund. Check the connection and try again.",
      })
    }
  }

  return (
    <PageContainer>
      <div className="space-y-6">
        <PageHeader
          title="Take a refund"
          description="Find the sale, pick the items coming back, and settle the amount."
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            <Card className="space-y-4 p-4">
              <StepLabel index={1} title="Find the sale" />
              <SaleSearch
                onSearch={(q) => void handleSearch(q)}
                isSearching={isSearching}
              />

              {searched && !sale && !isSearching ? (
                <p className="text-sm text-destructive font-medium">
                  No sale found for that invoice number.
                </p>
              ) : null}

              <AnimatePresence mode="wait">
                {sale ? (
                  <SaleSummaryCard
                    key={sale.id}
                    sale={sale}
                    onViewRefund={setSelectedRefund}
                  />
                ) : null}
              </AnimatePresence>
            </Card>

            <AnimatePresence initial={false} mode="wait">
              {sale ? (
                <motion.div
                  key={`items-${sale.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                >
                  <Card className="space-y-4 p-4">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                      <StepLabel index={2} title="Select items to refund" />
                      <span className="numeric text-xs text-muted-foreground">
                        {sale.items.length} item(s)
                      </span>
                    </div>
                    {blockedReason ? (
                      <div className="flex gap-2 rounded-md border border-border bg-muted/50 p-3 text-sm text-muted-foreground">
                        <Info className="mt-0.5 size-4 shrink-0" />
                        <span>{blockedReason}</span>
                      </div>
                    ) : (
                      <RefundItemList
                        items={sale.items}
                        quantities={quantities}
                        onChange={handleQuantityChange}
                      />
                    )}
                  </Card>
                </motion.div>
              ) : (
                <motion.div
                  key="empty-items"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                >
                  <Card className="overflow-hidden p-0">
                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                      <StepLabel index={2} title="Select items to refund" />
                      <span className="numeric text-xs text-muted-foreground">
                        0 item(s)
                      </span>
                    </div>
                    <div className="p-4">
                      <EmptyState
                        image={trollyImg}
                        imageClassName="w-[85%] max-w-md max-h-[300px]"
                        icon={RotateCcw}
                        title={
                          searched && !isSearching
                            ? "No sale found"
                            : "No items yet"
                        }
                        description={
                          searched && !isSearching
                            ? "No sale matched that invoice number. Check the invoice number and search again."
                            : "Search for an invoice above to view purchased items and select what to refund."
                        }
                      />
                    </div>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <aside className="lg:sticky lg:top-6 lg:self-start">
            <AnimatePresence initial={false} mode="wait">
              {sale && !blockedReason && selectedItems.length > 0 ? (
                <motion.div
                  key="confirm"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                >
                  <StepLabel
                    index={3}
                    title="Confirm refund"
                    className="mb-3"
                  />
                  <RefundConfirmPanel
                    amount={amount}
                    dueAmount={sale.dueAmount}
                    itemCount={selectedItems.length}
                    paymentMethod={paymentMethod}
                    payments={payments}
                    reason={reason}
                    isSubmitting={isSubmitting}
                    error={error}
                    onPaymentMethodChange={(method) =>
                      dispatch({ type: "SET_PAYMENT_METHOD", method })
                    }
                    onPaymentAmountChange={(method, amount) =>
                      dispatch({ type: "SET_PAYMENT_AMOUNT", method, amount })
                    }
                    onPaymentReferenceChange={(method, reference) =>
                      dispatch({
                        type: "SET_PAYMENT_REFERENCE",
                        method,
                        reference,
                      })
                    }
                    onReasonChange={(reason) =>
                      dispatch({ type: "SET_REASON", reason })
                    }
                    onSubmit={() => void handleSubmit()}
                  />
                </motion.div>
              ) : (
                <motion.p
                  key="hint"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground"
                >
                  {sale
                    ? blockedReason
                      ? "Nothing to refund on this sale."
                      : "Set a quantity on at least one item to continue."
                    : "Search for a sale to start a refund."}
                </motion.p>
              )}
            </AnimatePresence>
          </aside>
        </div>
      </div>
      <RefundDetailsDialog
        refund={selectedRefund}
        onOpenChange={(open) => {
          if (!open) setSelectedRefund(null)
        }}
      />
    </PageContainer>
  )
}

function toRefundSale(sale: SaleByInvoice): Sale {
  const itemValues = sale.items.map((item) => {
    const unitPrice = toFiniteNumber(item.unitPrice)
    const discount = toFiniteNumber(item.discount)
    const subtotal = Number(item.subtotal)

    return {
      unitPrice,
      discount,
      subtotal: Number.isFinite(subtotal)
        ? Math.max(0, subtotal)
        : Math.max(0, unitPrice * item.quantity - discount),
    }
  })
  const itemSubtotals = itemValues.map((item) => item.subtotal)
  const subtotal = itemSubtotals.reduce((sum, itemSubtotal) => sum + itemSubtotal, 0)
  const saleDiscount = Math.min(
    Math.max(0, toFiniteNumber(sale.discount)),
    subtotal,
  )
  const itemSubtotalCents = itemSubtotals.map((itemSubtotal) =>
    Math.max(0, Math.round(itemSubtotal * 100)),
  )
  const subtotalCents = itemSubtotalCents.reduce(
    (sum, itemSubtotal) => sum + itemSubtotal,
    0,
  )
  const saleDiscountCents = Math.min(
    Math.max(0, Math.round(saleDiscount * 100)),
    subtotalCents,
  )
  const saleDiscountSharesCents = itemSubtotalCents.map((itemSubtotal) =>
    subtotalCents > 0
      ? Math.floor((saleDiscountCents * itemSubtotal) / subtotalCents)
      : 0,
  )
  const discountRemainders = itemSubtotalCents
    .map((itemSubtotal, index) => ({
      index,
      remainder:
        subtotalCents > 0
          ? (saleDiscountCents * itemSubtotal) % subtotalCents
          : 0,
    }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index)
  let unallocatedDiscountCents =
    saleDiscountCents -
    saleDiscountSharesCents.reduce((sum, amount) => sum + amount, 0)
  for (const { index } of discountRemainders) {
    if (unallocatedDiscountCents === 0) break
    saleDiscountSharesCents[index] += 1
    unallocatedDiscountCents -= 1
  }

  return {
    id: sale.id,
    invoiceNo: sale.invoiceNo,
    customerId: sale.customerId,
    customer: {
      name: sale.customer?.name ?? "Walk-in customer",
      phone: sale.customer?.phone ?? "—",
    },
    status: sale.status,
    total: toFiniteNumber(sale.total),
    discount: saleDiscount,
    paidAmount: toFiniteNumber(sale.paidAmount),
    dueAmount: toFiniteNumber(sale.dueAmount),
    paymentStatus: sale.paymentStatus,
    payments: sale.payments,
    refunds: sale.refunds,
    createdAt: sale.createdAt,
    items: sale.items.map((item, index) => {
      const itemSubtotalCentsForItem = itemSubtotalCents[index]
      const saleDiscountShareCents = saleDiscountSharesCents[index]
      const saleDiscountShare = saleDiscountShareCents / 100
      const netRefundableAmount =
        Math.max(0, itemSubtotalCentsForItem - saleDiscountShareCents) / 100

      return {
        ...item,
        unitPrice: itemValues[index].unitPrice,
        discount: itemValues[index].discount,
        subtotal: itemSubtotalCentsForItem / 100,
        saleDiscountShare,
        netRefundableAmount,
        alreadyRefundedQty: item.alreadyRefundedQty ?? 0,
      }
    }),
  }
}

function toFiniteNumber(value: string | number | null | undefined): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function getRefundErrorMessage(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined

  if (
    "data" in error &&
    typeof error.data === "object" &&
    error.data !== null &&
    "message" in error.data &&
    typeof error.data.message === "string"
  ) {
    return error.data.message
  }

  if ("message" in error && typeof error.message === "string") {
    return error.message
  }

  return undefined
}

function StepLabel({
  index,
  title,
  className,
}: {
  index: number
  title: string
  className?: string
}) {
  return (
    <div className={`flex items-center gap-2 ${className ?? ""}`}>
      <Badge
        variant="secondary"
        className="numeric size-5 justify-center rounded-full p-0 text-xs"
      >
        {index}
      </Badge>
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
    </div>
  )
}

export default RefundCounter
