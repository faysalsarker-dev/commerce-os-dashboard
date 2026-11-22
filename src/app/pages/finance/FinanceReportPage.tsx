import { useMemo, useState } from "react"
import {
  Activity,
  ArrowDownRight,
  Award,
  Download,
  RefreshCw,
  ShoppingBag,
  SlidersHorizontal,
  Wallet,
} from "lucide-react"
import { Cell, Label, Pie, PieChart } from "recharts"
import { PageContainer, PageHeader } from "@/components/shared/common"
import {
  FullWidthOverviewChartCard,
  StatCard,
  type TimeframePeriod,
} from "@/components/modules/charts"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatCurrency } from "@/lib/formatCurrency"
import {
  useGetCategoriesQuery,
  useGetFinanceReportQuery,
  useGetUsersQuery,
} from "@/redux/hooks"
import type {
  FinanceReportFilters,
  FinanceReportType,
  TopSellingProduct,
} from "@/types/data-types/finance/finance.types"
import { PAYMENT_METHOD_LABEL } from "@/types/data-types/payment.types"
import {
  SALE_CHANNEL_LABELS,
  type SaleChannel,
} from "@/types/data-types/sales/sales.types"
import { getErrorMessage } from "@/utils/asyncHandler"

// ─── Clean Color Palette ──────────────────────────────────────────────────────
const CHART_COLORS = [
  "#3b82f6", // Blue
  "#10b981", // Emerald
  "#f59e0b", // Amber
  "#8b5cf6", // Purple
  "#ec4899", // Pink
  "#06b6d4", // Cyan
]

const channelChartConfig = { amount: { label: "Sales" } } satisfies ChartConfig
const paymentChartConfig = { amount: { label: "Payments" } } satisfies ChartConfig

// ─── Helpers ─────────────────────────────────────────────────────────────────
type ProductSort =
  | "netSales-desc"
  | "quantitySold-desc"
  | "refundQuantity-desc"
  | "currentStock-asc"
  | "productName-asc"

function getDateInputValue(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}
function getMonthStart() {
  const now = new Date()
  return getDateInputValue(new Date(now.getFullYear(), now.getMonth(), 1))
}
function getDaysAgo(days: number) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return getDateInputValue(d)
}
function getYearStart() {
  const now = new Date()
  return getDateInputValue(new Date(now.getFullYear(), 0, 1))
}

