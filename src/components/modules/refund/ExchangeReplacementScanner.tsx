import { Loader2, PackageCheck, ScanLine, Search } from "lucide-react"
import { Badge, Button, Card, Input } from "@/components/ui"
import { formatCurrency } from "@/lib/formatCurrency"
import type { ReplacementOption } from "./exchange-counter.types"
import { Notice, StepLabel } from "./ExchangeCounterComponents"

interface ExchangeReplacementScannerProps {
  itemName?: string
  replacement?: ReplacementOption
  code: string
  canScan: boolean
  isScanning: boolean
  onCodeChange: (value: string) => void
  onScan: () => void
}

export function ExchangeReplacementScanner({
  itemName,
  replacement,
  code,
  canScan,
  isScanning,
  onCodeChange,
  onScan,
}: ExchangeReplacementScannerProps) {
  return (
    <Card className="space-y-4 p-4">
      <div className="flex items-start justify-between gap-3">
        <StepLabel index={3} title="Scan replacement" />
        <Badge variant={replacement ? "secondary" : "outline"}>
          {replacement ? "Product added" : "Awaiting scan"}
        </Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        {itemName
          ? `Scan a replacement for ${itemName}.`
          : "Select a purchased item before scanning its replacement."}
      </p>
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault()
          onScan()
        }}
      >
        <label
          htmlFor="replacement-product-code"
          className="text-sm font-medium"
        >
          Product barcode or code
        </label>
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <ScanLine className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="replacement-product-code"
              value={code}
              onChange={(event) => onCodeChange(event.target.value)}
              placeholder="Scan or enter product code"
              autoComplete="off"
              className="h-11 pl-9"
              disabled={!canScan || isScanning}
            />
          </div>
          <Button
            type="submit"
            variant="outline"
            disabled={!canScan || !code.trim() || isScanning}
          >
            {isScanning ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Search className="size-4" />
            )}
            Find
          </Button>
        </div>
      </form>

      {replacement ? (
        <article className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3">
          <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
            {replacement.imageUrl ? (
              <img
                src={replacement.imageUrl}
                alt={replacement.productName}
                className="size-full object-cover"
              />
            ) : (
              <div className="grid size-full place-items-center text-muted-foreground">
                <PackageCheck className="size-7" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate text-sm font-semibold">
              {replacement.productName}
            </p>
            <p className="text-xs text-muted-foreground">
              {replacement.colorName} · Size {replacement.sizeName}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              SKU {replacement.sku} · {replacement.stockQty} in stock
            </p>
            <p className="font-semibold">{formatCurrency(replacement.price)}</p>
          </div>
          <span
            aria-label={replacement.colorName}
            className="size-4 shrink-0 rounded-full border border-border"
            style={{ backgroundColor: replacement.colorHex ?? undefined }}
          />
        </article>
      ) : itemName ? (
        <div className="rounded-xl border border-dashed border-border p-5 text-center">
          <ScanLine className="mx-auto size-7 text-muted-foreground" />
          <p className="mt-2 text-sm font-medium">No replacement scanned yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Scan a barcode or enter a product code to add it.
          </p>
        </div>
      ) : (
        <Notice>Select a purchased item to enable replacement scanning.</Notice>
      )}
    </Card>
  )
}
