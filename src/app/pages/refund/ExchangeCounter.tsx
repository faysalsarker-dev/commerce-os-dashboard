import { useEffect, useMemo, useState, type ReactNode } from "react"
import {
  ArrowLeft,
  ArrowLeftRight,
  Loader2,
  PackageCheck,
  Search,
} from "lucide-react"
import { useNavigate } from "react-router"
import { PageContainer } from "@/components/shared/common"
import { PageHeader } from "@/components/modules/Products/PageHeader"
import { SaleSearch } from "@/components/modules/refund/SaleSearch"
import { SaleSummaryCard } from "@/components/modules/refund/SaleSummaryCard"
import RefundDetailsDialog from "@/components/modules/refund/RefundDetailsDialog"
import type { Sale } from "@/components/modules/refund/types"
import {
  Badge,
  Button,
  Card,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/ui"
import {
  useCreateExchangeMutation,
  useGetExchangesBySaleQuery,
  useGetProductsQuery,
  useGetRefundsBySaleQuery,
  useLazyGetSaleByInvoiceQuery,
} from "@/redux/hooks"
import type { Product } from "@/types/data-types/product/product.types"
import type {
  CreateExchangeResponse,
  Exchange,
} from "@/types/data-types/refund/refund.types"
import type { Refund } from "@/types/data-types/refund/refund.types"
import type { SaleByInvoice } from "@/types/data-types/sales/sales.types"
import {
  TENDER_METHODS,
  type TenderMethod,
} from "@/types/data-types/payment.types"
import { formatCurrency } from "@/lib/formatCurrency"
import { getErrorMessage } from "@/utils/asyncHandler"
import { toast } from "sonner"

interface ReplacementOption {
  id: string
  productName: string
  colorName: string
  sizeName: string
  sku: string
  price: number
  stockQty: number
}

export default function ExchangeCounter() {
  const navigate = useNavigate()
  const [sale, setSale] = useState<SaleByInvoice | null>(null)
  const [selectedRefund, setSelectedRefund] = useState<Refund | null>(null)
  const [completedExchange, setCompletedExchange] =
    useState<CreateExchangeResponse | null>(null)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [replacements, setReplacements] = useState<
    Record<string, ReplacementOption>
  >({})
  const [reason, setReason] = useState("")
  const [productSearch, setProductSearch] = useState("")
  const [debouncedProductSearch, setDebouncedProductSearch] = useState("")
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

  const [getSaleByInvoice, { isFetching: isSearching }] =
    useLazyGetSaleByInvoiceQuery()
  const [createExchange, { isLoading: isSubmitting }] =
    useCreateExchangeMutation()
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
  const {
    data: productsResponse,
    isFetching: isLoadingProducts,
    error: productsError,
  } = useGetProductsQuery(
    {
      limit: 100,
      searchTerm: debouncedProductSearch || undefined,
    },
    { skip: !sale }
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedProductSearch(productSearch.trim())
    }, 300)
    return () => clearTimeout(timer)
  }, [productSearch])

  const isLoadingHistory = isLoadingRefunds || isLoadingExchanges

  const processedQuantities = useMemo(
    () =>
      getProcessedQuantities(
        refundsResponse?.data ?? [],
        exchangesResponse?.data ?? []
      ),
    [refundsResponse?.data, exchangesResponse?.data]
  )

  const replacementOptions = useMemo(
    () => flattenProducts(productsResponse?.data ?? []),
    [productsResponse?.data]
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
    setReplacements({})
    setReason("")
    setIsFullPayment(true)
    setReplacementPaymentMethod("")
    setReplacementPaymentReference("")
    setPartialPaymentAmount("")
    setDueDate("")
    setRefundMethod("")
    setRefundReference("")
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
    if (nextQuantity === 0) {
      setReplacements((current) => {
        const next = { ...current }
        delete next[saleItemId]
        return next
      })
    }
  }

  const handleReplacementChange = (saleItemId: string, variantId: string) => {
    const option = getOptionsForSaleItem(
      saleItemId,
      sale?.items ?? [],
      replacementOptions,
      replacements,
      quantities
    ).find((candidate) => candidate.id === variantId)

    if (!option) return
    setReplacements((current) => ({ ...current, [saleItemId]: option }))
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
      setReplacements({})
      setReason("")
      setProductSearch("")
      setDebouncedProductSearch("")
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
        <div className="flex flex-wrap items-start justify-between gap-3">
          <PageHeader
            title="Exchange products"
            description="Return eligible items and create a linked replacement sale, with each balance settled separately."
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/app/refund")}
          >
            <ArrowLeft className="size-4" />
            Back to refunds
          </Button>
        </div>

        <Card className="space-y-4 p-4">
          <StepLabel index={1} title="Find the sale" />
          <SaleSearch
            onSearch={(invoice) => void handleSearch(invoice)}
            isSearching={isSearching}
          />
          {searchError ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {searchError}
            </p>
          ) : null}
          {productsError ? (
            <Notice destructive>
              {getErrorMessage(
                productsError,
                "Replacement products could not be loaded."
              )}
            </Notice>
          ) : null}
          {sale ? (
            <SaleSummaryCard
              sale={toRefundSale(sale)}
              onViewRefund={setSelectedRefund}
            />
          ) : null}
        </Card>

        {completedExchange ? (
          <Card className="space-y-3 border-primary/20 p-4">
            <StepLabel index={4} title="Exchange completed" />
            <p className="text-sm text-muted-foreground">
              Original invoice {completedExchange.sale.invoiceNo} was updated.
              Replacement invoice{" "}
              <span className="font-semibold text-foreground">
                {completedExchange.replacementSale.invoiceNo}
              </span>{" "}
              was created.
            </p>
            <div className="space-y-2 border-t border-border pt-3 text-sm">
              <MoneyRow
                label="Return credit"
                cents={Math.round(
                  Number(completedExchange.exchange.returnAmount ?? 0) * 100
                )}
              />
              <MoneyRow
                label="Applied to original invoice due"
                cents={
                  -Math.round(
                    Number(completedExchange.exchange.dueOffsetAmount ?? 0) *
                      100
                  )
                }
              />
              <MoneyRow
                label="Refund payout"
                cents={Math.round(
                  Number(completedExchange.exchange.payoutAmount ?? 0) * 100
                )}
              />
              <MoneyRow
                label="Original invoice due after exchange"
                cents={Math.round(
                  Number(completedExchange.sale.dueAmount) * 100
                )}
              />
              <MoneyRow
                label="Replacement sale total"
                cents={Math.round(
                  Number(completedExchange.replacementSale.total) * 100
                )}
                strong
              />
              <MoneyRow
                label="Replacement sale paid"
                cents={Math.round(
                  Number(completedExchange.replacementSale.paidAmount) * 100
                )}
              />
              <MoneyRow
                label="Replacement sale due"
                cents={Math.round(
                  Number(completedExchange.replacementSale.dueAmount) * 100
                )}
                strong
              />
            </div>
          </Card>
        ) : null}

        {sale ? (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
            <section className="space-y-4">
              <Card className="space-y-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StepLabel index={2} title="Choose items and replacements" />
                  <Badge variant="outline">
                    {eligibleItems.length} eligible item(s)
                  </Badge>
                </div>

                {!canExchangeSale ? (
                  <Notice>
                    Exchanges are available for completed, confirmed, or
                    partially returned sales only.
                  </Notice>
                ) : null}

                {isLoadingHistory ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" />
                    Checking previous refunds and exchanges...
                  </div>
                ) : null}

                {!isLoadingHistory && historyError ? (
                  <Notice destructive>{historyError}</Notice>
                ) : null}

                {!isLoadingHistory && !historyError && eligibleItems.length ? (
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        value={productSearch}
                        onChange={(event) =>
                          setProductSearch(event.target.value)
                        }
                        placeholder="Search replacement products by name or description..."
                        className="pl-9"
                      />
                    </div>
                    {isLoadingProducts ? (
                      <p className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="size-4 animate-spin" />
                        Loading replacement products...
                      </p>
                    ) : null}

                    {eligibleItems.map((item) => {
                      const remaining = getRemainingQuantity(
                        item.id,
                        item.quantity,
                        processedQuantities
                      )
                      const requestedQuantity = quantities[item.id] ?? 0
                      const options = getOptionsForSaleItem(
                        item.id,
                        sale.items,
                        replacementOptions,
                        replacements,
                        quantities
                      )
                      const selectedReturnValueCents =
                        getSelectedReturnValueCents(
                          item,
                          requestedQuantity,
                          processedQuantities[item.id] ?? 0,
                          netRefundableCentsByItem.get(item.id) ?? 0
                        )
                      const selectedReplacement = replacements[item.id]
                      const displayOptions =
                        selectedReplacement &&
                        !options.some(
                          (option) => option.id === selectedReplacement.id
                        )
                          ? [selectedReplacement, ...options]
                          : options

                      return (
                        <article
                          key={item.id}
                          className="space-y-3 rounded-xl border border-border/70 p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-semibold">
                                {item.productName}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                SKU {item.sku} · Net return value for this line{" "}
                                {formatCurrency(
                                  (netRefundableCentsByItem.get(item.id) ?? 0) /
                                    100
                                )}
                              </p>
                              <p className="mt-1 text-xs text-muted-foreground">
                                {remaining} of {item.quantity} unit(s) remain
                                eligible
                              </p>
                              {requestedQuantity > 0 ? (
                                <p className="mt-1 text-sm font-medium">
                                  Return credit for {requestedQuantity}:{" "}
                                  {formatCurrency(
                                    selectedReturnValueCents / 100
                                  )}
                                </p>
                              ) : null}
                            </div>
                            <label className="space-y-1 text-xs text-muted-foreground">
                              Quantity
                              <Input
                                type="number"
                                min={0}
                                max={remaining}
                                step={1}
                                value={requestedQuantity}
                                onChange={(event) =>
                                  handleQuantityChange(
                                    item.id,
                                    event.target.value
                                  )
                                }
                                disabled={!canExchangeSale || isLoadingHistory}
                                className="w-24"
                              />
                            </label>
                          </div>

                          {requestedQuantity > 0 ? (
                            <div className="space-y-2">
                              <label
                                htmlFor={`replacement-${item.id}`}
                                className="text-sm font-medium"
                              >
                                Replacement variant
                              </label>
                              <Select
                                value={selectedReplacement?.id ?? ""}
                                onValueChange={(variantId) => {
                                  if (variantId) {
                                    handleReplacementChange(item.id, variantId)
                                  }
                                }}
                                disabled={
                                  !canExchangeSale ||
                                  isLoadingHistory ||
                                  isLoadingProducts
                                }
                              >
                                <SelectTrigger
                                  id={`replacement-${item.id}`}
                                  className="w-full"
                                >
                                  <SelectValue placeholder="Choose a replacement variant" />
                                </SelectTrigger>
                                <SelectContent>
                                  {displayOptions.length ? (
                                    displayOptions.map((option) => (
                                      <SelectItem
                                        key={option.id}
                                        value={option.id}
                                      >
                                        {formatReplacementLabel(option)}
                                      </SelectItem>
                                    ))
                                  ) : completedExchange ? null : (
                                    <SelectItem value="no-match" disabled>
                                      No in-stock replacement variants found
                                    </SelectItem>
                                  )}
                                </SelectContent>
                              </Select>
                              {!options.length ? (
                                <p className="text-xs text-muted-foreground">
                                  No in-stock replacement variants were found.
                                  Try another search.
                                </p>
                              ) : null}
                            </div>
                          ) : null}
                        </article>
                      )
                    })}
                  </div>
                ) : null}

                {!isLoadingHistory && !historyError && !eligibleItems.length ? (
                  <Notice>
                    Every item on this sale has already been refunded or
                    exchanged.
                  </Notice>
                ) : null}
              </Card>
            </section>

            <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
              <Card className="space-y-4 p-4">
                <StepLabel index={3} title="Confirm exchange" />
                <Notice>
                  Return credit first reduces the original invoice&apos;s due.
                  Any remaining credit is paid out. The replacement products are
                  recorded as a separate sale, with their own payment or
                  customer balance.
                </Notice>
                <label className="space-y-2 text-sm font-medium">
                  Reason (optional)
                  <Textarea
                    rows={3}
                    maxLength={500}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder="Add a note about this exchange"
                  />
                </label>
                {selectedItems.length ? (
                  <div className="space-y-2 border-t border-border pt-3">
                    {selectedItems.map((item) => (
                      <div key={item.id} className="space-y-1 text-sm">
                        <div className="flex justify-between gap-3">
                          <span className="min-w-0 truncate">
                            Return: {item.productName} × {quantities[item.id]}
                          </span>
                          <span className="shrink-0">
                            {formatCurrency(
                              getSelectedReturnValueCents(
                                item,
                                quantities[item.id] ?? 0,
                                processedQuantities[item.id] ?? 0,
                                netRefundableCentsByItem.get(item.id) ?? 0
                              ) / 100
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between gap-3 text-muted-foreground">
                          <span className="min-w-0 truncate">
                            Replace with:{" "}
                            {replacements[item.id]?.productName ??
                              "Choose replacement"}{" "}
                            × {quantities[item.id]}
                          </span>
                          <span className="shrink-0">
                            {replacements[item.id]
                              ? formatCurrency(
                                  (Math.round(
                                    replacements[item.id].price * 100
                                  ) *
                                    quantities[item.id]) /
                                    100
                                )
                              : "—"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
                <div className="space-y-2 border-t border-border pt-3 text-sm">
                  <MoneyRow label="Return credit" cents={returnAmountCents} />
                  <MoneyRow
                    label={`Applied to ${sale.invoiceNo} due`}
                    cents={-dueOffsetCents}
                  />
                  <MoneyRow
                    label="Original invoice due after exchange"
                    cents={originalDueAfterExchangeCents}
                  />
                  {refundPayoutCents > 0 ? (
                    <MoneyRow label="Refund payout" cents={refundPayoutCents} />
                  ) : null}
                  <MoneyRow
                    label="Replacement sale total"
                    cents={replacementTotalCents}
                    strong
                  />
                  <MoneyRow
                    label="Replacement paid now"
                    cents={replacementPaidCents}
                  />
                  <MoneyRow
                    label="Replacement sale due"
                    cents={replacementDueCents}
                    strong={replacementDueCents > 0}
                  />
                  {sale.customerId ? (
                    <MoneyRow
                      label="Projected customer balance due"
                      cents={Math.max(0, projectedCustomerDueCents)}
                    />
                  ) : null}
                </div>

                <div className="space-y-3 rounded-lg border border-border p-3">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={isFullPayment}
                      onChange={(event) =>
                        setIsFullPayment(event.target.checked)
                      }
                      className="size-4 accent-primary"
                    />
                    Replacement sale is paid in full
                  </label>
                  {isFullPayment ? (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground">
                        Select the tender received for the replacement sale.
                      </p>
                      <Select
                        value={replacementPaymentMethod}
                        onValueChange={(value) =>
                          setReplacementPaymentMethod(
                            isTenderMethod(value) ? value : ""
                          )
                        }
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select payment method" />
                        </SelectTrigger>
                        <SelectContent>
                          {TENDER_METHODS.map((method) => (
                            <SelectItem key={method.value} value={method.value}>
                              {method.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <label className="space-y-1 text-sm">
                        Amount paid now
                        <Input
                          type="number"
                          min={0}
                          max={replacementTotalCents / 100}
                          step="0.01"
                          value={partialPaymentAmount}
                          onChange={(event) =>
                            setPartialPaymentAmount(event.target.value)
                          }
                          placeholder="0.00"
                        />
                      </label>
                      {partialPaymentCents > 0 ? (
                        <Select
                          value={replacementPaymentMethod}
                          onValueChange={(value) =>
                            setReplacementPaymentMethod(
                              isTenderMethod(value) ? value : ""
                            )
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select payment method" />
                          </SelectTrigger>
                          <SelectContent>
                            {TENDER_METHODS.map((method) => (
                              <SelectItem
                                key={method.value}
                                value={method.value}
                              >
                                {method.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : null}
                      {replacementDueCents > 0 ? (
                        <label className="space-y-1 text-sm">
                          Due date (optional)
                          <Input
                            type="date"
                            value={dueDate}
                            onChange={(event) => setDueDate(event.target.value)}
                          />
                        </label>
                      ) : null}
                    </div>
                  )}
                  {replacementPaymentMethod &&
                  replacementPaymentMethod !== "CASH" &&
                  replacementTenderRequired ? (
                    <Input
                      value={replacementPaymentReference}
                      onChange={(event) =>
                        setReplacementPaymentReference(event.target.value)
                      }
                      placeholder="Payment reference (optional)"
                    />
                  ) : null}
                  {!isPaymentAmountValid ? (
                    <p role="alert" className="text-xs text-destructive">
                      Payment cannot exceed the replacement sale total.
                    </p>
                  ) : null}
                  {needsCustomerForDue ? (
                    <p role="alert" className="text-xs text-destructive">
                      A customer must be attached to the original sale to leave
                      a replacement balance due.
                    </p>
                  ) : null}
                  {hasInsufficientReplacementStock ? (
                    <p role="alert" className="text-xs text-destructive">
                      A selected replacement no longer has enough stock. Adjust
                      the quantity or choose another variant.
                    </p>
                  ) : null}
                </div>

                {needsCustomerForOriginalOffset ? (
                  <Notice destructive>
                    The original sale has an outstanding due, but no customer is
                    attached to apply return credit against it.
                  </Notice>
                ) : null}

                {refundPayoutCents > 0 ? (
                  <div className="space-y-2 rounded-lg border border-border p-3">
                    <p className="text-sm font-medium">
                      Return-credit payout method
                    </p>
                    <Select
                      value={refundMethod}
                      onValueChange={(value) =>
                        setRefundMethod(isTenderMethod(value) ? value : "")
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select payout method" />
                      </SelectTrigger>
                      <SelectContent>
                        {TENDER_METHODS.map((method) => (
                          <SelectItem key={method.value} value={method.value}>
                            {method.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {refundMethod && refundMethod !== "CASH" ? (
                      <Input
                        value={refundReference}
                        onChange={(event) =>
                          setRefundReference(event.target.value)
                        }
                        placeholder="Payout reference (optional)"
                      />
                    ) : null}
                  </div>
                ) : null}
                {!canSubmitSettlement && selectedItems.length > 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Complete the payment choices above before processing.
                  </p>
                ) : null}
                {submitError ? (
                  <p role="alert" className="text-sm text-destructive">
                    {submitError}
                  </p>
                ) : null}
                <Button
                  type="button"
                  className="w-full"
                  disabled={
                    !canExchangeSale ||
                    isLoadingHistory ||
                    Boolean(historyError) ||
                    isSubmitting ||
                    selectedItems.length === 0 ||
                    selectedItems.some((item) => !replacements[item.id]) ||
                    !canSubmitSettlement
                  }
                  onClick={() => void handleSubmit()}
                >
                  {isSubmitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ArrowLeftRight className="size-4" />
                  )}
                  Process exchange
                </Button>
              </Card>
            </aside>
          </div>
        ) : (
          <Card className="flex min-h-56 flex-col items-center justify-center gap-3 border-dashed p-6 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
              <PackageCheck className="size-6" />
            </span>
            <div className="space-y-1">
              <p className="font-semibold">No sale selected</p>
              <p className="max-w-md text-sm text-muted-foreground">
                Search for a sale by invoice number to review eligible items and
                select replacement products.
              </p>
            </div>
          </Card>
        )}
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

function isTenderMethod(value: string | null): value is TenderMethod {
  return TENDER_METHODS.some((method) => method.value === value)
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

function getSelectedReturnValueCents(
  item: SaleByInvoice["items"][number],
  quantity: number,
  alreadyProcessed: number,
  netRefundableCents: number
) {
  if (quantity <= 0 || item.quantity <= 0) return 0

  return (
    Math.round(
      (netRefundableCents * (alreadyProcessed + quantity)) / item.quantity
    ) - Math.round((netRefundableCents * alreadyProcessed) / item.quantity)
  )
}

function MoneyRow({
  label,
  cents,
  strong = false,
}: {
  label: string
  cents: number
  strong?: boolean
}) {
  const amount = `${cents < 0 ? "-" : ""}${formatCurrency(Math.abs(cents) / 100)}`

  return (
    <div
      className={`flex justify-between gap-3 ${
        strong ? "font-semibold text-foreground" : "text-muted-foreground"
      }`}
    >
      <span>{label}</span>
      <span className="shrink-0">{amount}</span>
    </div>
  )
}

function getRemainingQuantity(
  saleItemId: string,
  soldQuantity: number,
  processed: Record<string, number>
) {
  return Math.max(0, soldQuantity - (processed[saleItemId] ?? 0))
}

function flattenProducts(products: Product[]): ReplacementOption[] {
  return products.flatMap((product) =>
    product.colors.flatMap((color) =>
      color.variants.map((variant) => ({
        id: variant.id,
        productName: product.name,
        colorName: color.colorName,
        sizeName: variant.size.size,
        sku: variant.sku,
        price: Number(variant.sellingPriceOverride ?? product.sellingPrice),
        stockQty: variant.stockQty,
      }))
    )
  )
}

function getOptionsForSaleItem(
  saleItemId: string,
  saleItems: SaleByInvoice["items"],
  options: ReplacementOption[],
  selected: Record<string, ReplacementOption>,
  quantities: Record<string, number>
) {
  const item = saleItems.find((saleItem) => saleItem.id === saleItemId)
  if (!item) return []

  return options.filter((option) => {
    if (option.id === item.variantId || option.stockQty < 1) return false

    const reservedByOthers = Object.entries(selected).reduce(
      (total, [otherSaleItemId, replacement]) =>
        otherSaleItemId !== saleItemId && replacement.id === option.id
          ? total + (quantities[otherSaleItemId] ?? 0)
          : total,
      0
    )
    const requested = Math.max(1, quantities[saleItemId] ?? 0)
    return option.stockQty - reservedByOthers >= requested
  })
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

function formatReplacementLabel(option: ReplacementOption) {
  return `${option.productName} · ${option.colorName} / ${option.sizeName} · ${option.sku} · ${formatCurrency(option.price)} · ${option.stockQty} in stock`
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

function StepLabel({ index, title }: { index: number; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <Badge
        variant="secondary"
        className="size-5 justify-center rounded-full p-0 text-xs"
      >
        {index}
      </Badge>
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
    </div>
  )
}

function Notice({
  children,
  destructive = false,
}: {
  children: ReactNode
  destructive?: boolean
}) {
  return (
    <div
      className={`rounded-lg border p-3 text-sm ${
        destructive
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "border-border bg-muted/50 text-muted-foreground"
      }`}
    >
      {children}
    </div>
  )
}
