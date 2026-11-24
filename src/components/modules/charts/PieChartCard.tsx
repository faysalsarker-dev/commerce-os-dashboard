import React, { useMemo, useState } from "react"
import { Cell, Label, Pie, PieChart } from "recharts"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, Calendar as CalendarIcon, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import type { BaseChartCardProps } from "./types"

export interface PieSlice {
  label: string
  value: number
  color: string
  /** Sub-label shown in legend (e.g. percentage or detail) */
  sublabel?: string
  /** Optional key identifier */
  key?: string
}

export type PieChartSortOption =
  | "default"
  | "highest"
  | "lowest"
  | "alphabetical"
  | "this_month"
  | "last_30"
  | "last_90"
  | "1y"
  | "custom"

export interface PieChartCardProps extends BaseChartCardProps {
  data: PieSlice[]
  chartHeight?: number
  /** Show legend sidebar (default true) */
  showLegend?: boolean
  /** Outer radius in px (default 88) */
  outerRadius?: number
  /** Inner radius in px (default 56, set to 0 for solid pie) */
  innerRadius?: number
  /** Padding angle between slices (default 4) */
  paddingAngle?: number
  /** Corner radius for rounded slice edges (default 6) */
  cornerRadius?: number
  /** Label shown in the center hole when innerRadius > 0 */
  centerLabel?: string | number
  /** Sub-text shown below center label */
  centerSubLabel?: string
  /** Custom formatter for values in tooltip and legend */
  valueFormatter?: (value: number) => string
  /** Total summary label (e.g. "Total Sales", "Total Collected") */
  totalLabel?: string
  /** Custom total value string (defaults to formatted sum of slice values) */
  totalValue?: string
  /** Custom header actions */
  headerActions?: React.ReactNode
  /** Hide card header */
  hideHeader?: boolean
  /** Enable sorting/timeframe dropdown (default true) */
  showFilter?: boolean
  /** Initial selected sort/period option */
  defaultSort?: PieChartSortOption
  /** Callback fired when sort option or date range changes */
  onSortChange?: (
    option: PieChartSortOption,
    customRange?: { dateFrom: string; dateTo: string }
  ) => void
}

