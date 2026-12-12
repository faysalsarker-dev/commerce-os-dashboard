import { ArrowLeftRight, Loader2 } from "lucide-react"
import {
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
import { formatCurrency } from "@/lib/formatCurrency"
import {
  TENDER_METHODS,
  type TenderMethod,
} from "@/types/data-types/payment.types"
import type { SaleByInvoice } from "@/types/data-types/sales/sales.types"
import { MoneyRow, Notice, StepLabel } from "./ExchangeCounterComponents"
import { getSelectedReturnValueCents } from "./exchange-counter.utils"
import type { ReplacementOption } from "./exchange-counter.types"

interface SettlementAmounts {
  returnAmountCents: number
  dueOffsetCents: number
  originalDueAfterExchangeCents: number
  refundPayoutCents: number
  replacementTotalCents: number
  replacementPaidCents: number
  replacementDueCents: number
  projectedCustomerDueCents: number
}

interface SettlementPaymentState {
  isFullPayment: boolean
  onFullPaymentChange: (value: boolean) => void
  replacementPaymentMethod: TenderMethod | ""
  onReplacementPaymentMethodChange: (value: TenderMethod | "") => void
  replacementPaymentReference: string
  onReplacementPaymentReferenceChange: (value: string) => void
  partialPaymentAmount: string
  onPartialPaymentAmountChange: (value: string) => void
  partialPaymentCents: number
  dueDate: string
  onDueDateChange: (value: string) => void
  refundMethod: TenderMethod | ""
  onRefundMethodChange: (value: TenderMethod | "") => void
  refundReference: string
  onRefundReferenceChange: (value: string) => void
  replacementTenderRequired: boolean
  isPaymentAmountValid: boolean
  needsCustomerForDue: boolean
  needsCustomerForOriginalOffset: boolean
  hasInsufficientReplacementStock: boolean
  canSubmitSettlement: boolean
}

interface ExchangeSettlementPanelProps {
  sale: SaleByInvoice
  selectedItems: SaleByInvoice["items"]
  quantities: Record<string, number>
  processedQuantities: Record<string, number>
  netRefundableCentsByItem: Map<string, number>
  replacements: Record<string, ReplacementOption>
  amounts: SettlementAmounts
  payment: SettlementPaymentState
  reason: string
  onReasonChange: (value: string) => void
  historyError: string | null
  isLoadingHistory: boolean
  canExchangeSale: boolean
  isSubmitting: boolean
  submitError: string | null
  onSubmit: () => void
}

export function ExchangeSettlementPanel({
  sale,
  selectedItems,
  quantities,
  processedQuantities,
  netRefundableCentsByItem,
  replacements,
  amounts,
  payment,
  reason,
  onReasonChange,
  historyError,
  isLoadingHistory,
  canExchangeSale,
  isSubmitting,
  submitError,
  onSubmit,
}: ExchangeSettlementPanelProps) {
  const canProcess =
    canExchangeSale &&
    !isLoadingHistory &&
    !historyError &&
    !isSubmitting &&
    selectedItems.length > 0 &&
    selectedItems.every((item) => replacements[item.id]) &&
    payment.canSubmitSettlement

  return (
    <Card className="space-y-4 p-4">
      <div className="space-y-3 border-b border-border pb-3">
        <div className="flex items-center justify-between gap-3">
          <StepLabel index={4} title="Confirm exchange" />
          <span className="numeric text-xs text-muted-foreground">
            {selectedItems.length} item(s)
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Return credit</p>
            <p className="numeric text-xl font-semibold">
              {formatCurrency(amounts.returnAmountCents / 100)}
            </p>
          </div>
          <div className="min-w-0 text-right">
            <p className="text-xs text-muted-foreground">Replacement total</p>
            <p className="numeric text-xl font-semibold">
              {formatCurrency(amounts.replacementTotalCents / 100)}
            </p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Return credit offsets the original invoice due before any remaining
          amount is paid out.
        </p>
      </div>
      <label className="space-y-2 text-sm font-medium">
        Reason (optional)
        <Textarea
          rows={3}
          maxLength={500}
          value={reason}
          onChange={(event) => onReasonChange(event.target.value)}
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
                  {replacements[item.id]?.productName ?? "Choose replacement"}{" "}
                  × {quantities[item.id]}
                </span>
                <span className="shrink-0">
                  {replacements[item.id]
                    ? formatCurrency(
                        (Math.round(replacements[item.id].price * 100) *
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
        <MoneyRow
          label={`Applied to ${sale.invoiceNo} due`}
          cents={-amounts.dueOffsetCents}
        />
        <MoneyRow
          label="Original invoice due after exchange"
          cents={amounts.originalDueAfterExchangeCents}
        />
        {amounts.refundPayoutCents > 0 ? (
          <MoneyRow label="Refund payout" cents={amounts.refundPayoutCents} />
        ) : null}
        <MoneyRow
          label="Replacement sale total"
          cents={amounts.replacementTotalCents}
          strong
        />
        <MoneyRow
          label="Replacement paid now"
          cents={amounts.replacementPaidCents}
        />
        <MoneyRow
          label="Replacement sale due"
          cents={amounts.replacementDueCents}
          strong={amounts.replacementDueCents > 0}
        />
        {sale.customerId ? (
          <MoneyRow
            label="Projected customer balance due"
            cents={Math.max(0, amounts.projectedCustomerDueCents)}
          />
        ) : null}
      </div>

      <div className="space-y-3 rounded-lg border border-border p-3">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={payment.isFullPayment}
            onChange={(event) =>
              payment.onFullPaymentChange(event.target.checked)
            }
            className="size-4 accent-primary"
          />
          Replacement sale is paid in full
        </label>
        {payment.isFullPayment ? (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              Select the tender received for the replacement sale.
            </p>
            <PaymentMethodSelect
              value={payment.replacementPaymentMethod}
              onChange={payment.onReplacementPaymentMethodChange}
            />
          </div>
        ) : (
          <div className="space-y-2">
            <label className="space-y-1 text-sm">
              Amount paid now
              <Input
                type="number"
                min={0}
                max={amounts.replacementTotalCents / 100}
                step="0.01"
                value={payment.partialPaymentAmount}
                onChange={(event) =>
                  payment.onPartialPaymentAmountChange(event.target.value)
                }
                placeholder="0.00"
              />
            </label>
            {payment.partialPaymentCents > 0 ? (
              <PaymentMethodSelect
                value={payment.replacementPaymentMethod}
                onChange={payment.onReplacementPaymentMethodChange}
              />
            ) : null}
            {amounts.replacementDueCents > 0 ? (
              <label className="space-y-1 text-sm">
                Due date (optional)
                <Input
                  type="date"
                  value={payment.dueDate}
                  onChange={(event) =>
                    payment.onDueDateChange(event.target.value)
                  }
                />
              </label>
            ) : null}
          </div>
        )}
        {payment.replacementPaymentMethod &&
        payment.replacementPaymentMethod !== "CASH" &&
        payment.replacementTenderRequired ? (
          <Input
            value={payment.replacementPaymentReference}
            onChange={(event) =>
              payment.onReplacementPaymentReferenceChange(event.target.value)
            }
            placeholder="Payment reference (optional)"
          />
        ) : null}
        {!payment.isPaymentAmountValid ? (
          <p role="alert" className="text-xs text-destructive">
            Payment cannot exceed the replacement sale total.
          </p>
        ) : null}
        {payment.needsCustomerForDue ? (
          <p role="alert" className="text-xs text-destructive">
            A customer must be attached to the original sale to leave a
            replacement balance due.
          </p>
        ) : null}
        {payment.hasInsufficientReplacementStock ? (
          <p role="alert" className="text-xs text-destructive">
            A selected replacement no longer has enough stock. Adjust the
            quantity or choose another variant.
          </p>
        ) : null}
      </div>

      {payment.needsCustomerForOriginalOffset ? (
        <Notice destructive>
          The original sale has an outstanding due, but no customer is attached
          to apply return credit against it.
        </Notice>
      ) : null}

      {amounts.refundPayoutCents > 0 ? (
        <div className="space-y-2 rounded-lg border border-border p-3">
          <p className="text-sm font-medium">Return-credit payout method</p>
          <PaymentMethodSelect
            value={payment.refundMethod}
            onChange={payment.onRefundMethodChange}
          />
          {payment.refundMethod && payment.refundMethod !== "CASH" ? (
            <Input
              value={payment.refundReference}
              onChange={(event) =>
                payment.onRefundReferenceChange(event.target.value)
              }
              placeholder="Payout reference (optional)"
            />
          ) : null}
        </div>
      ) : null}
      {!payment.canSubmitSettlement && selectedItems.length > 0 ? (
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
        disabled={!canProcess}
        onClick={onSubmit}
      >
        {isSubmitting ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <ArrowLeftRight className="size-4" />
        )}
        Process exchange
      </Button>
    </Card>
  )
}

function PaymentMethodSelect({
  value,
  onChange,
}: {
  value: TenderMethod | ""
  onChange: (value: TenderMethod | "") => void
}) {
  return (
    <Select
      value={value}
      onValueChange={(selectedValue) =>
        onChange(isTenderMethod(selectedValue) ? selectedValue : "")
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
  )
}

function isTenderMethod(value: string | null): value is TenderMethod {
  return TENDER_METHODS.some((method) => method.value === value)
}

