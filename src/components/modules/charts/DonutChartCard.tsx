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
import { TrendingUp, TrendingDown } from "lucide-react"
import { cn } from "@/lib/utils"
import type { BaseChartCardProps } from "./types"

export interface DonutSlice {
  label: string
  value: number
  color: string
  sublabel?: string
}

export interface DonutChartCardProps extends BaseChartCardProps {
  data: DonutSlice[]
  chartHeight?: number
  /** Text shown in the center hole */
  centerLabel?: string
  /** Sub-text shown below center label */
  centerSubLabel?: string
  /** Inner radius (default 60) */
  innerRadius?: number
  /** Outer radius (default 90) */
  outerRadius?: number
  paddingAngle?: number
  showLegend?: boolean
}

export function DonutChartCard({
  title,
  description,
  data,
  chartHeight = 260,
  footer,
  badge,
  className,
  centerLabel,
  centerSubLabel,
  innerRadius = 62,
  outerRadius = 92,
  paddingAngle = 4,
  showLegend = true,
}: DonutChartCardProps) {
  const config: ChartConfig = Object.fromEntries(
    data.map(d => [d.label, { label: d.label, color: d.color }])
  )

  const totalValue = data.reduce((s, d) => s + d.value, 0)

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

      <CardContent className="pb-2">
        <div className={cn("flex flex-col items-center gap-4", showLegend ? "md:flex-row md:items-center" : "")}>
          <ChartContainer config={config} className="w-full max-w-[260px] shrink-0" style={{ height: chartHeight }}>
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent nameKey="label" hideLabel />} />
              <Pie
                data={data}
                dataKey="value"
                nameKey="label"
                innerRadius={innerRadius}
                outerRadius={outerRadius}
                paddingAngle={paddingAngle}
                strokeWidth={0}
              >
                {data.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
                {(centerLabel || centerSubLabel) && (
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        const cx = viewBox.cx ?? 0
                        const cy = viewBox.cy ?? 0
                        return (
                          <text textAnchor="middle" dominantBaseline="middle">
                            {centerLabel && (
                              <tspan x={cx} y={cy - (centerSubLabel ? 10 : 0)} className="fill-foreground text-xl font-bold">
                                {centerLabel}
                              </tspan>
                            )}
                            {centerSubLabel && (
                              <tspan x={cx} y={cy + 12} className="fill-muted-foreground text-xs">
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

          {showLegend && data.length > 0 && (
            <div className="flex flex-1 flex-col gap-2.5 text-sm">
              {data.map((item, i) => {
                const pct = totalValue > 0 ? ((item.value / totalValue) * 100).toFixed(1) : "0"
                return (
                  <div key={i} className="flex items-center gap-3">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: item.color }} />
                    <div className="flex flex-1 items-center justify-between gap-2 min-w-0">
                      <div className="min-w-0">
                        <p className="truncate font-medium leading-tight">{item.label}</p>
                        {item.sublabel && (
                          <p className="text-xs text-muted-foreground">{item.sublabel}</p>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-semibold tabular-nums">{item.value.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">{pct}%</p>
                      </div>
                    </div>
                  </div>
                )
              })}
              <div className="mt-1 flex items-center justify-between border-t pt-2 text-sm font-semibold">
                <span className="text-muted-foreground">Total</span>
                <span>{totalValue.toLocaleString()}</span>
              </div>
            </div>
          )}
        </div>
      </CardContent>

      {footer && footer.length > 0 && (
        <CardFooter className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm">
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