export function PieChartCard({
  title,
  description,
  data,
  chartHeight = 230,
  footer,
  badge,
  className,
  showLegend = true,
  innerRadius = 58,
  outerRadius = 90,
  paddingAngle = 4,
  cornerRadius = 6,
  centerLabel,
  centerSubLabel,
  valueFormatter,
  totalLabel,
  totalValue,
  headerActions,
  hideHeader = false,
  showFilter = true,
  defaultSort = "default",
  onSortChange,
}: PieChartCardProps) {
  const [selectedSort, setSelectedSort] = useState<PieChartSortOption>(defaultSort)
  const [customFrom, setCustomFrom] = useState("")
  const [customTo, setCustomTo] = useState("")
  const [showCustomRange, setShowCustomRange] = useState(false)

  const handleSortChange = (value: PieChartSortOption | null) => {
    if (!value) return
    setSelectedSort(value)
    if (value === "custom") {
      setShowCustomRange(true)
    } else {
      setShowCustomRange(false)
      onSortChange?.(value)
    }
  }

  const handleApplyCustom = () => {
    if (customFrom && customTo) {
      onSortChange?.("custom", { dateFrom: customFrom, dateTo: customTo })
    }
  }

  // Sorted data based on selected option (if local sorting applied)
  const processedData = useMemo(() => {
    const list = [...data]
    if (selectedSort === "highest") {
      return list.sort((a, b) => b.value - a.value)
    }
    if (selectedSort === "lowest") {
      return list.sort((a, b) => a.value - b.value)
    }
    if (selectedSort === "alphabetical") {
      return list.sort((a, b) => a.label.localeCompare(b.label))
    }
    return list
  }, [data, selectedSort])

  const config: ChartConfig = useMemo(
    () =>
      Object.fromEntries(
        processedData.map((d) => [d.label, { label: d.label, color: d.color }])
      ),
    [processedData]
  )

  const sumValue = useMemo(
    () =>
      processedData.reduce(
        (acc, d) => acc + (Number.isFinite(d.value) ? d.value : 0),
        0
      ),
    [processedData]
  )

  const displayTotal =
    totalValue ??
    (valueFormatter ? valueFormatter(sumValue) : sumValue.toLocaleString())

  const formatVal = (v: number) =>
    valueFormatter ? valueFormatter(v) : v.toLocaleString()

  return (
    <Card className={cn("flex flex-col rounded-2xl border-border/70 shadow-sm", className)}>
      {!hideHeader && (title || headerActions || showFilter) && (
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {title && <CardTitle className="text-base font-semibold">{title}</CardTitle>}
                {badge && (
                  <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                    {badge}
                  </span>
                )}
              </div>
              {description && (
                <CardDescription className="text-xs">{description}</CardDescription>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {showFilter && (
                <Select value={selectedSort} onValueChange={handleSortChange}>
                  <SelectTrigger className="h-8 min-w-[130px] rounded-lg border-border/70 bg-muted/30 text-xs font-medium">
                    <SelectValue placeholder="Sort / Filter" />
                  </SelectTrigger>
                  <SelectContent align="end" className="text-xs">
                    <SelectItem value="default">Default</SelectItem>
                    <SelectItem value="highest">Highest Amount</SelectItem>
                    <SelectItem value="lowest">Lowest Amount</SelectItem>
                    <SelectItem value="alphabetical">A–Z Name</SelectItem>
                    <SelectItem value="this_month">This Month</SelectItem>
                    <SelectItem value="last_30">Last 30 Days</SelectItem>
                    <SelectItem value="last_90">Last 90 Days</SelectItem>
                    <SelectItem value="1y">Last 1 Year</SelectItem>
                    <SelectItem value="custom">Custom Date Range</SelectItem>
                  </SelectContent>
                </Select>
              )}
              {headerActions}
            </div>
          </div>

          {/* Custom Date Range Picker Sub-bar */}
          {showCustomRange && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-border/80 bg-muted/20 p-2 text-xs">
              <CalendarIcon className="size-3.5 text-muted-foreground" />
              <span className="font-medium text-muted-foreground">Range:</span>
              <Input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="h-7 w-32 rounded-md bg-background text-xs"
              />
              <span className="text-muted-foreground">to</span>
              <Input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="h-7 w-32 rounded-md bg-background text-xs"
              />
              <Button
                size="sm"
                onClick={handleApplyCustom}
                disabled={!customFrom || !customTo}
                className="h-7 gap-1 px-2.5 text-xs"
              >
                <Check className="size-3" />
                Apply
              </Button>
            </div>
          )}
        </CardHeader>
      )}

      <CardContent className="flex-1 pt-1">
        {processedData.length === 0 ? (
          <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed text-xs text-muted-foreground">
            No breakdown data available
          </div>
        ) : (
          <div
            className={cn(
              "grid items-center gap-6",
              showLegend
                ? "grid-cols-1 md:grid-cols-[1.1fr_1fr] lg:grid-cols-[1fr_230px]"
                : "grid-cols-1"
            )}
          >
            {/* Chart Container - Centered and fully responsive */}
            <div className="flex w-full items-center justify-center">
              <ChartContainer
                config={config}
                className="mx-auto aspect-square w-full max-w-[250px]"
                style={{ height: chartHeight }}
              >
                <PieChart>
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        nameKey="label"
                        formatter={(val, name, item) => (
                          <div className="flex min-w-[130px] items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-1.5 truncate">
                              <span
                                className="size-2 shrink-0 rounded-full"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="truncate text-muted-foreground">{name}</span>
                            </div>
                            <span className="shrink-0 font-semibold tabular-nums">
                              {typeof val === "number" ? formatVal(val) : String(val)}
                            </span>
                          </div>
                        )}
                      />
                    }
                  />
                  <Pie
                    data={processedData}
                    dataKey="value"
                    nameKey="label"
                    innerRadius={innerRadius}
                    outerRadius={outerRadius}
                    paddingAngle={paddingAngle}
                    cornerRadius={cornerRadius}
                    strokeWidth={0}
                  >
                    {processedData.map((entry, i) => (
                      <Cell key={entry.key ?? i} fill={entry.color} />
                    ))}
                    {(centerLabel !== undefined || centerSubLabel !== undefined) && (
                      <Label
                        content={({ viewBox }) => {
                          if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                            const cx = viewBox.cx ?? 0
                            const cy = viewBox.cy ?? 0
                            return (
                              <text
                                x={cx}
                                y={cy}
                                textAnchor="middle"
                                dominantBaseline="middle"
                              >
                                {centerLabel !== undefined && (
                                  <tspan
                                    x={cx}
                                    y={cy - (centerSubLabel ? 8 : 0)}
                                    className="fill-foreground text-base font-bold tracking-tight"
                                  >
                                    {centerLabel}
                                  </tspan>
                                )}
                                {centerSubLabel && (
                                  <tspan
                                    x={cx}
                                    y={cy + 11}
                                    className="fill-muted-foreground text-[11px] font-medium"
                                  >
                                    {centerSubLabel}
                                  </tspan>
                                )}
                              </text>
                            )
                          }
                        }}
                      />
                    )}
                  </Pie>
                </PieChart>
              </ChartContainer>
            </div>

            {/* Side List with Progress Bar, Name, and Amount */}
            {showLegend && (
              <div className="flex flex-col justify-center space-y-3">
                <div className="max-h-[260px] space-y-2.5 overflow-y-auto pr-1">
                  {processedData.map((item, i) => {
                    const pct = sumValue > 0 ? (item.value / sumValue) * 100 : 0
                    return (
                      <div
                        key={item.key ?? i}
                        className="group flex flex-col gap-1 rounded-lg p-1.5 transition-colors hover:bg-muted/30 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="size-2.5 shrink-0 rounded-full shadow-xs"
                              style={{ backgroundColor: item.color }}
                            />
                            <span
                              className="truncate font-medium text-foreground"
                              title={item.label}
                            >
                              {item.label}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-semibold tabular-nums text-foreground">
                              {formatVal(item.value)}
                            </span>
                            <span className="text-[10px] tabular-nums text-muted-foreground">
                              ({pct.toFixed(1)}%)
                            </span>
                          </div>
                        </div>

                        {/* Visual Progress Bar */}
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted/50">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.min(100, Math.max(pct, 2))}%`,
                              backgroundColor: item.color,
                            }}
                          />
                        </div>

                        {item.sublabel && (
                          <div className="text-[10px] text-muted-foreground pl-4.5">
                            {item.sublabel}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>

                {/* Total Summary Row */}
                {totalLabel && (
                  <div className="flex items-center justify-between border-t border-border/70 pt-2.5 text-xs">
                    <span className="font-medium text-muted-foreground">{totalLabel}</span>
                    <span className="font-bold tabular-nums text-foreground">
                      {displayTotal}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>

      {footer && footer.length > 0 && (
        <CardFooter className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border/50 pt-3 text-xs">
          {footer.map((stat, i) => (
            <div key={i} className="flex flex-col gap-0.5">
              <span className="text-[11px] text-muted-foreground">{stat.label}</span>
              <div className="flex items-center gap-1 font-semibold tabular-nums">
                {stat.value}
                {stat.trend && (
                  <span
                    className={cn(
                      "flex items-center gap-0.5 font-medium",
                      stat.trend.up
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    )}
                  >
                    {stat.trend.up ? (
                      <TrendingUp className="size-3" />
                    ) : (
                      <TrendingDown className="size-3" />
                    )}
                    {stat.trend.value}
                  </span>
                )}
              </div>
            </div>
          ))}
        </CardFooter>
      )}
    </Card>
  )
}
