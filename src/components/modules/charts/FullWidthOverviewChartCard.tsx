import { useMemo, useState } from "react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts"
import {
  BarChart2,
  Calendar as CalendarIcon,
  Check,
  LineChart as LineChartIcon,
  TrendingDown,
  TrendingUp,
} from "lucide-react"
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
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export type TimeframePeriod = "7d" | "30d" | "90d" | "1y" | "custom"
export type ChartDisplayType = "bar" | "line" | "area"

export interface MetricDefinition {
  key: string
  label: string
  color: string
  trend?: { value: string; up: boolean }
}

export interface FullWidthOverviewChartCardProps {
  /** Array of data points containing date and metric values */
  data: Record<string, string | number>[]
  /** Key for date/label on X axis (default "date") */
  dataKey?: string
  /** Card title */
  title?: string
  /** Card description */
  description?: string
  /** Configurable metric definitions */
  metrics?: MetricDefinition[]
  /** Initially active metric keys. Defaults to all metrics selected */
  initialActiveMetrics?: string[]
  /** Selected period. Defaults to "30d" */
  period?: TimeframePeriod
  /** Default chart presentation: "bar", "line", or "area" (default "bar") */
  defaultChartType?: ChartDisplayType
  /** Callback fired when user changes the period or applies custom dates */
  onPeriodChange?: (
    period: TimeframePeriod,
    customRange?: { dateFrom: string; dateTo: string }
  ) => void
  /** Initial custom dateFrom */
  customDateFrom?: string
  /** Initial custom dateTo */
  customDateTo?: string
  /** Custom formatter for X axis ticks */
  xFormatter?: (val: string) => string
  /** Custom formatter for Y axis ticks */
  yFormatter?: (val: number) => string
  /** Currency/value compact formatter for metrics sum display */
  compactFormatter?: (val: number) => string
  /** Extra container className */
  className?: string
  /** Height of the chart area in px (default 320) */
  chartHeight?: number
}

const DEFAULT_METRICS: MetricDefinition[] = [
  { key: "sales",   label: "Total Sales",   color: "var(--color-primary, #3b82f6)", trend: { value: "14.2%", up: true } },
  { key: "income",  label: "Earnings",      color: "#10b981", trend: { value: "9.8%",  up: true } },
  { key: "expense", label: "Expenses",      color: "#f59e0b", trend: { value: "3.5%",  up: false } },
  { key: "netFlow", label: "Net Cash Flow", color: "#8b5cf6", trend: { value: "18.1%", up: true } },
]

