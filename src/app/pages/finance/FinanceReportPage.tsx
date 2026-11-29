import { useEffect, useMemo, useState } from "react"
import {
  Activity,
  ArrowDownRight,
  Award,
  BarChart2,
  Box,
  Download,
  Percent,
  RefreshCw,
  ShoppingBag,
  SlidersHorizontal,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  Repeat2,
  AlertTriangle,
  Receipt,
  DollarSign,
  Package,
} from "lucide-react"
import { PageContainer, PageHeader } from "@/components/shared/common"
import {
  BarChartCard,
  MainChart,
  PieChartCard,
  RankListCard,
  StackedBarChartCard,
  StatCard,
  type PieChartSortOption,
  type TimeframePeriod,
} from "@/components/modules/charts"
import { getMockChannelBreakdownReport, getMockDispositionReport } from "@/redux/features/finance/mockFinanceData"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { formatCurrency } from "@/lib/formatCurrency"
import {
  useGetCategoriesQuery,
  useGetFinanceCategoryRankingQuery,
  useGetFinanceCollectionSummaryQuery,
  useGetFinanceCustomerRankingQuery,
  useGetFinanceExpenseMonitoringQuery,
  useGetFinanceInventoryHealthQuery,
  useGetFinanceOrderOperationsQuery,
  useGetFinanceProfitabilityQuery,
  useGetFinanceReportQuery,
  useGetFinanceSalesByChannelQuery,
  useGetFinanceSalesDispositionQuery,
  useGetFinanceStaffRankingQuery,
  useGetUsersQuery,
} from "@/redux/hooks"
import type {
  FinanceDateRangeFilters,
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

// ─── Color Palette ───────────────────────────────────────────────────────────
const CHART_COLORS = [
  "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4",
  "#f97316", "#14b8a6", "#a855f7", "#ef4444",
]

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "#94a3b8",
  PENDING: "#f59e0b",
  CONFIRMED: "#3b82f6",
  PROCESSING: "#6366f1",
  PACKED: "#8b5cf6",
  SHIPPED: "#06b6d4",
  COMPLETED: "#10b981",
  CANCELLED: "#ef4444",
  RETURNED: "#f97316",
  PENDING_DISPATCH: "#f59e0b",
  DISPATCH_FAILED: "#ef4444",
  CREATED: "#3b82f6",
  PICKED_UP: "#6366f1",
  IN_TRANSIT: "#06b6d4",
  DELIVERED: "#10b981",
  PARTIAL_DELIVERED: "#84cc16",
}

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
function fmtK(val: number) {
  if (val >= 1_000_000) return `৳${(val / 1_000_000).toFixed(1)}M`
  if (val >= 1_000) return `৳${(val / 1_000).toFixed(0)}K`
  return `৳${val}`
}
function buildDateRange(filters?: { dateFrom?: string; dateTo?: string }): FinanceDateRangeFilters {
  return { dateFrom: filters?.dateFrom, dateTo: filters?.dateTo }
}
function pct(a: number, b: number) {
  return b > 0 ? Math.round((a / b) * 100) : 0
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
  const [dateError, setDateError] = useState("")
  const [overviewPeriod, setOverviewPeriod] = useState<TimeframePeriod>("30d")
  const [activeTab, setActiveTab] = useState("overview")
  const [showAllKpis, setShowAllKpis] = useState(false)

  const [dispositionRange, setDispositionRange] = useState<{ dateFrom: string; dateTo: string }>({
    dateFrom: `${getMonthStart()}T00:00:00.000Z`,
    dateTo: `${getDateInputValue(new Date())}T00:00:00.000Z`,
  })
  const [channelRange, setChannelRange] = useState<{ dateFrom: string; dateTo: string }>({
    dateFrom: `${getMonthStart()}T00:00:00.000Z`,
    dateTo: `${getDateInputValue(new Date())}T00:00:00.000Z`,
  })

  useEffect(() => {
    if (filters.dateFrom && filters.dateTo) {
      setDispositionRange({
        dateFrom: `${filters.dateFrom}T00:00:00.000Z`,
        dateTo: `${filters.dateTo}T00:00:00.000Z`,
      })
      setChannelRange({
        dateFrom: `${filters.dateFrom}T00:00:00.000Z`,
        dateTo: `${filters.dateTo}T00:00:00.000Z`,
      })
    }
  }, [filters.dateFrom, filters.dateTo])

  const dateRangeFilters = useMemo<FinanceDateRangeFilters>(() => buildDateRange(filters), [filters])

  // ── API Hooks ──────────────────────────────────────────────────────────────
  const { data: response, isLoading, isFetching, error, refetch } = useGetFinanceReportQuery(filters)
  const { data: dispositionResponse } = useGetFinanceSalesDispositionQuery(dispositionRange)
  const { data: channelResponse } = useGetFinanceSalesByChannelQuery(channelRange)
  const { data: collectionResponse } = useGetFinanceCollectionSummaryQuery(dateRangeFilters)
  const { data: profitResponse } = useGetFinanceProfitabilityQuery(dateRangeFilters)
  const { data: categoryRankResponse } = useGetFinanceCategoryRankingQuery({ ...dateRangeFilters, limit: 8 })
  const { data: staffRankResponse } = useGetFinanceStaffRankingQuery({ ...dateRangeFilters, limit: 8 })
  const { data: customerRankResponse } = useGetFinanceCustomerRankingQuery({ ...dateRangeFilters, limit: 10 })
  const { data: inventoryHealthResponse } = useGetFinanceInventoryHealthQuery({ ...dateRangeFilters, limit: 20 })
  const { data: orderOpsResponse } = useGetFinanceOrderOperationsQuery(dateRangeFilters)
  const { data: expenseMonitoringResponse } = useGetFinanceExpenseMonitoringQuery({ ...dateRangeFilters, limit: 8 })
  const { data: categoryResponse, error: categoryError } = useGetCategoriesQuery({ limit: 100 })
  const { data: userResponse, error: userError } = useGetUsersQuery({ limit: 100, status: "ACTIVE" })

  // ── Derived Data ───────────────────────────────────────────────────────────
  const report = response?.data
  const summary = report?.summary

  const dispositionReport = useMemo(
    () => dispositionResponse?.data ?? getMockDispositionReport(dispositionRange),
    [dispositionResponse, dispositionRange]
  )
  const channelReport = useMemo(
    () => channelResponse?.data
      ? { filters: channelResponse.data.filters, totalSalesAmount: channelResponse.data.totalSalesAmount, totalSalesCount: channelResponse.data.totalSalesCount, channels: channelResponse.data.channels }
      : getMockChannelBreakdownReport(channelRange),
    [channelResponse, channelRange]
  )

  const collectionData = collectionResponse?.data
  const profitData = profitResponse?.data
  const categoryRankData = categoryRankResponse?.data
  const staffRankData = staffRankResponse?.data
  const customerRankData = customerRankResponse?.data
  const inventoryData = inventoryHealthResponse?.data
  const orderOpsData = orderOpsResponse?.data
  const expenseMonitoringData = expenseMonitoringResponse?.data

  const sortedProducts = useMemo(() => {
    const products = report?.topSellingProducts ?? []
    return [...products].sort((a, b) => {
      switch (productSort) {
        case "quantitySold-desc": return b.quantitySold - a.quantitySold
        case "refundQuantity-desc": return b.refundQuantity - a.refundQuantity
        case "currentStock-asc": return a.currentStock - b.currentStock
        case "productName-asc": return a.productName.localeCompare(b.productName)
        default: return b.netSales - a.netSales
      }
    })
  }, [productSort, report?.topSellingProducts])

  const lookupErrors = [
    categoryError ? `Categories: ${getErrorMessage(categoryError, "Could not load categories.")}` : null,
    userError ? `Staff: ${getErrorMessage(userError, "Could not load staff members.")}` : null,
  ].filter((m): m is string => Boolean(m))

  // ── Handlers ───────────────────────────────────────────────────────────────
  const updateDraft = <K extends keyof FinanceReportFilters>(
    key: K, value: FinanceReportFilters[K] | undefined
  ) => setDraftFilters((c) => ({ ...c, [key]: value }))

  const applyFilters = () => {
    if (draftFilters.dateFrom && draftFilters.dateTo && draftFilters.dateFrom > draftFilters.dateTo) {
      setDateError("Start date must be on or before the end date.")
      return
    }
    setDateError("")
    setFilters({ ...draftFilters })
  }

  const resetFilters = () => {
    const defaults: FinanceReportFilters = {
      dateFrom: getMonthStart(), dateTo: getDateInputValue(new Date()),
      type: "BOTH", granularity: "DAILY", limit: 10,
    }
    setDraftFilters(defaults)
    setFilters(defaults)
    setDateError("")
  }

  const handleOverviewPeriodChange = (period: TimeframePeriod, customRange?: { dateFrom: string; dateTo: string }) => {
    setOverviewPeriod(period)
    const today = getDateInputValue(new Date())
    const nextFilters: FinanceReportFilters = { ...filters }
    if (period === "7d") { nextFilters.dateFrom = getDaysAgo(7); nextFilters.dateTo = today; nextFilters.granularity = "DAILY" }
    else if (period === "30d") { nextFilters.dateFrom = getMonthStart(); nextFilters.dateTo = today; nextFilters.granularity = "DAILY" }
    else if (period === "90d") { nextFilters.dateFrom = getDaysAgo(90); nextFilters.dateTo = today; nextFilters.granularity = "DAILY" }
    else if (period === "1y") { nextFilters.dateFrom = getYearStart(); nextFilters.dateTo = today; nextFilters.granularity = "MONTHLY" }
    else if (period === "custom" && customRange) { nextFilters.dateFrom = customRange.dateFrom; nextFilters.dateTo = customRange.dateTo; nextFilters.granularity = "DAILY" }
    setDraftFilters(nextFilters)
    setFilters(nextFilters)
  }

  const makePieRangeHandler = (setter: (r: { dateFrom: string; dateTo: string }) => void) =>
    (option: PieChartSortOption, customRange?: { dateFrom: string; dateTo: string }) => {
      const today = getDateInputValue(new Date())
      if (option === "this_month") setter({ dateFrom: `${getMonthStart()}T00:00:00.000Z`, dateTo: `${today}T00:00:00.000Z` })
      else if (option === "last_30") setter({ dateFrom: `${getDaysAgo(30)}T00:00:00.000Z`, dateTo: `${today}T00:00:00.000Z` })
      else if (option === "last_90") setter({ dateFrom: `${getDaysAgo(90)}T00:00:00.000Z`, dateTo: `${today}T00:00:00.000Z` })
      else if (option === "1y") setter({ dateFrom: `${getYearStart()}T00:00:00.000Z`, dateTo: `${today}T00:00:00.000Z` })
      else if (option === "custom" && customRange) setter({ dateFrom: `${customRange.dateFrom}T00:00:00.000Z`, dateTo: `${customRange.dateTo}T00:00:00.000Z` })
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
      ...report.chart.map((p) => ["Cash flow", p.date, p.salesCount, p.netFlow, `Income: ${p.income}; Expenses: ${p.expense}`]),
      ...report.salesByPaymentMethod.map((i) => ["Payment method", PAYMENT_METHOD_LABEL[i.method], i.transactionCount, i.amount, `${i.percentage}%`]),
      ...report.expensesByCategory.map((i) => ["Expense category", i.categoryName, i.expenseCount, i.amount, `${i.percentage}%`]),
      ...report.topSellingProducts.map((i) => ["Top product", i.productName, i.rank, i.netSales, `SKU: ${i.sku}; Units sold: ${i.quantitySold}; Stock: ${i.currentStock}`]),
    ]
    const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\r\n")
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = `finance-report-${filters.dateFrom ?? "start"}-to-${filters.dateTo ?? "today"}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const hasCustomFilters = Boolean(filters.channel || filters.soldById || filters.categoryId || filters.type !== "BOTH")

  // ── Render ─────────────────────────────────────────────────────────────────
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
              {hasCustomFilters && <span className="size-1.5 rounded-full bg-primary" />}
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
        <Card className="rounded-2xl border-border/70 shadow-sm">
          <CardHeader className="pb-3 pt-5">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">Filter Report Data</CardTitle>
                <CardDescription className="text-xs">
                  Narrow financial figures by channel, staff member, or product category.
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={resetFilters}>Reset</Button>
                <Button size="sm" className="h-8 text-xs" onClick={applyFilters} disabled={isFetching}>Apply</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 pb-5">
            <FilterField label="From">
              <Input type="date" value={draftFilters.dateFrom ?? ""} max={draftFilters.dateTo}
                onChange={(e) => updateDraft("dateFrom", e.target.value || undefined)}
                className="h-8 text-xs rounded-lg" />
            </FilterField>
            <FilterField label="To">
              <Input type="date" value={draftFilters.dateTo ?? ""} min={draftFilters.dateFrom}
                max={getDateInputValue(new Date())}
                onChange={(e) => updateDraft("dateTo", e.target.value || undefined)}
                className="h-8 text-xs rounded-lg" />
            </FilterField>
            <FilterField label="Report Type">
              <FilterSelect value={draftFilters.type ?? "BOTH"}
                onValueChange={(v) => updateDraft("type", v as FinanceReportType)}
                items={[["BOTH", "Income & Expenses"], ["INCOME", "Income Only"], ["EXPENSE", "Expenses Only"]]} />
            </FilterField>
            <FilterField label="Channel">
              <FilterSelect value={draftFilters.channel ?? "ALL"}
                onValueChange={(v) => updateDraft("channel", v === "ALL" ? undefined : (v as SaleChannel))}
                items={[["ALL", "All channels"], ...Object.entries(SALE_CHANNEL_LABELS)]} />
            </FilterField>
            <FilterField label="Sold By">
              <FilterSelect value={draftFilters.soldById ?? "ALL"}
                onValueChange={(v) => updateDraft("soldById", v === "ALL" ? undefined : v)}
                items={[["ALL", "All staff"], ...(userResponse?.data ?? []).map((u) => [u.id, u.name] as const)]} />
            </FilterField>
            <FilterField label="Category">
              <FilterSelect value={draftFilters.categoryId ?? "ALL"}
                onValueChange={(v) => updateDraft("categoryId", v === "ALL" ? undefined : v)}
                items={[["ALL", "All categories"], ...(categoryResponse?.data ?? []).map((c) => [c.id, c.name] as const)]} />
            </FilterField>
            <FilterField label="Top Products Limit">
              <FilterSelect value={String(draftFilters.limit ?? 10)}
                onValueChange={(v) => updateDraft("limit", Number(v))}
                items={[["5", "Top 5"], ["10", "Top 10"], ["20", "Top 20"], ["50", "Top 50"]]} />
            </FilterField>
            {dateError && (
              <p className="text-xs text-destructive sm:col-span-2 lg:col-span-4" role="alert">{dateError}</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Alerts ── */}
      {lookupErrors.length > 0 && (
        <ReportAlert>Some filter options could not be loaded: {lookupErrors.join(" ")}</ReportAlert>
      )}
      {Boolean(error) && (
        <div role="alert" className="flex items-center justify-between rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-xs text-destructive">
          <span>Failed to load report: {getErrorMessage(error, "Please refresh and try again.")}</span>
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => refetch()}>Retry</Button>
        </div>
      )}

      {/* ── Main Dashboard ── */}
      {isLoading ? (
        <FinanceLoadingSkeleton />
      ) : (
        <div className="space-y-6">
          {/* ── 6-Tab Navigation ── */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="h-9 rounded-xl flex-wrap">
              <TabsTrigger value="overview" className="text-xs rounded-lg">Overview</TabsTrigger>
              <TabsTrigger value="sales" className="text-xs rounded-lg">Sales</TabsTrigger>
              <TabsTrigger value="profitability" className="text-xs rounded-lg">Profitability</TabsTrigger>
              <TabsTrigger value="rankings" className="text-xs rounded-lg">Rankings</TabsTrigger>
              <TabsTrigger value="operations" className="text-xs rounded-lg">Operations</TabsTrigger>
              <TabsTrigger value="expenses" className="text-xs rounded-lg">Expenses</TabsTrigger>
            </TabsList>

            {/* ══════════════════════════════════════════════════════════
                TAB 1 — OVERVIEW  (GET /finance/)
            ══════════════════════════════════════════════════════════ */}
            <TabsContent value="overview" className="space-y-6 mt-6">
              {summary ? (
                <>
                  {/* ── 4 primary KPI cards ── */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                      title="Net Sales"
                      value={formatCurrency(summary.netSales)}
                      description="After refunds deducted"
                      icon={DollarSign}
                      tone="primary"
                      trend={{ value: "vs last period", up: true, label: "" }}
                      sparkline={report?.chart.slice(-7).map((p) => p.income) ?? []}
                      badge="Revenue"
                    />
                    <StatCard
                      title="Net Cash Flow"
                      value={formatCurrency(summary.netCashFlow)}
                      description={`Income ${formatCurrency(summary.income)} − Expenses ${formatCurrency(summary.expenses)}`}
                      icon={TrendingUp}
                      tone={summary.netCashFlow >= 0 ? "emerald" : "rose"}
                      sparkline={report?.chart.slice(-7).map((p) => p.netFlow) ?? []}
                    />
                    <StatCard
                      title="Avg. Order Value"
                      value={formatCurrency(summary.averageOrderValue)}
                      description={`${summary.totalSalesCount.toLocaleString()} completed sales`}
                      icon={ShoppingBag}
                      tone="amber"
                      sparkline={[1200, 1340, 1290, 1420, 1380, 1470, summary.averageOrderValue]}
                      badge="AOV"
                    />
                    <StatCard
                      title="Outstanding Dues"
                      value={formatCurrency(summary.outstandingDues)}
                      description={`${report?.dueSummary.saleCount ?? 0} sales with balance`}
                      icon={Wallet}
                      tone="rose"
                      badge="Uncollected"
                    />
                  </div>

                  {/* ── Expandable secondary KPIs ── */}
                  {showAllKpis && (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <StatCard
                        title="Gross Sales"
                        value={formatCurrency(summary.grossSales)}
                        description="Before refunds"
                        icon={BarChart2}
                        tone="primary"
                      />
                      <StatCard
                        title="Total Refunds"
                        value={formatCurrency(summary.refunds)}
                        description={`${report?.refundSummary.refundCount ?? 0} return orders`}
                        icon={ArrowDownRight}
                        tone="rose"
                        badge="Returns"
                      />
                      <StatCard
                        title="Items Sold"
                        value={summary.totalItemsSold.toLocaleString()}
                        description="Total units across all orders"
                        icon={Activity}
                        tone="emerald"
                        live
                      />
                      <StatCard
                        title="Low-Stock Variants"
                        value={summary.lowStockVariants.toLocaleString()}
                        description="Variants with ≤ 10 units"
                        icon={AlertTriangle}
                        tone="amber"
                        badge="Alert"
                      />
                    </div>
                  )}
                  <div className="flex justify-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-muted-foreground"
                      onClick={() => setShowAllKpis(!showAllKpis)}
                    >
                      {showAllKpis ? "Show fewer KPIs ↑" : "Show more KPIs ↓"}
                    </Button>
                  </div>

                  {/* ── Hero Revenue Chart (untouched) ── */}
                  <MainChart
                    title="Revenue & Performance Analytics"
                    description="Toggle metrics to inspect individual components or compare combined store performance."
                    data={report?.chart.map((point) => ({ ...point })) ?? []}
                    dataKey="date"
                    defaultChartType="line"
                    period={overviewPeriod}
                    onPeriodChange={handleOverviewPeriodChange}
                    customDateFrom={draftFilters.dateFrom}
                    customDateTo={draftFilters.dateTo}
                  />

                  {/* ── Payment Methods + Expense Categories ── */}
                  <div className="grid gap-6 lg:grid-cols-2">
                    {report?.salesByPaymentMethod && (
                      <BarChartCard
                        title="Sales by Payment Method"
                        description="Revenue distribution across all accepted payment modes."
                        badge="Payments"
                        data={report.salesByPaymentMethod.map((m) => ({
                          method: PAYMENT_METHOD_LABEL[m.method] ?? m.method,
                          amount: m.amount,
                          txns: m.transactionCount,
                        }))}
                        dataKey="method"
                        series={[{ key: "amount", label: "Revenue (৳)", color: "#3b82f6" }]}
                        yFormatter={fmtK}
                        xFormatter={(v) => v}
                        layout="vertical"
                        chartHeight={240}
                        maxBarSize={22}
                        footer={[
                          { label: "Top Method", value: PAYMENT_METHOD_LABEL[report.salesByPaymentMethod[0]?.method] ?? "—" },
                          { label: "Transactions", value: report.salesByPaymentMethod.reduce((s, m) => s + m.transactionCount, 0).toLocaleString() },
                          { label: "Total Revenue", value: formatCurrency(report.salesByPaymentMethod.reduce((s, m) => s + m.amount, 0)) },
                        ]}
                      />
                    )}

                    {report?.expensesByCategory && (
                      <BarChartCard
                        title="Expenses by Category"
                        description="Spend breakdown across all expense categories for the period."
                        badge="Expenses"
                        data={report.expensesByCategory.map((e) => ({
                          category: e.categoryName.length > 18 ? e.categoryName.slice(0, 16) + "…" : e.categoryName,
                          amount: e.amount,
                          count: e.expenseCount,
                        }))}
                        dataKey="category"
                        series={[{ key: "amount", label: "Spend (৳)", color: "#f59e0b" }]}
                        yFormatter={fmtK}
                        xFormatter={(v) => v}
                        layout="vertical"
                        chartHeight={240}
                        maxBarSize={22}
                        footer={[
                          { label: "Total Expenses", value: formatCurrency(summary.expenses) },
                          { label: "Categories", value: report.expensesByCategory.length.toLocaleString() },
                        ]}
                      />
                    )}
                  </div>

                  {/* ── Top Selling Products Table ── */}
                  <Card className="rounded-2xl border-border/70 shadow-sm">
                    <CardHeader className="gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-base font-semibold">
                          <Award className="size-4 text-muted-foreground" />
                          Top-Selling Products
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Ranked by sales volume, returns, and inventory stock.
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
                            <ProductRow key={product.variantId} product={product} rank={index + 1} />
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
                </>
              ) : (
                <SectionSkeleton rows={4} />
              )}
            </TabsContent>

            {/* ══════════════════════════════════════════════════════════
                TAB 2 — SALES
                Sources: /sales-disposition + /sales-by-channel + /collection-summary
            ══════════════════════════════════════════════════════════ */}
            <TabsContent value="sales" className="space-y-6 mt-6">
              {/* ── Disposition + Channel Pie Charts ── */}
              <div className="grid gap-6 lg:grid-cols-2">
                <PieChartCard
                  title="Unit Disposition & Retention"
                  description="Fulfillment outcome: units retained, returned, and exchanged across the period."
                  badge="Fulfillment"
                  data={dispositionReport.disposition.map((item) => {
                    const configMap: Record<string, { label: string; color: string; sub: string }> = {
                      RETAINED: { label: "Retained", color: "#10b981", sub: "Units kept" },
                      RETURNED: { label: "Returned", color: "#ef4444", sub: "Refunded" },
                      EXCHANGED: { label: "Exchanged", color: "#f59e0b", sub: "Replaced" },
                    }
                    const conf = configMap[item.type] || { label: item.type, color: "#3b82f6", sub: "" }
                    return {
                      label: conf.label,
                      value: item.units,
                      sublabel: `${item.percentage.toFixed(1)}% · ${item.units.toLocaleString()} units (${conf.sub})`,
                      color: conf.color,
                      key: item.type,
                    }
                  })}
                  innerRadius={58}
                  outerRadius={88}
                  paddingAngle={4}
                  cornerRadius={6}
                  centerLabel={dispositionReport.summary.soldUnits}
                  centerSubLabel="sold units"
                  totalLabel="Total Units Sold"
                  valueFormatter={(val) => `${val.toLocaleString()} units`}
                  onSortChange={makePieRangeHandler(setDispositionRange)}
                  footer={[
                    { label: "Gross Sales", value: formatCurrency(dispositionReport.summary.grossSalesAmount) },
                    { label: "Refunds", value: formatCurrency(dispositionReport.summary.refundAmount), trend: { value: `${dispositionReport.summary.refundCount} refunds`, up: false } },
                    { label: "Net Sales", value: formatCurrency(dispositionReport.summary.netSalesAfterRefunds) },
                    { label: "Retention Rate", value: `${dispositionReport.summary.retainedUnitRate.toFixed(1)}%`, trend: { value: `${dispositionReport.summary.retainedUnits} kept`, up: true } },
                  ]}
                />

                <PieChartCard
                  title="Sales by Channel"
                  description="Revenue and order volume distribution across marketing and retail channels."
                  badge="Channels"
                  data={channelReport.channels.map((item) => {
                    const channelMeta: Record<string, { label: string; color: string }> = {
                      FACEBOOK: { label: "Facebook", color: "#1877f2" },
                      WEBSITE: { label: "Website", color: "#10b981" },
                      OFFLINE: { label: "Offline Store", color: "#f97316" },
                      INSTAGRAM: { label: "Instagram", color: "#e1306c" },
                      WHATSAPP: { label: "WhatsApp", color: "#25d366" },
                      ONLINE: { label: "Online", color: "#06b6d4" },
                    }
                    const meta = channelMeta[item.channel] || { label: item.channel, color: "#3b82f6" }
                    return {
                      label: meta.label,
                      value: item.amount,
                      sublabel: `${item.percentage.toFixed(1)}% · ${item.salesCount} orders`,
                      color: meta.color,
                      key: item.channel,
                    }
                  })}
                  innerRadius={58}
                  outerRadius={88}
                  paddingAngle={4}
                  cornerRadius={6}
                  centerLabel={channelReport.totalSalesCount}
                  centerSubLabel="total orders"
                  totalLabel="Total Revenue"
                  valueFormatter={formatCurrency}
                  onSortChange={makePieRangeHandler(setChannelRange)}
                  footer={[
                    { label: "Total Revenue", value: formatCurrency(channelReport.totalSalesAmount) },
                    { label: "Total Orders", value: channelReport.totalSalesCount.toLocaleString() },
                    { label: "Top Channel", value: `${channelReport.channels[0]?.channel ?? "—"} (${channelReport.channels[0]?.percentage.toFixed(1) ?? 0}%)`, trend: { value: formatCurrency(channelReport.channels[0]?.amount ?? 0), up: true } },
                  ]}
                />
              </div>

              {/* ── Collection Summary Stacked Bar ── */}
              {collectionData ? (
                <StackedBarChartCard
                  title="Cash Collection by Payment Type"
                  description="Total inflow breakdown — Cash vs Online vs Mixed payment collections over the period."
                  badge="Collections"
                  data={collectionData.collectionTypes.map((c) => ({
                    type: c.type === "CASH" ? "Cash" : c.type === "ONLINE" ? "Online" : "Mixed",
                    amount: c.amount,
                    txns: c.transactionCount,
                  }))}
                  dataKey="type"
                  series={[
                    { key: "amount", label: "Collected (৳)", color: "#3b82f6" },
                  ]}
                  yFormatter={fmtK}
                  xFormatter={(v) => v}
                  showLegend={false}
                  chartHeight={260}
                  footer={[
                    { label: "Total Collected", value: formatCurrency(collectionData.totalCollected) },
                    { label: "Cash", value: formatCurrency(collectionData.cashCollected) },
                    { label: "Online", value: formatCurrency(collectionData.onlineCollected) },
                    { label: "Mixed", value: formatCurrency(collectionData.mixedCollected) },
                  ]}
                />
              ) : (
                <SectionSkeleton rows={1} />
              )}

              {/* ── Disposition Summary Stats ── */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Sales Count", value: dispositionReport.summary.salesCount.toLocaleString(), color: "#3b82f6" },
                  { label: "Exchange Count", value: dispositionReport.summary.exchangeCount.toLocaleString(), color: "#f59e0b" },
                  { label: "Return Rate", value: `${dispositionReport.summary.returnedUnitRate.toFixed(1)}%`, color: "#ef4444" },
                  { label: "Exchange Rate", value: `${dispositionReport.summary.exchangedUnitRate.toFixed(1)}%`, color: "#f97316" },
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl border border-border/60 bg-muted/20 px-5 py-4">
                    <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                    <p className="text-2xl font-bold tabular-nums" style={{ color: item.color }}>{item.value}</p>
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* ══════════════════════════════════════════════════════════
                TAB 3 — PROFITABILITY  (GET /finance/profitability)
            ══════════════════════════════════════════════════════════ */}
            <TabsContent value="profitability" className="space-y-6 mt-6">
              {profitData ? (
                <>
                  {/* ── 4 KPI Stat Cards ── */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                      title="Gross Merchandise Sales"
                      value={formatCurrency(profitData.summary.grossMerchandiseSales)}
                      description="Total sales before refunds"
                      icon={TrendingUp}
                      tone="primary"
                      sparkline={[800000, 950000, 1100000, 1050000, 1200000, 1150000, profitData.summary.grossMerchandiseSales]}
                    />
                    <StatCard
                      title="Net Merchandise Sales"
                      value={formatCurrency(profitData.summary.netMerchandiseSales)}
                      description={`After ${formatCurrency(profitData.summary.refunds)} refunds`}
                      icon={ShoppingBag}
                      tone="emerald"
                      sparkline={[700000, 850000, 990000, 940000, 1080000, 1030000, profitData.summary.netMerchandiseSales]}
                    />
                    <StatCard
                      title="Gross Profit"
                      value={profitData.summary.grossProfit != null ? formatCurrency(profitData.summary.grossProfit) : "N/A"}
                      description={`COGS: ${profitData.summary.costOfGoodsSold != null ? formatCurrency(profitData.summary.costOfGoodsSold) : "Incomplete data"}`}
                      icon={BarChart2}
                      tone="amber"
                      sparkline={[300000, 400000, 450000, 420000, 490000, 460000, profitData.summary.grossProfit ?? 0]}
                    />
                    <StatCard
                      title="Operating Profit"
                      value={profitData.summary.operatingProfit != null ? formatCurrency(profitData.summary.operatingProfit) : "N/A"}
                      description={`Operating expenses: ${formatCurrency(profitData.summary.expenses)}`}
                      icon={Percent}
                      tone={profitData.summary.operatingProfit != null && profitData.summary.operatingProfit >= 0 ? "emerald" : "rose"}
                      sparkline={[150000, 220000, 270000, 240000, 300000, 280000, profitData.summary.operatingProfit ?? 0]}
                    />
                  </div>

                  {/* ── Waterfall Bar Chart ── */}
                  <BarChartCard
                    title="Profitability Waterfall"
                    description="From gross merchandise sales through COGS and operating expenses down to net operating profit."
                    badge="P&L"
                    data={[
                      { stage: "Gross Sales", value: profitData.summary.grossMerchandiseSales, fill: "#3b82f6" },
                      { stage: "After Refunds", value: profitData.summary.netMerchandiseSales, fill: "#6366f1" },
                      { stage: "After COGS", value: profitData.summary.grossProfit ?? 0, fill: "#10b981" },
                      { stage: "Operating Profit", value: profitData.summary.operatingProfit ?? 0, fill: (profitData.summary.operatingProfit ?? 0) >= 0 ? "#10b981" : "#ef4444" },
                    ]}
                    dataKey="stage"
                    series={[{ key: "value", label: "Amount (৳)", color: "#3b82f6" }]}
                    yFormatter={fmtK}
                    chartHeight={300}
                    footer={[
                      { label: "Sales Count", value: profitData.summary.salesCount.toLocaleString() },
                      { label: "Refund Count", value: profitData.summary.refundCount.toLocaleString() },
                      { label: "Exchange Count", value: profitData.summary.exchangeCount.toLocaleString() },
                      { label: "Cost Coverage", value: `${profitData.summary.costCoverage.percentage.toFixed(1)}%` },
                    ]}
                  />

                  {/* ── Margin % Grid ── */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      {
                        label: "Gross Margin",
                        value: profitData.summary.grossProfit != null
                          ? `${((profitData.summary.grossProfit / profitData.summary.grossMerchandiseSales) * 100).toFixed(1)}%`
                          : "N/A",
                        sub: "Profit / Gross Sales",
                        color: "#10b981",
                      },
                      {
                        label: "Operating Margin",
                        value: profitData.summary.operatingProfit != null
                          ? `${((profitData.summary.operatingProfit / profitData.summary.grossMerchandiseSales) * 100).toFixed(1)}%`
                          : "N/A",
                        sub: "Operating Profit / Gross Sales",
                        color: (profitData.summary.operatingProfit ?? 0) >= 0 ? "#10b981" : "#ef4444",
                      },
                      {
                        label: "Refund Rate",
                        value: `${((profitData.summary.refunds / profitData.summary.grossMerchandiseSales) * 100).toFixed(1)}%`,
                        sub: "Refunds / Gross Sales",
                        color: "#f59e0b",
                      },
                      {
                        label: "Expense Ratio",
                        value: `${((profitData.summary.expenses / profitData.summary.grossMerchandiseSales) * 100).toFixed(1)}%`,
                        sub: "Expenses / Gross Sales",
                        color: "#f97316",
                      },
                    ].map((item) => (
                      <div key={item.label} className="rounded-2xl border border-border/60 bg-muted/20 px-5 py-4">
                        <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                        <p className="text-2xl font-bold tabular-nums" style={{ color: item.color }}>{item.value}</p>
                        <p className="text-[11px] text-muted-foreground mt-1">{item.sub}</p>
                      </div>
                    ))}
                  </div>

                  {/* ── Cost Coverage Progress Card ── */}
                  <Card className="rounded-2xl border-border/70 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-semibold">Cost Data Coverage</CardTitle>
                      <CardDescription className="text-xs">
                        Percentage of sold units that have unit cost data recorded — affects COGS accuracy.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {[
                          { label: "Total Sold Units", value: profitData.summary.costCoverage.soldUnits.toLocaleString(), color: "#3b82f6" },
                          { label: "Units with Cost", value: profitData.summary.costCoverage.unitsWithCost.toLocaleString(), color: "#10b981" },
                          { label: "Missing Cost", value: profitData.summary.costCoverage.unitsMissingCost.toLocaleString(), color: "#f59e0b" },
                          { label: "Coverage %", value: `${profitData.summary.costCoverage.percentage.toFixed(1)}%`, color: profitData.summary.costCoverage.percentage >= 90 ? "#10b981" : "#f59e0b" },
                        ].map((item) => (
                          <div key={item.label} className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
                            <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                            <p className="text-xl font-bold tabular-nums" style={{ color: item.color }}>{item.value}</p>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4">
                        <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                          <span>Cost data coverage</span>
                          <span className="font-semibold">{profitData.summary.costCoverage.percentage.toFixed(1)}%</span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: `${profitData.summary.costCoverage.percentage}%`,
                              background: profitData.summary.costCoverage.percentage >= 90 ? "#10b981" : "#f59e0b",
                            }}
                          />
                        </div>
                        {profitData.summary.costCoverage.percentage < 90 && (
                          <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                            ⚠ {profitData.summary.costCoverage.unitsMissingCost} units are missing cost data — COGS and profit figures may be understated.
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </>
              ) : (
                <SectionSkeleton rows={3} />
              )}
            </TabsContent>

            {/* ══════════════════════════════════════════════════════════
                TAB 4 — RANKINGS
                Sources: /rankings/categories + /rankings/staff + /rankings/customers
            ══════════════════════════════════════════════════════════ */}
            <TabsContent value="rankings" className="space-y-6 mt-6">
              {/* ── Category RankList + Bar Chart ── */}
              <div className="grid gap-6 lg:grid-cols-2">
                {categoryRankData ? (
                  <RankListCard
                    title="Top Categories by Revenue"
                    description="Highest grossing product categories in the period."
                    badge="Categories"
                    items={categoryRankData.categories.map((c, i) => ({
                      rank: c.rank,
                      label: c.categoryName,
                      sublabel: `${c.unitsSold.toLocaleString()} units · ${c.orderCount} orders`,
                      value: formatCurrency(c.grossItemSales),
                      percentage: i === 0 ? 100 : pct(c.grossItemSales, categoryRankData.categories[0]?.grossItemSales ?? 1),
                      color: CHART_COLORS[i % CHART_COLORS.length],
                    }))}
                  />
                ) : <SectionSkeleton rows={1} />}

                {categoryRankData ? (
                  <BarChartCard
                    title="Category Revenue Breakdown"
                    description="Gross item sales comparison across all product categories."
                    badge="Revenue"
                    data={categoryRankData.categories.map((c, i) => ({
                      name: c.categoryName.length > 16 ? c.categoryName.slice(0, 14) + "…" : c.categoryName,
                      revenue: c.grossItemSales,
                      units: c.unitsSold,
                      fill: CHART_COLORS[i % CHART_COLORS.length],
                    }))}
                    dataKey="name"
                    series={[{ key: "revenue", label: "Revenue (৳)", color: "#8b5cf6" }]}
                    yFormatter={fmtK}
                    chartHeight={300}
                    layout="vertical"
                    maxBarSize={22}
                    footer={[
                      { label: "Top Category", value: categoryRankData.categories[0]?.categoryName ?? "—" },
                      { label: "Total Categories", value: categoryRankData.categories.length.toLocaleString() },
                    ]}
                  />
                ) : <SectionSkeleton rows={1} />}
              </div>

              {/* ── Staff RankList ── */}
              {staffRankData ? (
                <div className="grid gap-6 lg:grid-cols-2">
                  <RankListCard
                    title="Top Staff by Sales"
                    description="Best performing sales staff by total revenue generated."
                    badge="Staff"
                    items={staffRankData.staff.map((s, i) => ({
                      rank: s.rank,
                      label: s.staffName,
                      sublabel: `${s.salesCount} sales · AOV ${formatCurrency(s.averageOrderValue)}`,
                      value: formatCurrency(s.salesAmount),
                      percentage: i === 0 ? 100 : pct(s.salesAmount, staffRankData.staff[0]?.salesAmount ?? 1),
                      color: CHART_COLORS[i % CHART_COLORS.length],
                    }))}
                  />

                  {/* Staff bar chart */}
                  <BarChartCard
                    title="Staff Revenue Comparison"
                    description="Total sales revenue generated per staff member."
                    badge="Performance"
                    data={staffRankData.staff.map((s, i) => ({
                      name: s.staffName.split(" ")[0] ?? s.staffName,
                      revenue: s.salesAmount,
                      sales: s.salesCount,
                      fill: CHART_COLORS[i % CHART_COLORS.length],
                    }))}
                    dataKey="name"
                    series={[{ key: "revenue", label: "Revenue (৳)", color: "#10b981" }]}
                    yFormatter={fmtK}
                    chartHeight={280}
                    layout="vertical"
                    maxBarSize={22}
                    footer={[
                      { label: "Top Staff", value: staffRankData.staff[0]?.staffName ?? "—" },
                      { label: "Total Staff", value: staffRankData.staff.length.toLocaleString() },
                    ]}
                  />
                </div>
              ) : <SectionSkeleton rows={1} />}

              {/* ── Customer Rankings Table ── */}
              {customerRankData ? (
                <Card className="rounded-2xl border-border/70 shadow-sm">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-base font-semibold">
                          <Users className="size-4 text-muted-foreground" />
                          Top Customers by Lifetime Spend
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Highest spending customers and their purchase recency in the period.
                        </CardDescription>
                      </div>
                      <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                        Customers
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-10">#</TableHead>
                          <TableHead>Customer</TableHead>
                          <TableHead className="text-right">Orders</TableHead>
                          <TableHead className="text-right">AOV</TableHead>
                          <TableHead className="text-right">Total Spend</TableHead>
                          <TableHead className="hidden lg:table-cell">Last Purchase</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {customerRankData.customers.map((c) => (
                          <TableRow key={c.customerId ?? c.customerName} className="hover:bg-muted/30">
                            <TableCell className="text-xs text-muted-foreground tabular-nums">{c.rank}</TableCell>
                            <TableCell>
                              <div className="text-xs font-medium">{c.customerName}</div>
                              {c.phone && <div className="text-[11px] text-muted-foreground">{c.phone}</div>}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-xs">{c.salesCount}</TableCell>
                            <TableCell className="text-right tabular-nums text-xs">{formatCurrency(c.averageOrderValue)}</TableCell>
                            <TableCell className="text-right font-semibold tabular-nums text-xs">{formatCurrency(c.salesAmount)}</TableCell>
                            <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                              {c.lastPurchaseAt ? new Date(c.lastPurchaseAt).toLocaleDateString() : "—"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              ) : <SectionSkeleton rows={1} />}
            </TabsContent>

            {/* ══════════════════════════════════════════════════════════
                TAB 5 — OPERATIONS
                Sources: /order-operations + /inventory-health
            ══════════════════════════════════════════════════════════ */}
            <TabsContent value="operations" className="space-y-6 mt-6">
              {/* ── Order Operations KPI Cards ── */}
              {orderOpsData ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <StatCard
                      title="Total Orders"
                      value={orderOpsData.summary.totalOrders.toLocaleString()}
                      description="All orders created in period"
                      icon={ShoppingBag}
                      tone="primary"
                      sparkline={[80, 95, 110, 105, 120, 115, orderOpsData.summary.totalOrders]}
                    />
                    <StatCard
                      title="Cancelled Orders"
                      value={orderOpsData.summary.cancelledOrders.toLocaleString()}
                      description={`${orderOpsData.summary.cancellationRate.toFixed(1)}% cancellation rate`}
                      icon={ArrowDownRight}
                      tone="rose"
                      sparkline={[3, 5, 4, 6, 5, 4, orderOpsData.summary.cancelledOrders]}
                    />
                    <StatCard
                      title="Delivery Success"
                      value={`${(100 - orderOpsData.summary.cancellationRate).toFixed(1)}%`}
                      description="Orders successfully fulfilled"
                      icon={Truck}
                      tone="emerald"
                      sparkline={[92, 93, 94, 93, 95, 96, 100 - orderOpsData.summary.cancellationRate]}
                    />
                  </div>

                  {/* ── Orders by Status + Shipments by Status ── */}
                  <div className="grid gap-6 lg:grid-cols-2">
                    <BarChartCard
                      title="Orders by Status"
                      description="Current order lifecycle distribution across all order statuses."
                      badge="Orders"
                      data={orderOpsData.ordersByStatus.map((s) => ({
                        status: s.status.replace(/_/g, " "),
                        count: s.count,
                        pct: s.percentage,
                        fill: STATUS_COLORS[s.status] ?? "#94a3b8",
                      }))}
                      dataKey="status"
                      series={[{ key: "count", label: "Orders", color: "#3b82f6" }]}
                      yFormatter={(v) => v.toLocaleString()}
                      chartHeight={280}
                      layout="vertical"
                      maxBarSize={22}
                      footer={[
                        { label: "Cancellation Rate", value: `${orderOpsData.summary.cancellationRate.toFixed(1)}%`, trend: { value: "of total orders", up: false } },
                        { label: "Total Orders", value: orderOpsData.summary.totalOrders.toLocaleString() },
                      ]}
                    />

                    <BarChartCard
                      title="Shipments by Status"
                      description="Courier shipment status breakdown for orders in the period."
                      badge="Shipments"
                      data={orderOpsData.shipmentsByStatus.map((s) => ({
                        status: s.status.replace(/_/g, " "),
                        count: s.count,
                        fill: STATUS_COLORS[s.status] ?? "#94a3b8",
                      }))}
                      dataKey="status"
                      series={[{ key: "count", label: "Shipments", color: "#10b981" }]}
                      yFormatter={(v) => v.toLocaleString()}
                      chartHeight={280}
                      layout="vertical"
                      maxBarSize={22}
                      footer={[
                        { label: "Total Shipments", value: orderOpsData.shipmentsByStatus.reduce((s, r) => s + r.count, 0).toLocaleString() },
                      ]}
                    />
                  </div>
                </>
              ) : <SectionSkeleton rows={2} />}

              {/* ── Inventory Health ── */}
              {inventoryData ? (
                <Card className="rounded-2xl border-border/70 shadow-sm">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-base font-semibold">
                          <Box className="size-4 text-muted-foreground" />
                          Inventory Health — At-Risk Variants
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Out-of-stock and low-stock product variants with sell-through velocity and stock value.
                        </CardDescription>
                      </div>
                      <div className="flex gap-2 text-xs flex-wrap">
                        <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-rose-600 dark:text-rose-400 font-medium">
                          {inventoryData.summary.outOfStockVariants} out of stock
                        </span>
                        <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-amber-600 dark:text-amber-400 font-medium">
                          {inventoryData.summary.lowStockVariants} low stock
                        </span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {/* Summary row */}
                    <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {[
                        { label: "Total Variants", value: inventoryData.summary.totalVariants.toLocaleString(), color: "text-foreground" },
                        { label: "Out of Stock", value: inventoryData.summary.outOfStockVariants.toLocaleString(), color: "text-rose-600 dark:text-rose-400" },
                        { label: "Low Stock", value: inventoryData.summary.lowStockVariants.toLocaleString(), color: "text-amber-600 dark:text-amber-400" },
                        { label: "Inventory Value", value: formatCurrency(inventoryData.summary.inventoryValueAtCurrentCost), color: "text-foreground" },
                      ].map((s) => (
                        <div key={s.label} className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5">
                          <p className="text-[11px] text-muted-foreground">{s.label}</p>
                          <p className={`text-lg font-bold tabular-nums ${s.color}`}>{s.value}</p>
                        </div>
                      ))}
                    </div>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Product / Variant</TableHead>
                          <TableHead className="text-right">Stock</TableHead>
                          <TableHead className="text-right hidden sm:table-cell">Units Sold</TableHead>
                          <TableHead className="text-right hidden md:table-cell">Days Left</TableHead>
                          <TableHead className="text-right hidden lg:table-cell">Stock Value</TableHead>
                          <TableHead className="text-right">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {inventoryData.items.map((item) => (
                          <TableRow key={item.variantId} className="hover:bg-muted/30">
                            <TableCell>
                              <div className="text-xs font-medium leading-tight">{item.productName}</div>
                              <div className="text-[11px] text-muted-foreground">{item.sku} · {item.size} · {item.color}</div>
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-xs font-semibold">{item.stockQty}</TableCell>
                            <TableCell className="text-right tabular-nums text-xs hidden sm:table-cell">{item.unitsSold}</TableCell>
                            <TableCell className="text-right tabular-nums text-xs hidden md:table-cell">
                              {item.daysOfStockRemaining != null ? `${Math.round(item.daysOfStockRemaining)}d` : "—"}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-xs hidden lg:table-cell">
                              {formatCurrency(item.stockValue)}
                            </TableCell>
                            <TableCell className="text-right">
                              <Badge
                                variant={item.status === "OUT_OF_STOCK" ? "destructive" : "outline"}
                                className="text-[10px]"
                              >
                                {item.status === "OUT_OF_STOCK" ? "Out of Stock" : "Low Stock"}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                        {!inventoryData.items.length && (
                          <TableRow>
                            <TableCell colSpan={6} className="h-20 text-center text-xs text-muted-foreground">
                              All variants are adequately stocked. 🎉
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              ) : <SectionSkeleton rows={1} />}
            </TabsContent>

            {/* ══════════════════════════════════════════════════════════
                TAB 6 — EXPENSES  (GET /finance/expense-monitoring)
            ══════════════════════════════════════════════════════════ */}
            <TabsContent value="expenses" className="space-y-6 mt-6">
              {expenseMonitoringData ? (
                <>
                  {/* ── 3 KPI Cards ── */}
                  <div className="grid gap-4 sm:grid-cols-3">
                    <StatCard
                      title="Total Expenses"
                      value={formatCurrency(expenseMonitoringData.summary.totalExpenses)}
                      description="All recorded expenses in period"
                      icon={Receipt}
                      tone="rose"
                      sparkline={[12000, 15000, 13500, 16000, 14500, 17000, expenseMonitoringData.summary.totalExpenses]}
                    />
                    <StatCard
                      title="Expense Entries"
                      value={expenseMonitoringData.summary.expenseCount.toLocaleString()}
                      description="Total recorded expense transactions"
                      icon={Package}
                      tone="amber"
                    />
                    <StatCard
                      title="Avg per Entry"
                      value={expenseMonitoringData.summary.expenseCount > 0
                        ? formatCurrency(expenseMonitoringData.summary.totalExpenses / expenseMonitoringData.summary.expenseCount)
                        : "৳0"}
                      description="Average single expense amount"
                      icon={DollarSign}
                      tone="primary"
                    />
                  </div>

                  {/* ── Expenses by Category bar chart ── */}
                  {expenseMonitoringData.expensesByCategory.length > 0 && (
                    <BarChartCard
                      title="Expenses by Category"
                      description="Categorized burn rate — spend distribution across all expense categories."
                      badge="Categories"
                      data={expenseMonitoringData.expensesByCategory.map((e, i) => ({
                        category: e.categoryName.length > 20 ? e.categoryName.slice(0, 18) + "…" : e.categoryName,
                        amount: e.amount,
                        count: e.expenseCount,
                        fill: CHART_COLORS[i % CHART_COLORS.length],
                      }))}
                      dataKey="category"
                      series={[{ key: "amount", label: "Spend (৳)", color: "#ef4444" }]}
                      yFormatter={fmtK}
                      chartHeight={280}
                      layout="vertical"
                      maxBarSize={22}
                      footer={[
                        { label: "Total Spend", value: formatCurrency(expenseMonitoringData.summary.totalExpenses) },
                        { label: "Categories", value: expenseMonitoringData.expensesByCategory.length.toLocaleString() },
                      ]}
                    />
                  )}

                  {/* ── Highest Expenses + Recurring Schedules ── */}
                  <div className="grid gap-6 lg:grid-cols-2">
                    {/* Highest single expenses */}
                    <Card className="rounded-2xl border-border/70 shadow-sm">
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base font-semibold">
                          <AlertTriangle className="size-4 text-rose-500" />
                          Highest Single Expenses
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Top {expenseMonitoringData.highestExpenses.length} largest individual expense records for the period.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pt-0 space-y-1">
                        {expenseMonitoringData.highestExpenses.map((exp, i) => (
                          <div key={exp.id} className="flex items-start justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-muted/40 transition-colors">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span className="shrink-0 mt-0.5 w-5 h-5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] font-bold flex items-center justify-center">
                                {i + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-medium truncate">{exp.categoryName}</p>
                                <p className="text-[11px] text-muted-foreground truncate">{exp.description || "No description"}</p>
                                <p className="text-[11px] text-muted-foreground">{new Date(exp.expenseDate).toLocaleDateString()}</p>
                              </div>
                            </div>
                            <span className="shrink-0 text-sm font-bold tabular-nums text-rose-600 dark:text-rose-400">
                              {formatCurrency(exp.amount)}
                            </span>
                          </div>
                        ))}
                        {!expenseMonitoringData.highestExpenses.length && (
                          <p className="py-10 text-center text-xs text-muted-foreground">No expenses recorded for this period.</p>
                        )}
                      </CardContent>
                    </Card>

                    {/* Recurring schedules */}
                    <Card className="rounded-2xl border-border/70 shadow-sm">
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base font-semibold">
                          <Repeat2 className="size-4 text-amber-500" />
                          Recurring Expense Schedules
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Committed recurring cost obligations active in this period.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pt-0 space-y-1">
                        {expenseMonitoringData.recurringSchedules.map((s, i) => (
                          <div key={i} className="flex items-start justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-muted/40 transition-colors">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <p className="text-xs font-medium truncate">{s.categoryName}</p>
                                <span className="shrink-0 rounded-full bg-amber-500/10 px-1.5 py-0 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                  {s.frequency}
                                </span>
                              </div>
                              <p className="text-[11px] text-muted-foreground">
                                Every {s.interval} period{s.interval > 1 ? "s" : ""}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                Ends: {s.endDate ? new Date(s.endDate).toLocaleDateString() : "Ongoing ∞"}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <span className="text-sm font-bold tabular-nums text-amber-600 dark:text-amber-400">
                                {s.expectedAmountPerOccurrence != null ? formatCurrency(s.expectedAmountPerOccurrence) : "Variable"}
                              </span>
                              <p className="text-[11px] text-muted-foreground">per occurrence</p>
                            </div>
                          </div>
                        ))}
                        {!expenseMonitoringData.recurringSchedules.length && (
                          <p className="py-10 text-center text-xs text-muted-foreground">No active recurring schedules found.</p>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </>
              ) : (
                <SectionSkeleton rows={3} />
              )}
            </TabsContent>
          </Tabs>
        </div>
      )}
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
  value, onValueChange, items, ariaLabel,
}: {
  value: string
  onValueChange: (value: string) => void
  items: readonly (readonly [string, string])[]
  ariaLabel?: string
}) {
  return (
    <Select value={value} onValueChange={(v) => { if (v !== null) onValueChange(v) }}>
      <SelectTrigger aria-label={ariaLabel} className="h-8 w-full rounded-lg text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map(([v, label]) => (
          <SelectItem key={v} value={v} className="text-xs">{label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function ProductRow({ product, rank }: { product: TopSellingProduct; rank: number }) {
  return (
    <TableRow className="hover:bg-muted/30">
      <TableCell className="text-muted-foreground tabular-nums text-xs">{rank}</TableCell>
      <TableCell className="min-w-36">
        <div className="font-medium text-xs leading-tight">{product.productName}</div>
        <div className="mt-0.5 text-[11px] text-muted-foreground">{product.sku} · {product.size} · {product.color}</div>
      </TableCell>
      <TableCell className="text-right tabular-nums text-xs">{product.quantitySold}</TableCell>
      <TableCell className="text-right tabular-nums text-xs">{product.refundQuantity}</TableCell>
      <TableCell className="text-right font-medium tabular-nums text-xs">{formatCurrency(product.netSales)}</TableCell>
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

function ReportAlert({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
      {children}
    </p>
  )
}

function SectionSkeleton({ rows }: { rows: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-48 w-full rounded-2xl" />
      ))}
    </div>
  )
}

function FinanceLoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-muted" />
        ))}
      </div>
      <div className="h-[380px] rounded-2xl bg-muted" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-80 rounded-2xl bg-muted" />
        <div className="h-80 rounded-2xl bg-muted" />
      </div>
    </div>
  )
}
