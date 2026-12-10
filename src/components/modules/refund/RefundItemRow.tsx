import { Minus, Package, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { remainingQty, type SaleItem } from "./types"
import { formatCurrency } from "@/lib/formatCurrency"
import { Badge } from "@/components/ui/badge"

interface RefundItemRowProps {
  item: SaleItem
  selectedQty: number
  onChange: (saleItemId: string, qty: number) => void
}

export function RefundItemRow({
  item,
  selectedQty,
  onChange,
}: RefundItemRowProps) {
  const remaining = remainingQty(item)
  const disabled = remaining === 0
  const imageUrl = item.variant?.productColor?.images?.[0]
  const color = item.variant?.productColor
  const size = item.variant?.size?.size
  const netRefundableAmount = item.netRefundableAmount ?? item.subtotal
  const saleDiscountShare = item.saleDiscountShare ?? 0
  const netRefundableCents = Math.max(0, Math.round(netRefundableAmount * 100))
  const amount =
    item.quantity > 0
      ? Math.round((netRefundableCents * selectedQty) / item.quantity) / 100
      : 0

  const set = (qty: number) =>
    onChange(item.id, Math.min(remaining, Math.max(0, qty)))

  return (
    <div
      className={cn(
        "grid min-w-0 grid-cols-[3.5rem_minmax(0,1fr)] gap-x-3 gap-y-3 rounded-xl border border-border bg-card p-3 transition-colors sm:grid-cols-[5rem_minmax(0,1fr)_auto_auto] sm:items-center sm:gap-x-4 sm:p-4",
        disabled && "opacity-60",
        selectedQty > 0 && "border-primary/50 bg-primary/3 shadow-sm"
      )}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={item.productName}
          className="size-14 shrink-0 rounded-lg border border-border/70 bg-muted object-cover sm:size-20"
          loading="lazy"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted text-muted-foreground sm:size-20"
        >
          <Package className="size-5 sm:size-6" />
        </div>
      )}

      <div className="min-w-0 self-center">
        <p
          className="truncate text-sm leading-tight font-semibold text-foreground sm:text-base"
          title={item.productName}
        >
          {item.productName}
        </p>
        <p
          className="numeric mt-1 truncate text-xs text-muted-foreground"
          title={item.sku}
        >
          SKU: {item.sku}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {color ? (
            <Badge variant="outline" className="h-6 gap-1.5 px-2 text-xs">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full border border-border"
                style={{ backgroundColor: color.colorHex ?? undefined }}
              />
              {color.colorName}
            </Badge>
          ) : null}
          {size ? (
            <Badge variant="outline" className="h-6 px-2 text-xs">
              Size {size}
            </Badge>
          ) : null}
        </div>
        <div className="numeric mt-2 flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span>{formatCurrency(item.unitPrice)} each</span>
          <span aria-hidden="true">·</span>
          <span>Sold {item.quantity}</span>
          {item.discount > 0 ? (
            <span>Item discount −{formatCurrency(item.discount)}</span>
          ) : null}
          {saleDiscountShare > 0 ? (
            <span>Sale discount −{formatCurrency(saleDiscountShare)}</span>
          ) : null}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span className="numeric font-medium text-foreground">
            Net refundable {formatCurrency(netRefundableAmount)}
          </span>
          <span className="text-muted-foreground" aria-hidden="true">
            ·
          </span>
          <span
            className={cn(
              "text-muted-foreground",
              disabled && "font-medium text-destructive"
            )}
          >
            {item.alreadyRefundedQty > 0
              ? `Returned ${item.alreadyRefundedQty} · `
              : ""}
            {disabled ? "Fully returned" : `${remaining} refundable`}
          </span>
        </div>
      </div>

      <div className="col-span-2 grid grid-cols-[auto_auto] items-center justify-between gap-3 border-t border-border/70 pt-3 sm:col-span-2 sm:justify-end sm:gap-5 sm:border-t-0 sm:pt-0">
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <span className="text-[11px] font-medium text-muted-foreground">
            Return quantity
          </span>
          <div className="flex shrink-0 items-center gap-1 rounded-lg bg-muted/50 p-1">
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="size-8 border-transparent bg-background shadow-none hover:border-border"
              disabled={disabled || selectedQty === 0}
              onClick={() => set(selectedQty - 1)}
              aria-label={`Decrease refund quantity for ${item.productName}`}
            >
              <Minus className="size-3.5" />
            </Button>
            <Input
              value={selectedQty}
              disabled={disabled}
              inputMode="numeric"
              onChange={(e) =>
                set(Number(e.target.value.replace(/\D/g, "")) || 0)
              }
              className="numeric h-8 w-12 border-transparent bg-transparent text-center font-semibold shadow-none focus-visible:border-input focus-visible:bg-background"
              aria-label={`Refund quantity for ${item.productName}`}
            />
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="size-8 border-transparent bg-background shadow-none hover:border-border"
              disabled={disabled || selectedQty >= remaining}
              onClick={() => set(selectedQty + 1)}
              aria-label={`Increase refund quantity for ${item.productName}`}
            >
              <Plus className="size-3.5" />
            </Button>
          </div>
        </div>

        <div className="min-w-24 rounded-lg bg-muted/50 px-3 py-2 text-right sm:min-w-28">
          <p className="text-[11px] font-medium text-muted-foreground">
            Refund amount
          </p>
          <p className="numeric mt-0.5 text-base font-semibold text-foreground tabular-nums">
            {formatCurrency(amount)}
          </p>
        </div>
      </div>
    </div>
  )
}
