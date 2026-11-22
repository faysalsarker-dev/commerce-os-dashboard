import { Cell, Pie, PieChart } from "recharts"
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

export interface PieSlice {
  label: string
  value: number
  color: string
  /** Sub-label shown in legend (e.g. percentage) */
  sublabel?: string
}

export interface PieChartCardProps extends BaseChartCardProps {
  data: PieSlice[]
  chartHeight?: number
  /** Show legend sidebar (default true) */
  showLegend?: boolean
  /** Outer radius in px (default 100) */
  outerRadius?: number
  /** Padding between slices */
  paddingAngle?: number
}

export function PieChartCard({
  title,
  description,
  data,
  chartHeight = 260,
  footer,
  badge,
  className,
  showLegend = true,
  outerRadius = 100,
  paddingAngle = 3,
}: PieChartCardProps) {
  const config: ChartConfig = Object.fromEntries(
    data.map(d => [d.label, { label: d.label, color: d.color }])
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

      <CardContent className="pb-2">
        <div className={cn("grid items-center gap-4", showLegend && data.length > 0 ? "md:grid-cols-[1fr_auto]" : "")}>
          <ChartContainer config={config} className="w-full" style={{ height: chartHeight }}>
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent nameKey="label" hideLabel />} />
              <Pie
                data={data}
                dataKey="value"
                nameKey="label"
                outerRadius={outerRadius}
                paddingAngle={paddingAngle}
                strokeWidth={0}
              >
                {data.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>

          {showLegend && data.length > 0 && (
            <div className="flex min-w-[160px] flex-col gap-2.5">
              {data.map((item, i) => (
                <div key={i} className="flex items-start justify-between gap-3 text-sm">
                  <div className="flex min-w-0 items-start gap-2">
                    <span className="mt-1 size-2.5 shrink-0 rounded-full" style={{ background: item.color }} />
                    <div className="min-w-0">
                      <p className="truncate font-medium leading-tight">{item.label}</p>
                      {item.sublabel && (
                        <p className="text-xs text-muted-foreground">{item.sublabel}</p>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums">{item.value.toLocaleString()}</span>
                </div>
              ))}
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
