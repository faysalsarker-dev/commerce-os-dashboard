import type { LucideIcon } from "lucide-react"
import { TrendingDown, TrendingUp } from "lucide-react"
import { Area, AreaChart, ResponsiveContainer } from "recharts"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export type StatCardTone =
  | "primary"
  | "blue"
  | "emerald"
  | "amber"
  | "rose"
  | "violet"
  | "cyan"
  | "slate"

const TONE_STYLES: Record<
  StatCardTone,
  {
    iconBg: string
    iconColor: string
    sparkColor: string
  }
> = {
  primary: {
    iconBg: "bg-primary/10",
    iconColor: "text-primary",
    sparkColor: "var(--color-primary, #3b82f6)",
  },
  blue: {
    iconBg: "bg-primary/10",
    iconColor: "text-primary",
    sparkColor: "#3b82f6",
  },
  emerald: {
    iconBg: "bg-emerald-500/10",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    sparkColor: "#10b981",
  },
  amber: {
    iconBg: "bg-amber-500/10",
    iconColor: "text-amber-600 dark:text-amber-400",
    sparkColor: "#f59e0b",
  },
  rose: {
    iconBg: "bg-destructive/10",
    iconColor: "text-destructive",
    sparkColor: "#ef4444",
  },
  violet: {
    iconBg: "bg-violet-500/10",
    iconColor: "text-violet-600 dark:text-violet-400",
    sparkColor: "#8b5cf6",
  },
  cyan: {
    iconBg: "bg-cyan-500/10",
    iconColor: "text-cyan-600 dark:text-cyan-400",
    sparkColor: "#06b6d4",
  },
  slate: {
    iconBg: "bg-muted",
    iconColor: "text-muted-foreground",
    sparkColor: "hsl(var(--muted-foreground))",
  },
}

export interface StatCardProps {
  title: string
  value: string
  description?: string
  icon: LucideIcon
  tone?: StatCardTone
  /** Trend badge */
  trend?: { value: string; up: boolean; label?: string }
  /** Mini sparkline data (array of numbers) */
  sparkline?: number[]
  className?: string
  /** Attention ring for warning state */
  attention?: boolean
}

export function StatCard({
  title,
  value,
  description,
  icon: Icon,
  tone = "primary",
  trend,
  sparkline,
  className,
  attention = false,
}: StatCardProps) {
  const t = TONE_STYLES[tone]

  return (
    <Card
      className={cn(
        "rounded-2xl border border-border/60 bg-card shadow-xs transition-all hover:border-border",
        attention && "ring-1 ring-destructive/40 border-destructive/40",
        className
      )}
    >
      <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="mt-2 truncate text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {value}
          </p>
          {description && (
            <p className="mt-1 truncate text-xs text-muted-foreground">{description}</p>
          )}

          {trend && (
            <div className="mt-2.5 flex items-center gap-1.5">
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums",
                  trend.up
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-destructive/10 text-destructive"
                )}
              >
                {trend.up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                {trend.value}
              </span>
              {trend.label && (
                <span className="text-[11px] text-muted-foreground">{trend.label}</span>
              )}
            </div>
          )}

          {sparkline && sparkline.length > 1 && (
            <div className="mt-2.5 h-8 w-28 opacity-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={sparkline.map((v) => ({ v }))}
                  margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
                >
                  <defs>
                    <linearGradient id={`spark-grad-${tone}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={t.sparkColor} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={t.sparkColor} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <Area
                    dataKey="v"
                    type="monotone"
                    stroke={t.sparkColor}
                    fill={`url(#spark-grad-${tone})`}
                    strokeWidth={1.75}
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-xl",
            t.iconBg,
            t.iconColor
          )}
        >
          <Icon className="size-5" />
        </span>
      </CardContent>
    </Card>
  )
}

/** Compact horizontal mini-stat strip card */
export interface MiniStatCardProps {
  label: string
  value: string
  icon: LucideIcon
  tone?: StatCardTone
  attention?: boolean
  className?: string
}

export function MiniStatCard({
  label,
  value,
  icon: Icon,
  tone = "primary",
  attention = false,
  className,
}: MiniStatCardProps) {
  const t = TONE_STYLES[tone]

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl border border-border/60 bg-card px-3.5 py-3 shadow-xs",
        attention && "ring-1 ring-destructive/40 border-destructive/40",
        className
      )}
    >
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", t.iconBg, t.iconColor)}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-semibold text-foreground tabular-nums">{value}</p>
      </div>
    </div>
  )
}
