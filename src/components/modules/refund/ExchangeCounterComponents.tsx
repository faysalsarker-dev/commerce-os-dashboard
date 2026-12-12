import type { ReactNode } from "react"
import { ArrowLeft, PackageCheck } from "lucide-react"
import { PageHeader } from "@/components/shared/common"
import { SaleSearch } from "@/components/modules/refund/SaleSearch"
import { SaleSummaryCard } from "@/components/modules/refund/SaleSummaryCard"
import type { Sale } from "@/components/modules/refund/types"
import {
  Badge,
  Button,
  Card,
} from "@/components/ui"
import { formatCurrency } from "@/lib/formatCurrency"
import type {
  CreateExchangeResponse,
  Refund,
} from "@/types/data-types/refund/refund.types"

export function ExchangeCounterHeader({
  onBack,
  selectedCount,
}: {
  onBack: () => void
  selectedCount: number
}) {
  return (
    <PageHeader
      title="Exchange counter"
      description="Find the original sale, select the items being returned, and scan each replacement product."
      noAction
      className="border border-border/70"
      actions={
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="numeric">
            {selectedCount} selected
          </Badge>
          <Button
            type="button"
            variant="outline"
            className="h-10 gap-2 rounded-xl"
            onClick={onBack}
          >
            <ArrowLeft className="size-4" />
            Back to refunds
          </Button>
        </div>
      }
    />
  )
}

export function ExchangeSaleLookup({
  isSearching,
  sale,
  summarySale,
  searchError,
  onSearch,
  onViewRefund,
}: {
  isSearching: boolean
  sale: { invoiceNo: string } | null
  summarySale: Sale | null
  searchError: string | null
  onSearch: (invoiceNo: string) => void
  onViewRefund: (refund: Refund) => void
}) {
  return (
    <Card className="space-y-4 p-4">
      <StepLabel index={1} title="Find the sale" />
      <SaleSearch
        onSearch={onSearch}
        isSearching={isSearching}
        disabled={Boolean(sale)}
        value={sale?.invoiceNo}
      />
      {sale ? (
        <p className="text-xs text-muted-foreground">
          Invoice loaded. Start a new exchange after completing this one to
          look up another sale.
        </p>
      ) : null}
      {searchError ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {searchError}
        </p>
      ) : null}
      {summarySale ? (
        <SaleSummaryCard sale={summarySale} onViewRefund={onViewRefund} />
      ) : null}
    </Card>
  )
}

export function ExchangeCompletedSummary({
  exchange,
}: {
  exchange: CreateExchangeResponse
}) {
  return (
    <Card className="space-y-3 border-primary/20 p-4">
      <StepLabel index={4} title="Exchange completed" />
      <p className="text-sm text-muted-foreground">
        Original invoice {exchange.sale.invoiceNo} was updated. Replacement
        invoice{" "}
        <span className="font-semibold text-foreground">
          {exchange.replacementSale.invoiceNo}
        </span>{" "}
        was created.
      </p>
      <div className="space-y-2 border-t border-border pt-3 text-sm">
        <MoneyRow
          label="Return credit"
          cents={Math.round(Number(exchange.exchange.returnAmount ?? 0) * 100)}
        />
        <MoneyRow
          label="Applied to original invoice due"
          cents={
            -Math.round(Number(exchange.exchange.dueOffsetAmount ?? 0) * 100)
          }
        />
        <MoneyRow
          label="Refund payout"
          cents={Math.round(Number(exchange.exchange.payoutAmount ?? 0) * 100)}
        />
        <MoneyRow
          label="Original invoice due after exchange"
          cents={Math.round(Number(exchange.sale.dueAmount) * 100)}
        />
        <MoneyRow
          label="Replacement sale total"
          cents={Math.round(Number(exchange.replacementSale.total) * 100)}
          strong
        />
        <MoneyRow
          label="Replacement sale paid"
          cents={Math.round(Number(exchange.replacementSale.paidAmount) * 100)}
        />
        <MoneyRow
          label="Replacement sale due"
          cents={Math.round(Number(exchange.replacementSale.dueAmount) * 100)}
          strong
        />
      </div>
    </Card>
  )
}

export function ExchangeEmptyState() {
  return (
    <Card className="overflow-hidden p-0">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <StepLabel index={2} title="Select purchased items" />
        <span className="numeric text-xs text-muted-foreground">0 items</span>
      </div>
      <div className="flex min-h-64 flex-col items-center justify-center p-6 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
          <PackageCheck className="size-6" />
        </span>
        <div className="mt-3 space-y-1">
          <p className="font-semibold">No items yet</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Search for an invoice above to review purchased items and choose
            what to exchange.
          </p>
        </div>
      </div>
    </Card>
  )
}

export function ExchangeCounterAsideHint({
  saleLoaded,
  canExchangeSale,
  hasEligibleItems,
}: {
  saleLoaded: boolean
  canExchangeSale: boolean
  hasEligibleItems: boolean
}) {
  const message = !saleLoaded
    ? "Search for a sale to start an exchange."
    : !canExchangeSale
      ? "This sale status does not allow exchanges."
      : !hasEligibleItems
        ? "No eligible purchased items remain on this sale."
        : "Select an item to scan its replacement and review the exchange total."

  return (
    <div className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
      {message}
    </div>
  )
}

export function StepLabel({
  index,
  title,
}: {
  index: number
  title: string
}) {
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

export function Notice({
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

export function MoneyRow({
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
