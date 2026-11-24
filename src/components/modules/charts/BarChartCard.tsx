import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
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

export interface BarChartCardProps extends BaseChartCardProps, AxisConfig {
  data: ChartDataPoint[]
  series: SeriesConfig[]
  /** vertical = category on Y axis (horizontal bars); horizontal = default */
  layout?: "horizontal" | "vertical"
  /** Multi-color bars (one color per bar, single series only) */
  multiColor?: boolean
  /** Show value label on each bar */
  showLabel?: boolean
  /** Corner radius on bars */
  radius?: number
  /** Show legend */
  showLegend?: boolean
  /** When true, renders only the inner chart container without outer Card */
  hideCardWrapper?: boolean
  /** Custom header actions */
  headerActions?: React.ReactNode
  /** Extra top content rendered in the header */
  topContent?: React.ReactNode
  /** Hide the card header completely */
  hideHeader?: boolean
  /** Gap between bars in a category */
  barGap?: number
  /** Category gap percentage or pixels */
  barCategoryGap?: string | number
  /** Maximum bar width in px */
  maxBarSize?: number
}

export function BarChartCard({
  title,
  description,
  data,
  series,
  dataKey,
  chartHeight = 240,
  footer,
  badge,
  className,
  layout = "horizontal",
  multiColor = false,
  showLabel = false,
  radius = 6,
  showLegend = false,
  hideXAxis = false,
  hideYAxis = false,
  hideGrid = false,
  xFormatter,
  yFormatter,
  headerActions,
  topContent,
  hideHeader = false,
  hideCardWrapper = false,
  barGap = 2,
  barCategoryGap = "20%",
  maxBarSize = 28,
}: BarChartCardProps) {
  const config: ChartConfig = Object.fromEntries(
    series.map(s => [s.key, { label: s.label, color: s.color }])
  )

  const isVertical = layout === "vertical"

  const chartElement = (
    <ChartContainer config={config} className="w-full" style={{ height: chartHeight }}>
      <BarChart
        data={data}
        layout={isVertical ? "vertical" : "horizontal"}
        margin={{ left: isVertical ? 8 : 4, right: isVertical ? 20 : 12, top: 8, bottom: 0 }}
        barGap={barGap}
        barCategoryGap={barCategoryGap}
      >
        {!hideGrid && (
          <CartesianGrid
            vertical={isVertical}
            horizontal={!isVertical}
            strokeDasharray="3 3"
            stroke="hsl(var(--border))"
          />
        )}
        {!hideXAxis && !isVertical && (
          <XAxis
            dataKey={dataKey}
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            minTickGap={28}
            tickFormatter={xFormatter}
            className="text-xs fill-muted-foreground"
          />
        )}
        {!hideXAxis && isVertical && (
          <XAxis
            type="number"
            tickLine={false}
            axisLine={false}
            tickFormatter={yFormatter}
            className="text-xs fill-muted-foreground"
          />
        )}
        {!hideYAxis && !isVertical && (
          <YAxis
            tickLine={false}
            axisLine={false}
            width={60}
            tickFormatter={yFormatter}
            className="text-xs fill-muted-foreground"
          />
        )}
        {!hideYAxis && isVertical && (
          <YAxis
            type="category"
            dataKey={dataKey}
            tickLine={false}
            axisLine={false}
            width={110}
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
        {series.map(s => (
          <Bar
            key={s.key}
            dataKey={s.key}
            fill={s.color}
            maxBarSize={maxBarSize}
            radius={isVertical ? [0, radius, radius, 0] : [radius, radius, 0, 0]}
          >
            {multiColor && data.map((_, idx) => (
              <Cell key={idx} fill={s.color} fillOpacity={0.85 - idx * 0.08} />
            ))}
            {showLabel && (
              <LabelList
                dataKey={s.key}
                position={isVertical ? "right" : "top"}
                className="fill-foreground text-[11px] font-medium"
                formatter={(v: number) => (yFormatter ? yFormatter(v) : v)}
              />
            )}
          </Bar>
        ))}
      </BarChart>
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
