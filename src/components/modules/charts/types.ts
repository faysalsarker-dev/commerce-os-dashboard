import type { LucideIcon } from "lucide-react"
import type { ChartConfig } from "@/components/ui/chart"

// ─── Shared data shapes ───────────────────────────────────────────────────────

export interface ChartDataPoint {
  [key: string]: string | number
}

export interface SeriesConfig {
  key: string
  label: string
  color: string
}

export interface ChartFooterStat {
  label: string
  value: string | number
  trend?: { value: string; up: boolean }
}

// ─── Shared card prop contracts ───────────────────────────────────────────────

export interface BaseChartCardProps {
  /** Card header title (optional) */
  title?: string
  /** Card header description (optional) */
  description?: string
  /** Height of the chart area in px (default 240) */
  chartHeight?: number
  /** Optional footer stats row */
  footer?: ChartFooterStat[]
  /** Thin badge shown next to title */
  badge?: string
  /** className applied to the outer Card */
  className?: string
}

export interface AxisConfig {
  /** Key from data to use on X axis */
  dataKey: string
  /** Whether to hide X axis (default false) */
  hideXAxis?: boolean
  /** Whether to hide Y axis (default false) */
  hideYAxis?: boolean
  /** Whether to hide cartesian grid (default false) */
  hideGrid?: boolean
  /** Custom tick formatter for X axis */
  xFormatter?: (value: string) => string
  /** Custom tick formatter for Y axis */
  yFormatter?: (value: number) => string
}

// Re-export ChartConfig for convenience
export type { ChartConfig, LucideIcon }
