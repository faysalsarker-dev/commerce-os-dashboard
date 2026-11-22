import { Label, PolarGrid, PolarRadiusAxis, RadialBar, RadialBarChart } from "recharts"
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

export interface RadialSeries {
  name: string
  value: number
  fill: string
}

export interface RadialChartCardProps extends BaseChartCardProps {
  data: RadialSeries[]
  chartHeight?: number
  /** Show center label (single-series gauge mode) */
  centerLabel?: string
  centerSubLabel?: string
  /** Inner radius */
  innerRadius?: number
  /** Outer radius */
  outerRadius?: number
  /** Start angle (default 90 = top) */
  startAngle?: number
  /** End angle (default -270 = full circle clockwise) */
  endAngle?: number
  /** Show polar grid lines */
  showGrid?: boolean
}

export function RadialChartCard({
  title,
  description,
  data,
  chartHeight = 260,
  footer,
  badge,
  className,
  centerLabel,
  centerSubLabel,
  innerRadius = 60,
  outerRadius = 110,
  startAngle = 90,
  endAngle = -270,
  showGrid = false,
}: RadialChartCardProps) {
  const config: ChartConfig = Object.fromEntries(
    data.map(d => [d.name, { label: d.name, color: d.fill }])
  )

  const isSingleGauge = data.length === 1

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
        <ChartContainer config={config} className="w-full" style={{ height: chartHeight }}>
          <RadialBarChart
            data={data}
            innerRadius={innerRadius}
            outerRadius={outerRadius}
            startAngle={startAngle}
            endAngle={endAngle}
          >
            {showGrid && <PolarGrid gridType="circle" stroke="hsl(var(--border))" />}
            <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
            <RadialBar
              dataKey="value"
              background={{ fill: "hsl(var(--muted))" }}
              cornerRadius={isSingleGauge ? 0 : 6}
            />
            {isSingleGauge && (centerLabel || centerSubLabel) && (
              <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
                <Label
                  content={({ viewBox }) => {
                    if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                      const cx = viewBox.cx ?? 0
                      const cy = viewBox.cy ?? 0
                      return (
                        <text textAnchor="middle" dominantBaseline="middle">
                          {centerLabel && (
                            <tspan x={cx} y={cy - (centerSubLabel ? 10 : 0)} className="fill-foreground text-2xl font-bold">
                              {centerLabel}
                            </tspan>
                          )}
                          {centerSubLabel && (
                            <tspan x={cx} y={cy + 14} className="fill-muted-foreground text-xs">
                              {centerSubLabel}
                            </tspan>
                          )}
                        </text>
                      )
                    }
                  }}
                />
              </PolarRadiusAxis>
            )}
          </RadialBarChart>
        </ChartContainer>

        {/* Multi-series legend */}
        {data.length > 1 && (
          <div className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2">
            {data.map((item, i) => (
              <div key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="size-2.5 rounded-full" style={{ background: item.fill }} />
                {item.name}
                <span className="font-semibold text-foreground tabular-nums">{item.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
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
