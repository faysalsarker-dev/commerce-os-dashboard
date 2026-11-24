import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts"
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
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { TrendingUp, TrendingDown } from "lucide-react"
import { cn } from "@/lib/utils"
import type { BaseChartCardProps, AxisConfig, ChartDataPoint, SeriesConfig } from "./types"

export interface LineChartCardProps extends BaseChartCardProps, AxisConfig {
  data: ChartDataPoint[]
  series: SeriesConfig[]
  /** Show dots on data points */
  showDots?: boolean
  /** Reference line value (e.g. target/average) */
  referenceLine?: { value: number; label?: string; color?: string }
  /** Show legend */
  showLegend?: boolean
  /** Curve interpolation: "natural" (smooth organic wave like screenshot), "monotone", or "linear" */
  curveType?: "natural" | "monotone" | "linear"
  /** Whether to show the subtle gradient under-fill (default true, matching modern wave area design) */
  showGradient?: boolean
  /** When true, renders only the inner chart container without outer Card */
  hideCardWrapper?: boolean
}

export function LineChartCard({
  title,
  description,
  data,
  series,
  dataKey,
  chartHeight = 240,
  footer,
  badge,
  className,
  showDots = false,
  referenceLine,
  showLegend = false,
  hideXAxis = false,
  hideYAxis = false,
  hideGrid = false,
  xFormatter,
  yFormatter,
  headerActions,
  topContent,
  hideHeader = false,
  curveType = "natural",
  showGradient = true,
  hideCardWrapper = false,
}: LineChartCardProps) {
  const config: ChartConfig = Object.fromEntries(
    series.map(s => [s.key, { label: s.label, color: s.color }])
  )

  const chartElement = (
    <ChartContainer config={config} className="w-full" style={{ height: chartHeight }}>
      <AreaChart data={data} margin={{ left: 0, right: 6, top: 12, bottom: 0 }}>
        <defs>
          {showGradient &&
            series.map((s) => (
              <linearGradient
                key={s.key}
                id={`line-area-grad-${s.key}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={s.color} stopOpacity={0.28} />
                <stop offset="65%" stopColor={s.color} stopOpacity={0.08} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0.0} />
              </linearGradient>
            ))}
        </defs>

        {!hideGrid && (
          <CartesianGrid
            vertical={false}
            stroke="hsl(var(--border))"
            strokeOpacity={0.5}
            strokeDasharray="none"
          />
        )}

        {!hideXAxis && (
          <XAxis
            dataKey={dataKey}
            tickLine={false}
            axisLine={false}
            tickMargin={12}
            minTickGap={24}
            tickFormatter={xFormatter}
            className="text-xs fill-muted-foreground"
          />
        )}

        {!hideYAxis && (
          <YAxis
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={yFormatter}
            className="text-xs fill-muted-foreground"
          />
        )}

        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(val) => (xFormatter ? xFormatter(String(val)) : String(val))}
              formatter={(value, name, item) => (
                <div className="flex min-w-[130px] items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-muted-foreground">
                      {config[name as string]?.label || name}
                    </span>
                  </div>
                  <span className="font-semibold tabular-nums">
                    {yFormatter && typeof value === "number"
                      ? yFormatter(value)
                      : typeof value === "number"
                      ? `৳${value.toLocaleString()}`
                      : String(value)}
                  </span>
                </div>
              )}
            />
          }
        />

        {showLegend && <ChartLegend content={<ChartLegendContent />} />}

        {referenceLine && (
          <ReferenceLine
            y={referenceLine.value}
            stroke={referenceLine.color ?? "hsl(var(--muted-foreground))"}
            strokeDasharray="4 4"
            label={referenceLine.label ? { value: referenceLine.label, position: "right", fontSize: 11 } : undefined}
          />
        )}

        {series.map(s => (
          <Area
            key={s.key}
            dataKey={s.key}
            type={curveType}
            stroke={s.color}
            strokeWidth={2}
            fill={showGradient ? `url(#line-area-grad-${s.key})` : "transparent"}
            dot={showDots ? { r: 3, fill: s.color, strokeWidth: 0 } : false}
            activeDot={{
              r: 5,
              fill: s.color,
              strokeWidth: 2,
              stroke: "hsl(var(--background))",
            }}
          />
        ))}
      </AreaChart>
    </ChartContainer>
  )

  if (hideCardWrapper) {
    return chartElement
  }

  return (
    <Card className={cn("rounded-2xl border-border/70 shadow-sm", className)}>
      {!hideHeader && (title || headerActions || topContent) && (
        <CardHeader className="gap-4 pb-2">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              {title && <CardTitle className="text-base font-semibold">{title}</CardTitle>}
              {description && (
                <CardDescription className="text-xs">{description}</CardDescription>
              )}
            </div>
            <div className="flex items-center gap-2">
              {badge && (
                <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                  {badge}
                </span>
              )}
              {headerActions}
            </div>
          </div>
          {topContent}
        </CardHeader>
      )}

      <CardContent className="pb-0 pt-4">
        {chartElement}
      </CardContent>

      {footer && footer.length > 0 && (
        <CardFooter className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 text-sm">
          {footer.map((stat, i) => (
            <div key={i} className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">{stat.label}</span>
              <div className="flex items-center gap-1 font-semibold tabular-nums">
                {stat.value}
                {stat.trend && (
                  <span className={cn("flex items-center gap-0.5 text-xs font-medium",
                    stat.trend.up ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                  )}>
                    {stat.trend.up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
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
