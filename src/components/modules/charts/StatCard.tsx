import { useId } from "react"
import type { LucideIcon } from "lucide-react"
import { TrendingDown, TrendingUp } from "lucide-react"
import { Area, AreaChart, ResponsiveContainer } from "recharts"
import { Card } from "@/components/ui/card"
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

interface ToneStyle {
  iconBg: string
  iconColor: string
  iconBorder: string
  accentLine: string
  glowBg: string
  sparkColor: string
  progressBar: string
  badgeBg: string
  badgeText: string
  badgeBorder: string
}

const TONE_STYLES: Record<StatCardTone, ToneStyle> = {
  primary: {
    iconBg: "bg-blue-500/10 dark:bg-blue-500/15",
    iconColor: "text-blue-600 dark:text-blue-400",
    iconBorder: "border-blue-500/20",
    accentLine: "from-blue-500/0 via-blue-500 to-blue-500/0",
    glowBg: "bg-blue-500",
    sparkColor: "#3b82f6",
    progressBar: "bg-blue-500",
    badgeBg: "bg-blue-500/10",
    badgeText: "text-blue-600 dark:text-blue-400",
    badgeBorder: "border-blue-500/20",
  },
  blue: {
    iconBg: "bg-blue-500/10 dark:bg-blue-500/15",
    iconColor: "text-blue-600 dark:text-blue-400",
    iconBorder: "border-blue-500/20",
    accentLine: "from-blue-500/0 via-blue-500 to-blue-500/0",
    glowBg: "bg-blue-500",
    sparkColor: "#3b82f6",
    progressBar: "bg-blue-500",
    badgeBg: "bg-blue-500/10",
    badgeText: "text-blue-600 dark:text-blue-400",
    badgeBorder: "border-blue-500/20",
  },
  emerald: {
    iconBg: "bg-emerald-500/10 dark:bg-emerald-500/15",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    iconBorder: "border-emerald-500/20",
    accentLine: "from-emerald-500/0 via-emerald-500 to-emerald-500/0",
    glowBg: "bg-emerald-500",
    sparkColor: "#10b981",
    progressBar: "bg-emerald-500",
    badgeBg: "bg-emerald-500/10",
    badgeText: "text-emerald-600 dark:text-emerald-400",
    badgeBorder: "border-emerald-500/20",
  },
  amber: {
    iconBg: "bg-amber-500/10 dark:bg-amber-500/15",
    iconColor: "text-amber-600 dark:text-amber-400",
    iconBorder: "border-amber-500/20",
    accentLine: "from-amber-500/0 via-amber-500 to-amber-500/0",
    glowBg: "bg-amber-500",
    sparkColor: "#f59e0b",
    progressBar: "bg-amber-500",
    badgeBg: "bg-amber-500/10",
    badgeText: "text-amber-600 dark:text-amber-400",
    badgeBorder: "border-amber-500/20",
  },
  rose: {
    iconBg: "bg-rose-500/10 dark:bg-rose-500/15",
    iconColor: "text-rose-600 dark:text-rose-400",
    iconBorder: "border-rose-500/20",
    accentLine: "from-rose-500/0 via-rose-500 to-rose-500/0",
    glowBg: "bg-rose-500",
    sparkColor: "#ef4444",
    progressBar: "bg-rose-500",
    badgeBg: "bg-rose-500/10",
    badgeText: "text-rose-600 dark:text-rose-400",
    badgeBorder: "border-rose-500/20",
  },
  violet: {
    iconBg: "bg-violet-500/10 dark:bg-violet-500/15",
    iconColor: "text-violet-600 dark:text-violet-400",
    iconBorder: "border-violet-500/20",
    accentLine: "from-violet-500/0 via-violet-500 to-violet-500/0",
    glowBg: "bg-violet-500",
    sparkColor: "#8b5cf6",
    progressBar: "bg-violet-500",
    badgeBg: "bg-violet-500/10",
    badgeText: "text-violet-600 dark:text-violet-400",
    badgeBorder: "border-violet-500/20",
  },
  cyan: {
    iconBg: "bg-cyan-500/10 dark:bg-cyan-500/15",
    iconColor: "text-cyan-600 dark:text-cyan-400",
    iconBorder: "border-cyan-500/20",
    accentLine: "from-cyan-500/0 via-cyan-500 to-cyan-500/0",
    glowBg: "bg-cyan-500",
    sparkColor: "#06b6d4",
    progressBar: "bg-cyan-500",
    badgeBg: "bg-cyan-500/10",
    badgeText: "text-cyan-600 dark:text-cyan-400",
    badgeBorder: "border-cyan-500/20",
  },
  slate: {
    iconBg: "bg-muted",
    iconColor: "text-muted-foreground",
    iconBorder: "border-border",
    accentLine: "from-muted-foreground/0 via-muted-foreground/40 to-muted-foreground/0",
    glowBg: "bg-muted-foreground",
    sparkColor: "hsl(var(--muted-foreground))",
    progressBar: "bg-muted-foreground",
    badgeBg: "bg-muted",
    badgeText: "text-muted-foreground",
    badgeBorder: "border-border",
  },
}

