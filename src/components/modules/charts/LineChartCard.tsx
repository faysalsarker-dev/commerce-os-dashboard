import {
  CartesianGrid,
  Line,
  LineChart,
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
}: LineChartCardProps) {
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
        <ChartContainer config={config} className="w-full" style={{ height: chartHeight }}>
          <LineChart data={data} margin={{ left: 0, right: 4, top: 8, bottom: 0 }}>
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
                width={52}
                tickFormatter={yFormatter}
                className="text-xs fill-muted-foreground"
              />
            )}
            <ChartTooltip content={<ChartTooltipContent />} />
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
              <Line
                key={s.key}
                dataKey={s.key}
                type="monotone"
                stroke={s.color}
                strokeWidth={2.5}
                dot={showDots ? { r: 3, fill: s.color, strokeWidth: 0 } : false}
                activeDot={{ r: 5, fill: s.color, strokeWidth: 2, stroke: "hsl(var(--background))" }}
              />
            ))}
          </LineChart>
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
