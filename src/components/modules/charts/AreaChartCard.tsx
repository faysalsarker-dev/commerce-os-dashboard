import {
  Area,
  AreaChart,
  CartesianGrid,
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

export interface AreaChartCardProps extends BaseChartCardProps, AxisConfig {
  data: ChartDataPoint[]
  series: SeriesConfig[]
  /** Fill the area with gradient (default true) */
  gradient?: boolean
  /** Use stacked areas (default false) */
  stacked?: boolean
  /** Use monotone curve (default true) */
  monotone?: boolean
  /** Show legend below chart */
  showLegend?: boolean
}

export function AreaChartCard({
  title,
  description,
  data,
  series,
  dataKey,
  chartHeight = 240,
  footer,
  badge,
  className,
  gradient = true,
  stacked = false,
  monotone = true,
  showLegend = false,
  hideXAxis = false,
  hideYAxis = false,
  hideGrid = false,
  xFormatter,
  yFormatter,
}: AreaChartCardProps) {
  const config: ChartConfig = Object.fromEntries(
    series.map(s => [s.key, { label: s.label, color: s.color }])
  )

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
        <ChartContainer config={config} className={cn("w-full", `h-[${chartHeight}px]`)} style={{ height: chartHeight }}>
          <AreaChart data={data} margin={{ left: 0, right: 4, top: 8, bottom: 0 }}>
            <defs>
              {gradient && series.map(s => (
                <linearGradient key={s.key} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={s.color} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={s.color} stopOpacity={0.0} />
                </linearGradient>
              ))}
            </defs>
            {!hideGrid && (
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="hsl(var(--border))" />
            )}
            {!hideXAxis && (
              <XAxis
                dataKey={dataKey}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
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
            <ChartTooltip content={<ChartTooltipContent />} />
            {showLegend && <ChartLegend content={<ChartLegendContent />} />}
            {series.map(s => (
              <Area
                key={s.key}
                dataKey={s.key}
                type={monotone ? "monotone" : "linear"}
                stroke={s.color}
                fill={gradient ? `url(#grad-${s.key})` : "transparent"}
                strokeWidth={2}
                stackId={stacked ? "stack" : undefined}
              />
            ))}
          </AreaChart>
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
