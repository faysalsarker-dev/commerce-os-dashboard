import { Loader2, PackageCheck } from "lucide-react"
import { Badge, Button, Card, Input } from "@/components/ui"
import { formatCurrency } from "@/lib/formatCurrency"
import type { SaleByInvoice } from "@/types/data-types/sales/sales.types"
import { Notice, StepLabel } from "./ExchangeCounterComponents"
import type { ReplacementOption } from "./exchange-counter.types"

export interface ExchangeableItemView {
  item: SaleByInvoice["items"][number]
  remaining: number
  quantity: number
  netRefundableCents: number
  selectedReturnValueCents: number
  replacement?: ReplacementOption
  isActive: boolean
}

interface ExchangePurchasedItemsProps {
  items: ExchangeableItemView[]
  isLoadingHistory: boolean
  historyError: string | null
  canExchangeSale: boolean
  onQuantityChange: (saleItemId: string, value: string) => void
  onFocusItem: (saleItemId: string) => void
}

export function ExchangePurchasedItems({
  items,
  isLoadingHistory,
  historyError,
  canExchangeSale,
  onQuantityChange,
  onFocusItem,
}: ExchangePurchasedItemsProps) {
  return (
    <Card className="space-y-4 p-4">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <StepLabel index={2} title="Select purchased items" />
        <span className="numeric text-xs text-muted-foreground">
          {items.length} item(s)
        </span>
      </div>

      {!canExchangeSale ? (
        <Notice>
          Exchanges are available for completed, confirmed, or partially
          returned sales only.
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

      {!isLoadingHistory && !historyError && items.length ? (
        <div className="space-y-3">
          {items.map((entry) => (
            <article
              key={entry.item.id}
              className={`rounded-xl border p-4 transition-colors ${
                entry.quantity > 0
                  ? entry.isActive
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-primary/30 bg-muted/20"
                  : "border-border/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {entry.item.variant?.productColor?.images?.[0] ? (
                    <img
                      src={entry.item.variant.productColor.images[0]}
                      alt={entry.item.productName}
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="grid size-full place-items-center text-muted-foreground">
                      <PackageCheck className="size-7" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-semibold">
                      {entry.item.productName}
                    </p>
                    {entry.quantity > 0 ? (
                      <Badge variant="secondary">Selected</Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    SKU {entry.item.sku}
                    {entry.item.variant?.productColor?.colorName
                      ? ` · ${entry.item.variant.productColor.colorName}`
                      : ""}
                    {entry.item.variant?.size?.size
                      ? ` · Size ${entry.item.variant.size.size}`
                      : ""}
                  </p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {entry.remaining} of {entry.item.quantity} eligible
                    </span>
                    <span>
                      Return value{" "}
                      {formatCurrency(entry.netRefundableCents / 100)}
                    </span>
                    {entry.quantity > 0 ? (
                      <span className="font-medium text-foreground">
                        Credit for {entry.quantity}:{" "}
                        {formatCurrency(entry.selectedReturnValueCents / 100)}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  {entry.quantity > 0 ? (
                    <label className="space-y-1 text-xs text-muted-foreground">
                      Qty
                      <Input
                        type="number"
                        min={1}
                        max={entry.remaining}
                        step={1}
                        value={entry.quantity}
                        onChange={(event) =>
                          onQuantityChange(entry.item.id, event.target.value)
                        }
                        disabled={!canExchangeSale || isLoadingHistory}
                        className="w-20"
                        aria-label={`Exchange quantity for ${entry.item.productName}`}
                      />
                    </label>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={
                        !canExchangeSale ||
                        isLoadingHistory ||
                        entry.remaining < 1
                      }
                      onClick={() => onQuantityChange(entry.item.id, "1")}
                    >
                      Select
                    </Button>
                  )}
                  {entry.quantity > 0 ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant={entry.isActive ? "secondary" : "ghost"}
                        onClick={() => onFocusItem(entry.item.id)}
                        aria-pressed={entry.isActive}
                      >
                        {entry.isActive
                          ? "Finding replacement"
                          : "Choose replacement"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-muted-foreground"
                        onClick={() => onQuantityChange(entry.item.id, "0")}
                      >
                        Remove
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
              {entry.quantity > 0 ? (
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/70 pt-3 text-sm">
                  <span className="min-w-0 truncate text-muted-foreground">
                    Replacement:{" "}
                    <span className="font-medium text-foreground">
                      {entry.replacement
                        ? `${entry.replacement.productName} · ${entry.replacement.colorName} / ${entry.replacement.sizeName}`
                        : "Scan a replacement"}
                    </span>
                  </span>
                  {entry.replacement ? (
                    <span className="shrink-0 font-medium">
                      {formatCurrency(entry.replacement.price)}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}

      {!isLoadingHistory && !historyError && !items.length ? (
        <Notice>
          Every item on this sale has already been refunded or exchanged.
        </Notice>
      ) : null}
    </Card>
  )
}
