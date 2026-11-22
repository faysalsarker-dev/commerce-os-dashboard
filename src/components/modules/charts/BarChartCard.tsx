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
}: BarChartCardProps) {
  const config: ChartConfig = Object.fromEntries(
    series.map(s => [s.key, { label: s.label, color: s.color }])
  )

  const isVertical = layout === "vertical"

  return (
    <Card className={cn("rounded-2xl border-border/70 shadow-sm", className)}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5">
            <CardTitle className="text-base font-semibold">{title}</CardTitle>
            {description && (
              <CardDescription className="text-xs">{description}</CardDescription>
            )}
          </div>
          {badge && (
            <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
              {badge}
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="pb-0">
        <ChartContainer config={config} className="w-full" style={{ height: chartHeight }}>
          <BarChart
            data={data}
            layout={isVertical ? "vertical" : "horizontal"}
            margin={{ left: isVertical ? 8 : 0, right: isVertical ? 20 : 4, top: 8, bottom: 0 }}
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
                tickMargin={8}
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
                width={52}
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
            <ChartTooltip content={<ChartTooltipContent />} />
            {showLegend && <ChartLegend content={<ChartLegendContent />} />}
            {series.map(s => (
              <Bar
                key={s.key}
                dataKey={s.key}
                fill={s.color}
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
                    formatter={(v: number) => yFormatter ? yFormatter(v) : v}
                  />
                )}
              </Bar>
            ))}
          </BarChart>
        </ChartContainer>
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