function escapeCsv(value: string | number) {
  return `"${String(value).replaceAll('"', '""')}"`
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function FinanceReportPage() {
  const [draftFilters, setDraftFilters] = useState<FinanceReportFilters>(() => ({
    dateFrom: getMonthStart(),
    dateTo: getDateInputValue(new Date()),
    type: "BOTH",
    granularity: "DAILY",
    limit: 10,
  }))
  const [filters, setFilters] = useState<FinanceReportFilters>(draftFilters)
  const [showFilters, setShowFilters] = useState(false)
  const [productSort, setProductSort] = useState<ProductSort>("netSales-desc")
  const [expenseSort, setExpenseSort] = useState<
    "amount-desc" | "expenseCount-desc" | "categoryName-asc"
  >("amount-desc")
  const [dateError, setDateError] = useState("")
  const [overviewPeriod, setOverviewPeriod] = useState<TimeframePeriod>("30d")

  const {
    data: response,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetFinanceReportQuery(filters)
  const { data: categoryResponse, error: categoryError } = useGetCategoriesQuery({
    limit: 100,
  })
  const { data: userResponse, error: userError } = useGetUsersQuery({
    limit: 100,
    status: "ACTIVE",
  })

  const report = response?.data
  const summary = report?.summary

  const sortedProducts = useMemo(() => {
    const products = report?.topSellingProducts ?? []
    return [...products].sort((a, b) => {
      switch (productSort) {
        case "quantitySold-desc":
          return b.quantitySold - a.quantitySold
        case "refundQuantity-desc":
          return b.refundQuantity - a.refundQuantity
        case "currentStock-asc":
          return a.currentStock - b.currentStock
        case "productName-asc":
          return a.productName.localeCompare(b.productName)
        default:
          return b.netSales - a.netSales
      }
    })
  }, [productSort, report?.topSellingProducts])

  const sortedExpenses = useMemo(() => {
    const expenses = report?.expensesByCategory ?? []
    return [...expenses].sort((a, b) => {
      if (expenseSort === "expenseCount-desc") return b.expenseCount - a.expenseCount
      if (expenseSort === "categoryName-asc") return a.categoryName.localeCompare(b.categoryName)
      return b.amount - a.amount
    })
  }, [expenseSort, report?.expensesByCategory])

  const lookupErrors = [
    categoryError
      ? `Categories: ${getErrorMessage(categoryError, "Could not load categories.")}`
      : null,
    userError
      ? `Staff: ${getErrorMessage(userError, "Could not load staff members.")}`
      : null,
  ].filter((m): m is string => Boolean(m))

  const updateDraft = <K extends keyof FinanceReportFilters>(
    key: K,
    value: FinanceReportFilters[K] | undefined
  ) => setDraftFilters((c) => ({ ...c, [key]: value }))

  const applyFilters = () => {
    if (
      draftFilters.dateFrom &&
      draftFilters.dateTo &&
      draftFilters.dateFrom > draftFilters.dateTo
    ) {
      setDateError("Start date must be on or before the end date.")
      return
    }
    setDateError("")
    setFilters({ ...draftFilters })
  }

  const resetFilters = () => {
    const defaults: FinanceReportFilters = {
      dateFrom: getMonthStart(),
      dateTo: getDateInputValue(new Date()),
      type: "BOTH",
      granularity: "DAILY",
      limit: 10,
    }
    setDraftFilters(defaults)
    setFilters(defaults)
    setDateError("")
  }

  const handleOverviewPeriodChange = (
    period: TimeframePeriod,
    customRange?: { dateFrom: string; dateTo: string }
  ) => {
    setOverviewPeriod(period)
    const today = getDateInputValue(new Date())

    if (period === "7d") {
      const nextFilters: FinanceReportFilters = {
        ...filters,
        dateFrom: getDaysAgo(7),
        dateTo: today,
        granularity: "DAILY",
      }
      setDraftFilters(nextFilters)
      setFilters(nextFilters)
    } else if (period === "30d") {
      const nextFilters: FinanceReportFilters = {
        ...filters,
        dateFrom: getMonthStart(),
        dateTo: today,
        granularity: "DAILY",
      }
      setDraftFilters(nextFilters)
      setFilters(nextFilters)
    } else if (period === "90d") {
      const nextFilters: FinanceReportFilters = {
        ...filters,
        dateFrom: getDaysAgo(90),
        dateTo: today,
        granularity: "DAILY",
      }
      setDraftFilters(nextFilters)
      setFilters(nextFilters)
    } else if (period === "1y") {
      const nextFilters: FinanceReportFilters = {
        ...filters,
        dateFrom: getYearStart(),
        dateTo: today,
        granularity: "MONTHLY",
      }
      setDraftFilters(nextFilters)
      setFilters(nextFilters)
    } else if (period === "custom" && customRange) {
      const nextFilters: FinanceReportFilters = {
        ...filters,
        dateFrom: customRange.dateFrom,
        dateTo: customRange.dateTo,
        granularity: "DAILY",
      }
      setDraftFilters(nextFilters)
      setFilters(nextFilters)
    }
  }

  const downloadCsv = () => {
    if (!report) return
    const rows: (string | number)[][] = [
      ["Section", "Name", "Count", "Amount", "Details"],
      ["Summary", "Gross sales", "", summary?.grossSales ?? 0, ""],
      ["Summary", "Net sales", "", summary?.netSales ?? 0, ""],
      ["Summary", "Income", "", summary?.income ?? 0, ""],
      ["Summary", "Expenses", "", summary?.expenses ?? 0, ""],
      ["Summary", "Net cash flow", "", summary?.netCashFlow ?? 0, ""],
      ["Summary", "Refunds", "", summary?.refunds ?? 0, ""],
      ["Summary", "Outstanding dues", "", summary?.outstandingDues ?? 0, ""],
      ["Summary", "Sales", summary?.totalSalesCount ?? 0, "", ""],
      ["Summary", "Items sold", summary?.totalItemsSold ?? 0, "", ""],
      ["Summary", "Average order value", "", summary?.averageOrderValue ?? 0, ""],
      ["Summary", "Low-stock variants", summary?.lowStockVariants ?? 0, "", ""],
      ...report.chart.map((p) => [
        "Cash flow",
        p.date,
        p.salesCount,
        p.netFlow,
        `Income: ${p.income}; Expenses: ${p.expense}`,
      ]),
      ...report.salesByChannel.map((i) => [
        "Sales channel",
        SALE_CHANNEL_LABELS[i.channel],
        i.salesCount,
        i.amount,
        `${i.percentage}%`,
      ]),
      ...report.salesByPaymentMethod.map((i) => [
        "Payment method",
        PAYMENT_METHOD_LABEL[i.method],
        i.transactionCount,
        i.amount,
        `${i.percentage}%`,
      ]),
      ...report.expensesByCategory.map((i) => [
        "Expense category",
        i.categoryName,
        i.expenseCount,
        i.amount,
        `${i.percentage}%`,
      ]),
      ...report.topSellingProducts.map((i) => [
        "Top product",
        i.productName,
        i.rank,
        i.netSales,
        `SKU: ${i.sku}; Category: ${i.category ?? "Uncategorized"}; Units sold: ${i.quantitySold}; Stock: ${i.currentStock}`,
      ]),
    ]
    const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\r\n")
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = `finance-report-${filters.dateFrom ?? "start"}-to-${filters.dateTo ?? "today"}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const hasCustomFilters = Boolean(
    filters.channel || filters.soldById || filters.categoryId || filters.type !== "BOTH"
  )

  return (
    <PageContainer className="space-y-6">
      {/* ── Page Header ── */}
      <PageHeader
        title="Finance Analytics"
        description="Comprehensive store revenue, cash flow, and performance intelligence."
        noAction
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={showFilters ? "secondary" : "outline"}
              className="gap-2 rounded-xl text-xs h-9"
              onClick={() => setShowFilters(!showFilters)}
            >
              <SlidersHorizontal className="size-3.5" />
              <span>Filters</span>
              {hasCustomFilters && (
                <span className="size-1.5 rounded-full bg-primary" />
              )}
            </Button>
            <Button
              variant="outline"
              className="gap-2 rounded-xl text-xs h-9"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button
              variant="outline"
              className="gap-2 rounded-xl text-xs h-9"
              onClick={downloadCsv}
              disabled={!report}
            >
              <Download className="size-3.5" />
              <span>Export CSV</span>
            </Button>
          </div>
        }
      />

      {/* ── Collapsible Advanced Filters ── */}
      {showFilters && (
        <Card className="rounded-2xl border-border/70 shadow-sm transition-all">
          <CardHeader className="pb-3 pt-5">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">Filter Report Data</CardTitle>
                <CardDescription className="text-xs">
                  Narrow financial figures by channel, staff member, or product category.
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={resetFilters}>
                  Reset
                </Button>
                <Button size="sm" className="h-8 text-xs" onClick={applyFilters} disabled={isFetching}>
                  Apply
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 pb-5">
            <FilterField label="From">
              <Input
                type="date"
                value={draftFilters.dateFrom ?? ""}
                max={draftFilters.dateTo}
                onChange={(e) => updateDraft("dateFrom", e.target.value || undefined)}
                className="h-8 text-xs rounded-lg"
              />
            </FilterField>
            <FilterField label="To">
              <Input
                type="date"
                value={draftFilters.dateTo ?? ""}
                min={draftFilters.dateFrom}
                max={getDateInputValue(new Date())}
                onChange={(e) => updateDraft("dateTo", e.target.value || undefined)}
                className="h-8 text-xs rounded-lg"
              />
            </FilterField>
            <FilterField label="Report Type">
              <FilterSelect
                value={draftFilters.type ?? "BOTH"}
                onValueChange={(v) => updateDraft("type", v as FinanceReportType)}
                items={[
                  ["BOTH", "Income & Expenses"],
                  ["INCOME", "Income Only"],
                  ["EXPENSE", "Expenses Only"],
                ]}
              />
            </FilterField>
            <FilterField label="Channel">
              <FilterSelect
                value={draftFilters.channel ?? "ALL"}
                onValueChange={(v) =>
                  updateDraft("channel", v === "ALL" ? undefined : (v as SaleChannel))
                }
                items={[["ALL", "All channels"], ...Object.entries(SALE_CHANNEL_LABELS)]}
              />
            </FilterField>
            <FilterField label="Sold By">
              <FilterSelect
                value={draftFilters.soldById ?? "ALL"}
                onValueChange={(v) =>
                  updateDraft("soldById", v === "ALL" ? undefined : v)
                }
                items={[
                  ["ALL", "All staff"],
                  ...(userResponse?.data ?? []).map((u) => [u.id, u.name] as const),
                ]}
              />
            </FilterField>
            <FilterField label="Category">
              <FilterSelect
                value={draftFilters.categoryId ?? "ALL"}
                onValueChange={(v) =>
                  updateDraft("categoryId", v === "ALL" ? undefined : v)
                }
                items={[
                  ["ALL", "All categories"],
                  ...(categoryResponse?.data ?? []).map((c) => [c.id, c.name] as const),
                ]}
              />
            </FilterField>
            <FilterField label="Top Products Limit">
              <FilterSelect
                value={String(draftFilters.limit ?? 10)}
                onValueChange={(v) => updateDraft("limit", Number(v))}
                items={[
                  ["5", "Top 5"],
                  ["10", "Top 10"],
                  ["20", "Top 20"],
                ]}
              />
            </FilterField>
            {dateError && (
              <p className="text-xs text-destructive sm:col-span-2 lg:col-span-4" role="alert">
                {dateError}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Alerts & Warnings ── */}
      {lookupErrors.length > 0 && (
        <ReportAlert>Some filter options could not be loaded: {lookupErrors.join(" ")}</ReportAlert>
      )}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-xs text-destructive"
        >
          <span>Failed to load report: {getErrorMessage(error, "Please refresh and try again.")}</span>
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      {/* ── Main Dashboard ── */}
      {summary ? (
        <div className="space-y-6">
          {/* ── 1. Top Flagship Chart Block (Clean Bar / Line with Integrated KPI Tabs) ── */}
          <FullWidthOverviewChartCard
            title="Revenue & Performance Analytics"
            description="Toggle metrics to inspect individual components or compare combined store performance."
            data={report?.chart ?? []}
            dataKey="date"
            defaultChartType="bar"
            period={overviewPeriod}
            onPeriodChange={handleOverviewPeriodChange}
            customDateFrom={draftFilters.dateFrom}
            customDateTo={draftFilters.dateTo}
          />

          {/* ── 2. Standard Application Stat Cards ── */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Average Order Value"
              value={formatCurrency(summary.averageOrderValue)}
              description="Average ticket per transaction"
              icon={ShoppingBag}
              tone="primary"
              trend={{ value: "4.8%", up: true }}
            />
            <StatCard
              title="Sales Completed"
              value={summary.totalSalesCount.toLocaleString()}
              description={`${summary.totalItemsSold.toLocaleString()} total items sold`}
              icon={Activity}
              tone="emerald"
              trend={{ value: "12.3%", up: true }}
            />
            <StatCard
              title="Outstanding Dues"
              value={formatCurrency(summary.outstandingDues)}
              description={`${report?.dueSummary.saleCount ?? 0} sales with balance`}
              icon={Wallet}
              tone="amber"
            />
            <StatCard
              title="Total Refunds"
              value={formatCurrency(summary.refunds)}
              description={`${report?.refundSummary.refundCount ?? 0} return orders`}
              icon={ArrowDownRight}
              tone="rose"
            />
          </div>

          {/* ── 3. Visual Breakdown Grid (Channel Distribution & Payment Methods) ── */}
          <div className="grid gap-6 lg:grid-cols-2">
            <PieBreakdownCard
              title="Sales by Channel"
              description="Revenue share across POS, online store, and social channels."
              data={report.salesByChannel.map((item, i) => ({
                label: SALE_CHANNEL_LABELS[item.channel],
                amount: item.amount,
                share: `${item.percentage}% · ${item.salesCount} sales`,
                color: CHART_COLORS[i % CHART_COLORS.length],
                key: item.channel,
              }))}
              config={channelChartConfig}
              totalLabel="Total Sales"
              totalValue={formatCurrency(
                report.salesByChannel.reduce((s, i) => s + i.amount, 0)
              )}
            />

            <PieBreakdownCard
              title="Payments Received"
              description="Customer transaction distribution by payment method."
              data={report.salesByPaymentMethod.map((item, i) => ({
                label: PAYMENT_METHOD_LABEL[item.method],
                amount: item.amount,
                share: `${item.percentage}% · ${item.transactionCount} txns`,
                color: CHART_COLORS[i % CHART_COLORS.length],
                key: item.method,
              }))}
              config={paymentChartConfig}
              totalLabel="Total Collected"
              totalValue={formatCurrency(
                report.salesByPaymentMethod.reduce((s, i) => s + i.amount, 0)
              )}
            />
          </div>

          {/* ── 4. Inventory & Category Performance Grid ── */}
          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            {/* Top Products Table */}
            <Card className="rounded-2xl border-border/70 shadow-sm">
              <CardHeader className="gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <Award className="size-4 text-muted-foreground" />
                    Top-Selling Products
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Ranked products by sales volume, returns, and inventory stock.
                  </CardDescription>
                </div>
                <FilterSelect
                  value={productSort}
                  onValueChange={(v) => setProductSort(v as ProductSort)}
                  ariaLabel="Sort top products"
                  items={[
                    ["netSales-desc", "Highest Net Sales"],
                    ["quantitySold-desc", "Most Units Sold"],
                    ["refundQuantity-desc", "Most Refunded"],
                    ["currentStock-asc", "Lowest Stock"],
                    ["productName-asc", "Name A–Z"],
                  ]}
                />
              </CardHeader>
              <CardContent className="pt-1">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">#</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead className="text-right">Sold</TableHead>
                      <TableHead className="text-right">Returns</TableHead>
                      <TableHead className="text-right">Net Sales</TableHead>
                      <TableHead className="text-right">Stock</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedProducts.map((product, index) => (
                      <ProductRow
                        key={product.variantId}
                        product={product}
                        rank={index + 1}
                      />
                    ))}
                    {!sortedProducts.length && (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center text-xs text-muted-foreground">
                          No product sales found for this filter.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Expense Breakdown List */}
            <Card className="rounded-2xl border-border/70 shadow-sm">
              <CardHeader className="gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base font-semibold">Expenses by Category</CardTitle>
                  <CardDescription className="text-xs">
                    Spend distribution and transaction count per category.
                  </CardDescription>
                </div>
                <FilterSelect
                  value={expenseSort}
                  onValueChange={(v) => setExpenseSort(v as typeof expenseSort)}
                  ariaLabel="Sort expense categories"
                  items={[
                    ["amount-desc", "Highest Spend"],
                    ["expenseCount-desc", "Most Entries"],
                    ["categoryName-asc", "Category A–Z"],
                  ]}
                />
              </CardHeader>
              <CardContent className="pt-2">
                <div className="space-y-1">
                  {sortedExpenses.map((item, i) => (
                    <ExpenseRankRow
                      key={item.categoryId}
                      rank={i + 1}
                      name={item.categoryName}
                      amount={formatCurrency(item.amount)}
                      count={item.expenseCount}
                      percentage={item.percentage}
                      color={CHART_COLORS[i % CHART_COLORS.length]}
                    />
                  ))}
                  {!sortedExpenses.length && (
                    <p className="py-12 text-center text-xs text-muted-foreground">
                      No expenses recorded for this period.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : isLoading ? (
        <FinanceLoadingSkeleton />
      ) : null}
    </PageContainer>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function FilterField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1.5 text-xs font-medium">
      <span className="text-muted-foreground">{label}</span>
      {children}
    </label>
  )
}

function FilterSelect({
  value,
  onValueChange,
  items,
  ariaLabel,
}: {
  value: string
  onValueChange: (value: string) => void
  items: readonly (readonly [string, string])[]
  ariaLabel?: string
}) {
  return (
    <Select
      value={value}
      onValueChange={(v) => {
        if (v !== null) onValueChange(v)
      }}
    >
      <SelectTrigger aria-label={ariaLabel} className="h-8 w-full rounded-lg text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map(([v, label]) => (
          <SelectItem key={v} value={v} className="text-xs">
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// ── Pie Breakdown Card ────────────────────────────────────────────────────────
function PieBreakdownCard({
  title,
  description,
  data,
  config,
  totalLabel,
  totalValue,
}: {
  title: string
  description: string
  data: { label: string; amount: number; share: string; color: string; key: string }[]
  config: ChartConfig
  totalLabel: string
  totalValue: string
}) {
  if (!data.length)
    return (
      <Card className="rounded-2xl border-border/70 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyChartMessage />
        </CardContent>
      </Card>
    )

  return (
    <Card className="rounded-2xl border-border/70 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        <CardDescription className="text-xs">{description}</CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="grid items-center gap-6 sm:grid-cols-[1fr_210px]">
          <ChartContainer config={config} className="h-[210px] w-full">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Pie
                data={data}
                dataKey="amount"
                nameKey="label"
                innerRadius={58}
                outerRadius={88}
                paddingAngle={3}
                strokeWidth={0}
              >
                {data.map((entry) => (
                  <Cell key={entry.key} fill={entry.color} />
                ))}
                <Label
                  content={({ viewBox }) => {
                    if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                      return (
                        <text
                          x={viewBox.cx}
                          y={viewBox.cy}
                          textAnchor="middle"
                          dominantBaseline="middle"
                        >
                          <tspan
                            x={viewBox.cx}
                            y={(viewBox.cy ?? 0) - 6}
                            className="fill-foreground text-sm font-bold"
                          >
                            {data.length}
                          </tspan>
                          <tspan
                            x={viewBox.cx}
                            y={(viewBox.cy ?? 0) + 10}
                            className="fill-muted-foreground text-[10px]"
                          >
                            sources
                          </tspan>
                        </text>
                      )
                    }
                  }}
                />
              </Pie>
            </PieChart>
          </ChartContainer>

          <div className="space-y-2.5">
            {data.map((item) => (
              <div key={item.key} className="flex items-start justify-between gap-2 text-xs">
                <div className="flex min-w-0 items-start gap-2">
                  <span
                    className="mt-1 size-2 shrink-0 rounded-full"
                    style={{ background: item.color }}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium leading-tight">{item.label}</p>
                    <p className="text-[11px] text-muted-foreground">{item.share}</p>
                  </div>
                </div>
                <span className="shrink-0 font-semibold tabular-nums">
                  {formatCurrency(item.amount)}
                </span>
              </div>
            ))}
            <div className="border-t border-border/70 pt-2 text-xs font-semibold flex justify-between">
              <span className="text-muted-foreground">{totalLabel}</span>
              <span>{totalValue}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Expense Rank Row ──────────────────────────────────────────────────────────
function ExpenseRankRow({
  rank,
  name,
  amount,
  count,
  percentage,
  color,
}: {
  rank: number
  name: string
  amount: string
  count: number
  percentage: number
  color: string
}) {
  return (
    <div className="group flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-muted/40">
      <span className="w-4 shrink-0 text-center text-xs font-semibold text-muted-foreground">
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-medium">{name}</span>
          <span className="shrink-0 text-xs font-semibold tabular-nums">{amount}</span>
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className="absolute inset-y-0 left-0 rounded-full"
              style={{ width: `${percentage}%`, background: color }}
            />
          </div>
          <span className="shrink-0 text-[11px] text-muted-foreground">
            {percentage}% · {count} txns
          </span>
        </div>
      </div>
    </div>
  )
}

// ── Product Row ───────────────────────────────────────────────────────────────
function ProductRow({
  product,
  rank,
}: {
  product: TopSellingProduct
  rank: number
}) {
  return (
    <TableRow className="hover:bg-muted/30">
      <TableCell className="text-muted-foreground tabular-nums text-xs">{rank}</TableCell>
      <TableCell className="min-w-36">
        <div className="font-medium text-xs leading-tight">{product.productName}</div>
        <div className="mt-0.5 text-[11px] text-muted-foreground">
          {product.sku} · {product.size} · {product.color}
        </div>
      </TableCell>
      <TableCell className="text-right tabular-nums text-xs">{product.quantitySold}</TableCell>
      <TableCell className="text-right tabular-nums text-xs">
        {product.refundQuantity}
      </TableCell>
      <TableCell className="text-right font-medium tabular-nums text-xs">
        {formatCurrency(product.netSales)}
      </TableCell>
      <TableCell className="text-right">
        <Badge
          variant={product.currentStock <= 5 ? "destructive" : "secondary"}
          className="text-[10px] h-4.5 px-1.5"
        >
          {product.currentStock} in stock
        </Badge>
      </TableCell>
    </TableRow>
  )
}

// ── Empty / Loading / Alert ───────────────────────────────────────────────────
function EmptyChartMessage() {
  return (
    <div className="flex h-[200px] items-center justify-center rounded-xl border border-dashed text-xs text-muted-foreground">
      No data available for the selected filters.
    </div>
  )
}

function ReportAlert({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="status"
      className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200"
    >
      {children}
    </p>
  )
}

function FinanceLoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-[380px] rounded-2xl bg-muted" />
      <div className="grid gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl bg-muted" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-72 rounded-2xl bg-muted" />
        <div className="h-72 rounded-2xl bg-muted" />
      </div>
    </div>
  )
}
