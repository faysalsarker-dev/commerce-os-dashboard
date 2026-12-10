import { Minus, Package, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { remainingQty, type SaleItem } from "./types";
import { formatCurrency } from "@/lib/formatCurrency";
import { Badge } from "@/components/ui/badge";

interface RefundItemRowProps {
  item: SaleItem;
  selectedQty: number;
  onChange: (saleItemId: string, qty: number) => void;
}

export function RefundItemRow({ item, selectedQty, onChange }: RefundItemRowProps) {
  const remaining = remainingQty(item);
  const disabled = remaining === 0;
  const imageUrl = item.variant?.productColor?.images?.[0];
  const color = item.variant?.productColor;
  const size = item.variant?.size?.size;
  const netRefundableAmount = item.netRefundableAmount ?? item.subtotal;
  const saleDiscountShare = item.saleDiscountShare ?? 0;
  const netRefundableCents = Math.max(
    0,
    Math.round(netRefundableAmount * 100),
  );
  const amount =
    item.quantity > 0
      ? Math.round((netRefundableCents * selectedQty) / item.quantity) / 100
      : 0;

  const set = (qty: number) => onChange(item.id, Math.min(remaining, Math.max(0, qty)));

  return (
    <div
      className={cn(
        "grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded-lg border border-border p-3 transition-colors sm:grid-cols-[4rem_minmax(0,1fr)_auto]",
        disabled && "opacity-55",
        selectedQty > 0 && "border-primary/50 bg-primary/5",
      )}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={item.productName}
          className="size-16 shrink-0 rounded-md border border-border/70 bg-muted object-cover"
          loading="lazy"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex size-16 shrink-0 items-center justify-center rounded-md border border-border/70 bg-muted text-muted-foreground"
        >
          <Package className="size-6" />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p
          className="truncate text-sm font-medium text-foreground"
          title={item.productName}
        >
          {item.productName}
        </p>
        <p
          className="numeric mt-0.5 truncate text-xs text-muted-foreground"
          title={item.sku}
        >
          SKU: {item.sku} · {formatCurrency(item.unitPrice)} each
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {color ? (
            <Badge variant="outline" className="gap-1.5">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full border border-border"
                style={{ backgroundColor: color.colorHex ?? undefined }}
              />
              {color.colorName}
            </Badge>
          ) : null}
          {size ? <Badge variant="outline">Size {size}</Badge> : null}
        </div>
        <div className="numeric mt-1.5 flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          <span>Qty {item.quantity}</span>
          {item.discount > 0 ? (
            <span>Item discount −{formatCurrency(item.discount)}</span>
          ) : null}
          {saleDiscountShare > 0 ? (
            <span>Sale discount −{formatCurrency(saleDiscountShare)}</span>
          ) : null}
          <span>Net {formatCurrency(netRefundableAmount)}</span>
        </div>
        <p className="numeric mt-0.5 text-xs text-muted-foreground">
          {item.alreadyRefundedQty > 0 ? `Already returned: ${item.alreadyRefundedQty} · ` : ""}
          {disabled ? "Nothing left to refund" : `Refundable: ${remaining}`}
        </p>
      </div>

      <div className="col-start-2 flex min-w-0 items-center justify-between gap-3 sm:col-start-3 sm:justify-end">
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="size-8"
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
            onChange={(e) => set(Number(e.target.value.replace(/\D/g, "")) || 0)}
            className="numeric h-8 w-14 text-center"
            aria-label={`Refund quantity for ${item.productName}`}
          />
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="size-8"
            disabled={disabled || selectedQty >= remaining}
            onClick={() => set(selectedQty + 1)}
            aria-label={`Increase refund quantity for ${item.productName}`}
          >
            <Plus className="size-3.5" />
          </Button>
        </div>

        <div className="min-w-20 text-right">
          <p className="text-[10px] text-muted-foreground">Refund amount</p>
          <p className="numeric text-sm font-semibold text-foreground">
            {formatCurrency(amount)}
          </p>
        </div>
      </div>
    </div>
  );
}
