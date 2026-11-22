import { Award } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

export interface RankListItem {
  /** Rank number (auto-generated if omitted) */
  rank?: number
  /** Primary label */
  label: string
  /** Secondary sub-label (e.g. SKU, category) */
  sublabel?: string
  /** Primary metric value (right aligned) */
  value: string
  /** Secondary value shown below primary */
  subvalue?: string
  /** Progress bar fill percentage (0-100) */
  percentage?: number
  /** Color of the progress bar */
  color?: string
  /** Badge variant */
  badge?: { label: string; variant?: "default" | "secondary" | "destructive" | "outline" }
  /** Avatar/thumbnail URL */
  avatarUrl?: string
}

export interface RankListCardProps {
  title: string
  description?: string
  items: RankListItem[]
  /** Show rank number (default true) */
  showRank?: boolean
  /** Show progress bar (default true) */
  showProgress?: boolean
  /** Show avatar column */
  showAvatar?: boolean
  badge?: string
  className?: string
  /** Max items to display */
  maxItems?: number
  /** Empty state message */
  emptyMessage?: string
  /** Default color for progress bars */
  defaultColor?: string
}

const DEFAULT_COLORS = [
  "#2563eb", "#0f766e", "#d97706", "#7c3aed",
  "#e11d48", "#0891b2", "#059669", "#ea580c",
]

export function RankListCard({
  title,
  description,
  items,
  showRank = true,
  showProgress = true,
  showAvatar = false,
  badge,
  className,
  maxItems,
  emptyMessage = "No data available.",
  defaultColor,
}: RankListCardProps) {
  const displayItems = maxItems ? items.slice(0, maxItems) : items

  return (
    <Card className={cn("rounded-2xl border-border/70 shadow-sm", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Award className="size-4 text-muted-foreground" />
              {title}
            </CardTitle>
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

      <CardContent className="pb-4">
        {displayItems.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{emptyMessage}</p>
        ) : (
          <div className="space-y-1">
            {displayItems.map((item, idx) => {
              const rank = item.rank ?? idx + 1
              const color = item.color ?? defaultColor ?? DEFAULT_COLORS[idx % DEFAULT_COLORS.length]
              return (
                <div
                  key={idx}
                  className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-muted/50"
                >
                  {showRank && (
                    <span className="w-5 shrink-0 text-center text-xs font-bold tabular-nums text-muted-foreground">
                      {rank}
                    </span>
                  )}

                  {showAvatar && (
                    <div className="size-8 shrink-0 overflow-hidden rounded-lg bg-muted">
                      {item.avatarUrl ? (
                        <img src={item.avatarUrl} alt={item.label} className="size-full object-cover" />
                      ) : (
                        <div className="flex size-full items-center justify-center text-xs font-bold text-muted-foreground">
                          {item.label.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium leading-tight">{item.label}</p>
                        {item.sublabel && (
                          <p className="truncate text-xs text-muted-foreground">{item.sublabel}</p>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold tabular-nums">{item.value}</p>
                        {item.subvalue && (
                          <p className="text-xs text-muted-foreground tabular-nums">{item.subvalue}</p>
                        )}
                      </div>
                    </div>

                    {showProgress && item.percentage !== undefined && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className="absolute inset-y-0 left-0 rounded-full transition-all"
                            style={{ width: `${Math.min(100, item.percentage)}%`, background: color }}
                          />
                        </div>
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                          {item.percentage.toFixed(1)}%
                        </span>
                      </div>
                    )}
                  </div>

                  {item.badge && (
                    <Badge variant={item.badge.variant ?? "secondary"} className="shrink-0">
                      {item.badge.label}
                    </Badge>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