export function FullWidthOverviewChartCard({
  data,
  dataKey = "date",
  title = "Revenue & Sales Analytics",
  description = "Compare income, expenses, sales, and net cash flow with real-time breakdowns.",
  metrics = DEFAULT_METRICS,
  initialActiveMetrics,
  period = "30d",
  defaultChartType = "bar",
  onPeriodChange,
  customDateFrom = "",
  customDateTo = "",
  xFormatter,
  yFormatter,
  compactFormatter,
  className,
  chartHeight = 320,
}: FullWidthOverviewChartCardProps) {
  // Default: ALL SELECTED
  const allMetricKeys = useMemo(() => metrics.map((m) => m.key), [metrics])
  const [activeMetrics, setActiveMetrics] = useState<string[]>(
    () => initialActiveMetrics ?? allMetricKeys
  )

  const [chartType, setChartType] = useState<ChartDisplayType>(defaultChartType)
  const [currentPeriod, setCurrentPeriod] = useState<TimeframePeriod>(period)
  const [showCustomPicker, setShowCustomPicker] = useState(period === "custom")
  const [draftFrom, setDraftFrom] = useState(customDateFrom)
  const [draftTo, setDraftTo] = useState(customDateTo)

  // Toggle individual metric on/off (supports any 1, any 2, any 3, or all 4)
  const toggleMetric = (key: string) => {
    setActiveMetrics((current) => {
      if (current.includes(key)) {
        if (current.length === 1) return current // keep at least 1 active
        return current.filter((k) => k !== key)
      } else {
        return [...current, key]
      }
    })
  }

  const selectAllMetrics = () => setActiveMetrics(allMetricKeys)

  // Calculate totals for each metric from current data points
  const metricTotals = useMemo(() => {
    const totals: Record<string, number> = {}
    metrics.forEach((m) => {
      totals[m.key] = data.reduce((sum, item) => {
        const val = Number(item[m.key])
        return sum + (Number.isFinite(val) ? val : 0)
      }, 0)
    })
    return totals
  }, [data, metrics])

  // Handle period change
  const handlePeriodClick = (p: TimeframePeriod) => {
    setCurrentPeriod(p)
    if (p === "custom") {
      setShowCustomPicker(true)
    } else {
      setShowCustomPicker(false)
      onPeriodChange?.(p)
    }
  }

  const handleApplyCustomDates = () => {
    if (draftFrom && draftTo && draftFrom <= draftTo) {
      onPeriodChange?.("custom", { dateFrom: draftFrom, dateTo: draftTo })
    }
  }

  // Build chart config
  const chartConfig = useMemo(() => {
    const cfg: ChartConfig = {}
    metrics.forEach((m) => {
      cfg[m.key] = { label: m.label, color: m.color }
    })
    return cfg
  }, [metrics])

  // Format compact currency
  const formatCompact = (val: number) => {
    if (compactFormatter) return compactFormatter(val)
    return new Intl.NumberFormat("en-BD", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(val)
  }

  // Format date helper
  const defaultXFormatter = (val: string) => {
    if (xFormatter) return xFormatter(val)
    if (!val) return ""
    const d = new Date(`${val.slice(0, 10)}T00:00:00`)
    if (Number.isNaN(d.getTime())) return val
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
    }).format(d)
  }

  const periodsList: { key: TimeframePeriod; label: string }[] = [
    { key: "7d",     label: "7D" },
    { key: "30d",    label: "30D" },
    { key: "90d",    label: "90D" },
    { key: "1y",     label: "1Y" },
    { key: "custom", label: "Custom" },
  ]

  return (
    <Card className={cn("w-full overflow-hidden rounded-2xl border-border/70 shadow-sm", className)}>
      {/* ── Top Header Bar ── */}
      <CardHeader className="gap-4 pb-0 pt-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-lg font-bold tracking-tight">
              {title}
            </CardTitle>
            {description && (
              <CardDescription className="mt-1 text-xs text-muted-foreground">
                {description}
              </CardDescription>
            )}
          </div>

          {/* Right Controls: Period Selector & Chart Type Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Chart type toggle */}
            <div className="flex items-center rounded-lg border border-border/80 bg-muted/40 p-0.5">
              <button
                type="button"
                onClick={() => setChartType("bar")}
                title="Bar Chart View"
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all",
                  chartType === "bar"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <BarChart2 className="size-3.5" />
                <span className="hidden sm:inline">Bars</span>
              </button>
              <button
                type="button"
                onClick={() => setChartType("line")}
                title="Line Chart View"
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all",
                  chartType === "line"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <LineChartIcon className="size-3.5" />
                <span className="hidden sm:inline">Lines</span>
              </button>
            </div>

            {/* Timeframe pill selector */}
            <div className="flex items-center rounded-lg border border-border/80 bg-muted/40 p-0.5">
              {periodsList.map(({ key, label }) => {
                const active = currentPeriod === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handlePeriodClick(key)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-medium transition-all",
                      active
                        ? "bg-background text-foreground shadow-xs font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Custom date range bar */}
        {showCustomPicker && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border/70 bg-muted/30 px-3 py-2 text-xs">
            <div className="flex items-center gap-1.5 text-muted-foreground font-medium">
              <CalendarIcon className="size-3.5" />
              <span>Range:</span>
            </div>
            <Input
              type="date"
              value={draftFrom}
              max={draftTo}
              onChange={(e) => setDraftFrom(e.target.value)}
              className="h-7 w-32 rounded-md text-xs"
            />
            <span className="text-muted-foreground">to</span>
            <Input
              type="date"
              value={draftTo}
              min={draftFrom}
              onChange={(e) => setDraftTo(e.target.value)}
              className="h-7 w-32 rounded-md text-xs"
            />
            <Button
              size="sm"
              className="h-7 rounded-md px-3 text-xs"
              onClick={handleApplyCustomDates}
              disabled={!draftFrom || !draftTo || draftFrom > draftTo}
            >
              Apply
            </Button>
          </div>
        )}

        {/* ── Integrated Interactive KPI Tabs ── */}
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {metrics.map((m) => {
            const isSelected = activeMetrics.includes(m.key)
            const total = metricTotals[m.key] || 0
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => toggleMetric(m.key)}
                className={cn(
                  "group relative flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all",
                  isSelected
                    ? "border-border/80 bg-card shadow-xs ring-1 ring-primary/20"
                    : "border-border/40 bg-muted/20 opacity-60 hover:opacity-100 hover:border-border/60"
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: m.color }}
                    />
                    <span className="text-xs font-medium text-muted-foreground">
                      {m.label}
                    </span>
                  </div>
                  {isSelected ? (
                    <span className="flex size-4 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Check className="size-2.5" />
                    </span>
                  ) : (
                    <span className="size-3.5 rounded-full border border-muted-foreground/30" />
                  )}
                </div>

                <div className="mt-2 flex items-baseline justify-between w-full">
                  <p className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                    ৳{formatCompact(total)}
                  </p>
                  {m.trend && (
                    <span
                      className={cn(
                        "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
                        m.trend.up
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "bg-destructive/10 text-destructive"
                      )}
                    >
                      {m.trend.up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                      {m.trend.value}
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </div>

        {activeMetrics.length < metrics.length && (
          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={selectAllMetrics}
              className="text-xs font-medium text-primary hover:underline"
            >
              Select All Metrics
            </button>
          </div>
        )}
      </CardHeader>

      {/* ── Chart Body ── */}
      <CardContent className="pt-6">
        {data.length ? (
          <ChartContainer config={chartConfig} className="w-full" style={{ height: chartHeight }}>
            {chartType === "bar" ? (
              <BarChart
                data={data}
                margin={{ left: 4, right: 12, top: 8, bottom: 0 }}
                barGap={2}
                barCategoryGap="20%"
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey={dataKey}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                  minTickGap={28}
                  tickFormatter={defaultXFormatter}
                  className="text-xs fill-muted-foreground"
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={60}
                  tickFormatter={yFormatter || formatCompact}
                  className="text-xs fill-muted-foreground"
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(val) => defaultXFormatter(String(val))}
                      formatter={(value, name, item) => (
                        <div className="flex min-w-[130px] items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="size-2 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="text-muted-foreground">
                              {chartConfig[name as string]?.label || name}
                            </span>
                          </div>
                          <span className="font-semibold tabular-nums">
                            ৳{Number(value).toLocaleString()}
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                {metrics.map((m) => {
                  if (!activeMetrics.includes(m.key)) return null
                  return (
                    <Bar
                      key={m.key}
                      dataKey={m.key}
                      fill={m.color}
                      radius={[4, 4, 0, 0]}
                      maxBarSize={28}
                    />
                  )
                })}
              </BarChart>
            ) : chartType === "line" ? (
              <LineChart data={data} margin={{ left: 4, right: 12, top: 8, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey={dataKey}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                  minTickGap={28}
                  tickFormatter={defaultXFormatter}
                  className="text-xs fill-muted-foreground"
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={60}
                  tickFormatter={yFormatter || formatCompact}
                  className="text-xs fill-muted-foreground"
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(val) => defaultXFormatter(String(val))}
                      formatter={(value, name, item) => (
                        <div className="flex min-w-[130px] items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="size-2 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="text-muted-foreground">
                              {chartConfig[name as string]?.label || name}
                            </span>
                          </div>
                          <span className="font-semibold tabular-nums">
                            ৳{Number(value).toLocaleString()}
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                {metrics.map((m) => {
                  if (!activeMetrics.includes(m.key)) return null
                  return (
                    <Line
                      key={m.key}
                      dataKey={m.key}
                      type="monotone"
                      stroke={m.color}
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{
                        r: 5,
                        fill: m.color,
                        strokeWidth: 2,
                        stroke: "hsl(var(--background))",
                      }}
                    />
                  )
                })}
              </LineChart>
            ) : (
              <AreaChart data={data} margin={{ left: 4, right: 12, top: 8, bottom: 0 }}>
                <defs>
                  {metrics.map((m) => (
                    <linearGradient key={m.key} id={`clean-area-${m.key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={m.color} stopOpacity={0.2} />
                      <stop offset="95%" stopColor={m.color} stopOpacity={0.0} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey={dataKey}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                  minTickGap={28}
                  tickFormatter={defaultXFormatter}
                  className="text-xs fill-muted-foreground"
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={60}
                  tickFormatter={yFormatter || formatCompact}
                  className="text-xs fill-muted-foreground"
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(val) => defaultXFormatter(String(val))}
                    />
                  }
                />
                {metrics.map((m) => {
                  if (!activeMetrics.includes(m.key)) return null
                  return (
                    <Area
                      key={m.key}
                      dataKey={m.key}
                      type="monotone"
                      stroke={m.color}
                      fill={`url(#clean-area-${m.key})`}
                      strokeWidth={2}
                    />
                  )
                })}
              </AreaChart>
            )}
          </ChartContainer>
        ) : (
          <div className="flex h-[280px] items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">
            No chart data available for this range.
          </div>
        )}
      </CardContent>
    </Card>
  )
}