export interface StatCardProps {
  /** Metric label / header */
  title: string
  /** Primary metric value */
  value: string | number
  /** Contextual description / secondary label */
  description?: string
  /** Leading icon representing metric */
  icon: LucideIcon
  /** Color theme tone */
  tone?: StatCardTone
  /** Trend badge */
  trend?: { value: string; up: boolean; label?: string }
  /** Mini sparkline data (array of numbers) */
  sparkline?: number[]
  /** Optional container class */
  className?: string
  /** Attention ring for warning/critical state */
  attention?: boolean
  /** Small inventory category badge text (e.g. "AOV", "Live", "Stock", "Alert") */
  badge?: string
  /** Whether to show a live pulsing beacon indicator */
  live?: boolean
  /** Optional inventory progress meter (e.g., target completion or stock level) */
  progress?: { value: number; max?: number; label?: string }
  /** Optional secondary metrics list */
  subStats?: { label: string; value: string | number }[]
  /** Click handler if card is actionable */
  onClick?: () => void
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
  badge,
  live = false,
  progress,
  subStats,
  onClick,
}: StatCardProps) {
  const t = TONE_STYLES[tone]
  const rawId = useId()
  const sparkId = rawId.replace(/[^a-zA-Z0-9_-]/g, "")

  return (
    <Card
      onClick={onClick}
      className={cn(
        "group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border/70 bg-card p-5 shadow-xs transition-all duration-200 hover:shadow-md hover:border-border",
        attention && "border-destructive/50 ring-1 ring-destructive/30 bg-destructive/[0.02]",
        onClick && "cursor-pointer",
        className
      )}
    >
      {/* ── Top Accent Line (Hardware / Industrial Precision Vibe) ── */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r opacity-60 transition-opacity duration-300 group-hover:opacity-100",
          t.accentLine
        )}
      />

      {/* ── Subtle Ambient Glow in Top Right Corner ── */}
      <div
        className={cn(
          "pointer-events-none absolute -right-6 -top-6 size-24 rounded-full blur-2xl opacity-10 transition-opacity duration-300 group-hover:opacity-20",
          t.glowBg
        )}
      />

      {/* ── Top Section: Title, Badges & Icon ── */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">
                {title}
              </span>
              {live && (
                <span className="relative flex size-2 items-center justify-center">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                </span>
              )}
              {badge && (
                <span
                  className={cn(
                    "inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold border tabular-nums",
                    t.badgeBg,
                    t.badgeText,
                    t.badgeBorder
                  )}
                >
                  {badge}
                </span>
              )}
            </div>

            {/* Metric Value */}
            <div className="pt-1">
              <p className="truncate text-2xl sm:text-3xl font-bold tracking-tight text-foreground tabular-nums">
                {value}
              </p>
            </div>
          </div>

          {/* Dual-layer Tactile Icon Badge */}
          <div
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl border shadow-xs transition-transform duration-200 group-hover:scale-105",
              t.iconBg,
              t.iconBorder,
              t.iconColor
            )}
          >
            <Icon className="size-5" />
          </div>
        </div>

        {/* Description / Subtitle */}
        {description && (
          <p className="mt-1 truncate text-xs font-medium text-muted-foreground">
            {description}
          </p>
        )}
      </div>

      {/* ── Bottom Section: Trends & Sparkline ── */}
      {(trend || (sparkline && sparkline.length > 1)) && (
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/40 pt-2.5">
          {trend ? (
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums border shrink-0",
                  trend.up
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                    : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                )}
              >
                {trend.up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                {trend.value}
              </span>
              {trend.label && (
                <span className="truncate text-[11px] text-muted-foreground">{trend.label}</span>
              )}
            </div>
          ) : (
            <div />
          )}

          {sparkline && sparkline.length > 1 && (
            <div className="h-7 w-24 shrink-0 opacity-80 transition-opacity duration-200 group-hover:opacity-100">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={sparkline.map((v) => ({ v }))}
                  margin={{ top: 2, right: 0, bottom: 2, left: 0 }}
                >
                  <defs>
                    <linearGradient id={`spark-grad-${sparkId}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={t.sparkColor} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={t.sparkColor} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <Area
                    dataKey="v"
                    type="natural"
                    stroke={t.sparkColor}
                    fill={`url(#spark-grad-${sparkId})`}
                    strokeWidth={2}
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* ── Optional Stock Level / Capacity Gauge ── */}
      {progress && (
        <div className="mt-3.5 space-y-1.5 border-t border-border/40 pt-2.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>{progress.label || "Capacity / Fill"}</span>
            <span className="font-semibold text-foreground tabular-nums">
              {Math.round((progress.value / (progress.max || 100)) * 100)}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted/80">
            <div
              className={cn("h-full rounded-full transition-all duration-500", t.progressBar)}
              style={{
                width: `${Math.min(100, Math.max(0, (progress.value / (progress.max || 100)) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* ── Optional Sub-Stats Chips ── */}
      {subStats && subStats.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/40 pt-2 text-[11px] text-muted-foreground">
          {subStats.map((s, idx) => (
            <div key={idx} className="flex items-center gap-1">
              <span>{s.label}:</span>
              <span className="font-semibold text-foreground tabular-nums">{s.value}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

/** Compact horizontal mini-stat strip card with inventory styling */
export interface MiniStatCardProps {
  label: string
  value: string | number
  icon: LucideIcon
  tone?: StatCardTone
  attention?: boolean
  className?: string
  badge?: string
}

export function MiniStatCard({
  label,
  value,
  icon: Icon,
  tone = "primary",
  attention = false,
  className,
  badge,
}: MiniStatCardProps) {
  const t = TONE_STYLES[tone]

  return (
    <div
      className={cn(
        "group relative flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-border/70 bg-card p-3 shadow-xs transition-all hover:border-border",
        attention && "border-destructive/50 ring-1 ring-destructive/30",
        className
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg border shadow-xs transition-transform duration-200 group-hover:scale-105",
            t.iconBg,
            t.iconBorder,
            t.iconColor
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
          <p className="truncate text-base font-bold text-foreground tabular-nums">{value}</p>
        </div>
      </div>
      {badge && (
        <span
          className={cn(
            "rounded-md px-1.5 py-0.5 text-[10px] font-semibold border shrink-0",
            t.badgeBg,
            t.badgeText,
            t.badgeBorder
          )}
        >
          {badge}
        </span>
      )}
    </div>
  )
}
