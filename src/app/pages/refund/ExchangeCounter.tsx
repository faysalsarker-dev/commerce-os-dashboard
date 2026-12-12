import { useMemo, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { useNavigate } from "react-router"
import { PageContainer } from "@/components/shared/common"
import RefundDetailsDialog from "@/components/modules/refund/RefundDetailsDialog"
import {
  ExchangeCompletedSummary,
  ExchangeCounterHeader,
  ExchangeCounterAsideHint,
  ExchangeEmptyState,
  ExchangeSaleLookup,
} from "@/components/modules/refund/ExchangeCounterComponents"
import { ExchangePurchasedItems } from "@/components/modules/refund/ExchangePurchasedItems"
import { ExchangeReplacementScanner } from "@/components/modules/refund/ExchangeReplacementScanner"
import { ExchangeSettlementPanel } from "@/components/modules/refund/ExchangeSettlementPanel"
import type { ExchangeableItemView } from "@/components/modules/refund/ExchangePurchasedItems"
import type { ReplacementOption } from "@/components/modules/refund/exchange-counter.types"
import { getSelectedReturnValueCents } from "@/components/modules/refund/exchange-counter.utils"
import type { Sale } from "@/components/modules/refund/types"
import {
  useCreateExchangeMutation,
  useGetExchangesBySaleQuery,
  useGetRefundsBySaleQuery,
  useLazyGetSaleByInvoiceQuery,
  useScanProductMutation,
} from "@/redux/hooks"
import type {
  CreateExchangeResponse,
  Exchange,
} from "@/types/data-types/refund/refund.types"
import type { Refund } from "@/types/data-types/refund/refund.types"
import type { SaleByInvoice } from "@/types/data-types/sales/sales.types"
import type { TenderMethod } from "@/types/data-types/payment.types"
import { getErrorMessage } from "@/utils/asyncHandler"
import { toast } from "sonner"

export default function ExchangeCounter() {
  const navigate = useNavigate()
  const [sale, setSale] = useState<SaleByInvoice | null>(null)
  const [selectedRefund, setSelectedRefund] = useState<Refund | null>(null)
  const [completedExchange, setCompletedExchange] =
    useState<CreateExchangeResponse | null>(null)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [focusedSaleItemId, setFocusedSaleItemId] = useState<string | null>(null)
  const [replacements, setReplacements] = useState<
    Record<string, ReplacementOption>
  >({})
  const [reason, setReason] = useState("")
  const [isFullPayment, setIsFullPayment] = useState(true)
  const [replacementPaymentMethod, setReplacementPaymentMethod] = useState<
    TenderMethod | ""
  >("")
  const [replacementPaymentReference, setReplacementPaymentReference] =
    useState("")
  const [partialPaymentAmount, setPartialPaymentAmount] = useState("")
  const [dueDate, setDueDate] = useState("")
  const [refundMethod, setRefundMethod] = useState<TenderMethod | "">("")
  const [refundReference, setRefundReference] = useState("")
  const [replacementCodes, setReplacementCodes] = useState<Record<string, string>>({})

  const [getSaleByInvoice, { isFetching: isSearching }] =
    useLazyGetSaleByInvoiceQuery()
  const [createExchange, { isLoading: isSubmitting }] =
    useCreateExchangeMutation()
  const [scanProduct, { isLoading: isScanningProduct }] = useScanProductMutation()
  const {
    data: refundsResponse,
    isFetching: isLoadingRefunds,
    error: refundsError,
  } = useGetRefundsBySaleQuery(sale?.id ?? "", { skip: !sale })
  const {
    data: exchangesResponse,
    isFetching: isLoadingExchanges,
    error: exchangesError,
  } = useGetExchangesBySaleQuery(sale?.id ?? "", { skip: !sale })
  const isLoadingHistory = isLoadingRefunds || isLoadingExchanges

  const processedQuantities = useMemo(
    () =>
      getProcessedQuantities(
        refundsResponse?.data ?? [],
        exchangesResponse?.data ?? []
      ),
    [refundsResponse?.data, exchangesResponse?.data]
  )

  const netRefundableCentsByItem = useMemo(
    () =>
      sale
        ? getNetRefundableCentsByItem(sale.items, Number(sale.discount))
        : new Map<string, number>(),
    [sale]
  )

  const eligibleItems =
    sale?.items.filter(
      (item) =>
        getRemainingQuantity(item.id, item.quantity, processedQuantities) > 0
    ) ?? []
  const selectedItems =
    sale?.items.filter((item) => (quantities[item.id] ?? 0) > 0) ?? []
  const activeReplacementItemId =
    selectedItems.find((item) => item.id === focusedSaleItemId)?.id ??
    selectedItems[0]?.id ??
    null
  const activeReplacementItem = sale?.items.find(
    (item) => item.id === activeReplacementItemId
  )
  const activeReplacement = activeReplacementItemId
    ? replacements[activeReplacementItemId]
    : undefined
  const exchangeableItemViews: ExchangeableItemView[] = eligibleItems.map(
    (item) => {
      const quantity = quantities[item.id] ?? 0

      return {
        item,
        remaining: getRemainingQuantity(
          item.id,
          item.quantity,
          processedQuantities
        ),
        quantity,
        netRefundableCents: netRefundableCentsByItem.get(item.id) ?? 0,
        selectedReturnValueCents: getSelectedReturnValueCents(
          item,
          quantity,
          processedQuantities[item.id] ?? 0,
          netRefundableCentsByItem.get(item.id) ?? 0
        ),
        replacement: replacements[item.id],
        isActive: activeReplacementItemId === item.id,
      }
    }
  )
  const canExchangeSale =
    sale !== null &&
    ["COMPLETED", "CONFIRMED", "PARTIALLY_RETURNED"].includes(sale.status)
  const historyError =
    refundsError || exchangesError
      ? getErrorMessage(
          refundsError ?? exchangesError,
          "Unable to load previous refunds or exchanges for this sale."
        )
      : null
  const returnAmountCents = selectedItems.reduce(
    (total, item) =>
      total +
      getSelectedReturnValueCents(
        item,
        quantities[item.id] ?? 0,
        processedQuantities[item.id] ?? 0,
        netRefundableCentsByItem.get(item.id) ?? 0
      ),
    0
  )
  const replacementTotalCents = selectedItems.reduce((total, item) => {
    const replacement = replacements[item.id]
    return (
      total +
      (replacement
        ? Math.round(replacement.price * 100) * quantities[item.id]
        : 0)
    )
  }, 0)
  const originalDueCents = Math.max(
    0,
    Math.round(Number(sale?.dueAmount ?? 0) * 100)
  )
  const dueOffsetCents = Math.min(returnAmountCents, originalDueCents)
  const refundPayoutCents = Math.max(0, returnAmountCents - dueOffsetCents)
  const parsedPartialPayment = Number(partialPaymentAmount)
  const partialPaymentCents =
    partialPaymentAmount.trim() && Number.isFinite(parsedPartialPayment)
      ? Math.round(parsedPartialPayment * 100)
      : 0
  const replacementPaidCents = isFullPayment
    ? replacementTotalCents
    : partialPaymentCents
  const replacementDueCents = Math.max(
    0,
    replacementTotalCents - replacementPaidCents
  )
  const originalDueAfterExchangeCents = Math.max(
    0,
    originalDueCents - dueOffsetCents
  )
  const projectedCustomerDueCents = Math.max(
    0,
    Math.max(0, Math.round(Number(sale?.customer?.totalDue ?? 0) * 100)) -
      dueOffsetCents +
      replacementDueCents
  )
  const replacementTenderRequired = isFullPayment || partialPaymentCents > 0
  const isPaymentAmountValid =
    isFullPayment ||
    (Number.isFinite(parsedPartialPayment) &&
      partialPaymentCents >= 0 &&
      partialPaymentCents <= replacementTotalCents)
  const needsCustomerForDue = replacementDueCents > 0 && !sale?.customerId
  const needsCustomerForOriginalOffset = dueOffsetCents > 0 && !sale?.customerId
  const hasInsufficientReplacementStock = selectedItems.some((item) => {
    const replacement = replacements[item.id]
    return (
      !replacement ||
      getAvailableStock(replacement.id, item.id, replacements, quantities) <
        quantities[item.id]
    )
  })
  const canSubmitSettlement =
    isPaymentAmountValid &&
    (!replacementTenderRequired || Boolean(replacementPaymentMethod)) &&
    (refundPayoutCents === 0 || Boolean(refundMethod)) &&
    !needsCustomerForDue &&
    !needsCustomerForOriginalOffset &&
    !hasInsufficientReplacementStock

  const handleSearch = async (invoiceNo: string) => {
    setSale(null)
    setCompletedExchange(null)
    setQuantities({})
    setFocusedSaleItemId(null)
    setReplacements({})
    setReason("")
    setIsFullPayment(true)
    setReplacementPaymentMethod("")
    setReplacementPaymentReference("")
    setPartialPaymentAmount("")
    setDueDate("")
    setRefundMethod("")
    setRefundReference("")
    setReplacementCodes({})
    setSubmitError(null)
    setSearchError(null)

    try {
      const response = await getSaleByInvoice(invoiceNo).unwrap()
      setSale(response.data)
    } catch (error) {
      setSearchError(getErrorMessage(error, "Unable to find that sale."))
    }
  }

  const handleQuantityChange = (saleItemId: string, value: string) => {
    const quantity = Math.max(0, Math.floor(Number(value) || 0))
    const item = sale?.items.find((saleItem) => saleItem.id === saleItemId)
    if (!item) return

    const remaining = getRemainingQuantity(
      saleItemId,
      item.quantity,
      processedQuantities
    )
    const replacement = replacements[saleItemId]
    const availableReplacementStock = replacement
      ? getAvailableStock(replacement.id, saleItemId, replacements, quantities)
      : remaining
    const nextQuantity = Math.min(
      remaining,
      availableReplacementStock,
      quantity
    )

    setQuantities((current) => ({ ...current, [saleItemId]: nextQuantity }))
    if (nextQuantity > 0) setFocusedSaleItemId(saleItemId)
    if (nextQuantity === 0) {
      setReplacements((current) => {
        const next = { ...current }
        delete next[saleItemId]
        return next
      })
    }
  }

  const handleReplacementScan = async (saleItemId: string) => {
    const code = replacementCodes[saleItemId]?.trim()
    if (!code) return

    try {
      const { data: scanned } = await scanProduct({ code }).unwrap()
      const originalItem = sale?.items.find((item) => item.id === saleItemId)
      if (!originalItem) return
      if (scanned.variantId === originalItem.variantId) {
        toast.warning("Choose a different product", {
          description: "The returned variant cannot be its own replacement.",
        })
        return
      }
      if (scanned.stockQty < (quantities[saleItemId] ?? 0)) {
        toast.warning("Not enough stock", {
          description: `Only ${scanned.stockQty} of ${scanned.productName} is available.`,
        })
        return
      }
      const reservedByOthers = Object.entries(replacements).reduce(
        (total, [otherSaleItemId, replacement]) =>
          otherSaleItemId !== saleItemId &&
          replacement.id === scanned.variantId
            ? total + (quantities[otherSaleItemId] ?? 0)
            : total,
        0
      )
      if (
        scanned.stockQty - reservedByOthers <
        (quantities[saleItemId] ?? 0)
      ) {
        toast.warning("Not enough stock", {
          description: "That variant is already selected for another exchange item.",
        })
        return
      }
      const option: ReplacementOption = {
        id: scanned.variantId,
        productName: scanned.productName,
        colorName: scanned.colorName,
        colorHex: scanned.colorHex ?? null,
        sizeName: scanned.size,
        sku: scanned.sku,
        price: Number(scanned.sellingPrice),
        stockQty: scanned.stockQty,
        imageUrl: scanned.thumbnailUrl,
      }
      setReplacements((current) => ({ ...current, [saleItemId]: option }))
      setReplacementCodes((current) => ({ ...current, [saleItemId]: "" }))
      toast.success(`${scanned.productName} selected as replacement`)
    } catch (error) {
      toast.error(getErrorMessage(error, "No product matched that SKU or QR code."))
    }
  }

  const handleSubmit = async () => {
    if (
      !sale ||
      !canExchangeSale ||
      isLoadingHistory ||
      selectedItems.length === 0 ||
      selectedItems.some((item) => !replacements[item.id]) ||
      !canSubmitSettlement
    ) {
      return
    }

    setSubmitError(null)
    try {
      const replacementPayments =
        replacementTenderRequired &&
        replacementPaidCents > 0 &&
        replacementPaymentMethod
          ? [
              {
                method: replacementPaymentMethod,
                amount: replacementPaidCents / 100,
                ...(replacementPaymentReference.trim()
                  ? { reference: replacementPaymentReference.trim() }
                  : {}),
              },
            ]
          : undefined
      const response = await createExchange({
        saleId: sale.id,
        reason: reason.trim() || undefined,
        isFullPayment,
        ...(replacementPayments ? { payments: replacementPayments } : {}),
        ...(isFullPayment && replacementPaymentMethod && !replacementPayments
          ? { paymentMethod: replacementPaymentMethod }
          : {}),
        ...(replacementDueCents > 0 && dueDate
          ? { dueDate: new Date(`${dueDate}T00:00:00`).toISOString() }
          : {}),
        ...(refundPayoutCents > 0 && refundMethod
          ? {
              refundMethod,
              ...(refundReference.trim()
                ? { refundReference: refundReference.trim() }
                : {}),
            }
          : {}),
        items: selectedItems.map((item) => ({
          saleItemId: item.id,
          replacementVariantId: replacements[item.id].id,
          quantity: quantities[item.id],
        })),
      }).unwrap()
      setCompletedExchange(response.data)
      toast.success(
        `Exchange completed. Replacement invoice ${response.data.replacementSale.invoiceNo}`
      )
      setSale(null)
      setQuantities({})
      setFocusedSaleItemId(null)
      setReplacements({})
      setReason("")
      setIsFullPayment(true)
      setReplacementPaymentMethod("")
      setReplacementPaymentReference("")
      setPartialPaymentAmount("")
      setDueDate("")
      setRefundMethod("")
      setRefundReference("")
    } catch (error) {
      const message = getErrorMessage(error, "Unable to process this exchange.")
      setSubmitError(message)
      toast.error(message)
    }
  }

  return (
    <PageContainer>
      <div className="space-y-6">
        <ExchangeCounterHeader
          onBack={() => navigate("/app/refund")}
          selectedCount={selectedItems.length}
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            <ExchangeSaleLookup
              isSearching={isSearching}
              sale={sale}
              summarySale={sale ? toRefundSale(sale) : null}
              searchError={searchError}
              onSearch={(invoiceNo) => void handleSearch(invoiceNo)}
              onViewRefund={setSelectedRefund}
            />

            {completedExchange ? (
              <ExchangeCompletedSummary exchange={completedExchange} />
            ) : null}

            <AnimatePresence initial={false} mode="wait">
              {sale ? (
                <motion.div
                  key={`items-${sale.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                >
                  <ExchangePurchasedItems
                    items={exchangeableItemViews}
                    isLoadingHistory={isLoadingHistory}
                    historyError={historyError}
                    canExchangeSale={canExchangeSale}
                    onQuantityChange={handleQuantityChange}
                    onFocusItem={setFocusedSaleItemId}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="empty-items"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                >
                  <ExchangeEmptyState />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
            <AnimatePresence initial={false} mode="wait">
              {sale && canExchangeSale && selectedItems.length > 0 ? (
                <motion.div
                  key={`exchange-${sale.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="space-y-4"
                >
                  <ExchangeReplacementScanner
                    itemName={activeReplacementItem?.productName}
                    replacement={activeReplacement}
                    code={
                      activeReplacementItemId
                        ? replacementCodes[activeReplacementItemId] ?? ""
                        : ""
                    }
                    canScan={
                      Boolean(activeReplacementItemId) && !isLoadingHistory
                    }
                    isScanning={isScanningProduct}
                    onCodeChange={(value) => {
                      if (activeReplacementItemId) {
                        setReplacementCodes((current) => ({
                          ...current,
                          [activeReplacementItemId]: value,
                        }))
                      }
                    }}
                    onScan={() => {
                      if (activeReplacementItemId) {
                        void handleReplacementScan(activeReplacementItemId)
                      }
                    }}
                  />

                  <ExchangeSettlementPanel
                    sale={sale}
                    selectedItems={selectedItems}
                    quantities={quantities}
                    processedQuantities={processedQuantities}
                    netRefundableCentsByItem={netRefundableCentsByItem}
                    replacements={replacements}
                    amounts={{
                      returnAmountCents,
                      dueOffsetCents,
                      originalDueAfterExchangeCents,
                      refundPayoutCents,
                      replacementTotalCents,
                      replacementPaidCents,
                      replacementDueCents,
                      projectedCustomerDueCents,
                    }}
                    payment={{
                      isFullPayment,
                      onFullPaymentChange: setIsFullPayment,
                      replacementPaymentMethod,
                      onReplacementPaymentMethodChange:
                        setReplacementPaymentMethod,
                      replacementPaymentReference,
                      onReplacementPaymentReferenceChange:
                        setReplacementPaymentReference,
                      partialPaymentAmount,
                      onPartialPaymentAmountChange: setPartialPaymentAmount,
                      partialPaymentCents,
                      dueDate,
                      onDueDateChange: setDueDate,
                      refundMethod,
                      onRefundMethodChange: setRefundMethod,
                      refundReference,
                      onRefundReferenceChange: setRefundReference,
                      replacementTenderRequired,
                      isPaymentAmountValid,
                      needsCustomerForDue,
                      needsCustomerForOriginalOffset,
                      hasInsufficientReplacementStock,
                      canSubmitSettlement,
                    }}
                    reason={reason}
                    onReasonChange={setReason}
                    historyError={historyError}
                    isLoadingHistory={isLoadingHistory}
                    canExchangeSale={canExchangeSale}
                    isSubmitting={isSubmitting}
                    submitError={submitError}
                    onSubmit={() => void handleSubmit()}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="exchange-hint"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <ExchangeCounterAsideHint
                    saleLoaded={Boolean(sale)}
                    canExchangeSale={canExchangeSale}
                    hasEligibleItems={eligibleItems.length > 0}
                  />
                </motion.div>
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

function getProcessedQuantities(
  refunds: Refund[],
  exchanges: Exchange[]
): Record<string, number> {
  const processed: Record<string, number> = {}

  for (const refund of refunds) {
    for (const item of refund.items ?? []) {
      processed[item.saleItemId] =
        (processed[item.saleItemId] ?? 0) + item.quantity
    }
  }

  for (const exchange of exchanges) {
    for (const item of exchange.items ?? []) {
      processed[item.originalSaleItemId] =
        (processed[item.originalSaleItemId] ?? 0) + item.quantity
    }
  }

  return processed
}

function getNetRefundableCentsByItem(
  items: SaleByInvoice["items"],
  saleDiscount: number
) {
  const itemSubtotalCents = items.map((item) =>
    Math.max(0, Math.round(Number(item.subtotal) * 100))
  )
  const saleSubtotalCents = itemSubtotalCents.reduce(
    (sum, subtotal) => sum + subtotal,
    0
  )
  const saleDiscountCents = Math.min(
    Math.max(
      0,
      Math.round((Number.isFinite(saleDiscount) ? saleDiscount : 0) * 100)
    ),
    saleSubtotalCents
  )
  const itemDiscountCents = itemSubtotalCents.map((subtotal) =>
    saleSubtotalCents > 0
      ? Math.floor((saleDiscountCents * subtotal) / saleSubtotalCents)
      : 0
  )
  const remainders = itemSubtotalCents
    .map((subtotal, index) => ({
      index,
      remainder:
        saleSubtotalCents > 0
          ? (saleDiscountCents * subtotal) % saleSubtotalCents
          : 0,
    }))
    .sort(
      (left, right) =>
        right.remainder - left.remainder || left.index - right.index
    )
  let unallocatedDiscountCents =
    saleDiscountCents -
    itemDiscountCents.reduce((sum, discount) => sum + discount, 0)

  for (const { index } of remainders) {
    if (unallocatedDiscountCents === 0) break
    itemDiscountCents[index] += 1
    unallocatedDiscountCents -= 1
  }

  return new Map(
    items.map((item, index) => [
      item.id,
      Math.max(0, itemSubtotalCents[index] - itemDiscountCents[index]),
    ])
  )
}

function getRemainingQuantity(
  saleItemId: string,
  soldQuantity: number,
  processed: Record<string, number>
) {
  return Math.max(0, soldQuantity - (processed[saleItemId] ?? 0))
}

function getAvailableStock(
  variantId: string,
  saleItemId: string,
  replacements: Record<string, ReplacementOption>,
  quantities: Record<string, number>
) {
  const replacement = replacements[saleItemId]
  if (!replacement || replacement.id !== variantId) return 0

  const reservedByOthers = Object.entries(replacements).reduce(
    (total, [otherSaleItemId, option]) =>
      otherSaleItemId !== saleItemId && option.id === variantId
        ? total + (quantities[otherSaleItemId] ?? 0)
        : total,
    0
  )
  return Math.max(0, replacement.stockQty - reservedByOthers)
}

function toRefundSale(sale: SaleByInvoice): Sale {
  return {
    id: sale.id,
    invoiceNo: sale.invoiceNo,
    customerId: sale.customerId,
    customer: {
      name: sale.customer?.name ?? "Walk-in customer",
      phone: sale.customer?.phone ?? "—",
    },
    status: sale.status,
    total: Number(sale.total),
    discount: Number(sale.discount),
    paidAmount: Number(sale.paidAmount),
    dueAmount: Number(sale.dueAmount),
    paymentStatus: sale.paymentStatus,
    payments: sale.payments,
    createdAt: sale.createdAt,
    items: sale.items.map((item) => ({
      ...item,
      unitPrice: Number(item.unitPrice),
      discount: Number(item.discount),
      subtotal: Number(item.subtotal),
      alreadyRefundedQty: item.alreadyRefundedQty ?? 0,
    })),
  }
}
