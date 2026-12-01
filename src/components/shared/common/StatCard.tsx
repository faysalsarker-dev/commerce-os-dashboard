import type { LucideIcon } from "lucide-react";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type StatCardColor = "green" | "red" | "blue" | "yellow";

export interface StatCardProps {
  title: string;
  value: string | number;
  change?: number;
  description?: string;
  icon?: LucideIcon;
  color?: StatCardColor;
  className?: string;
}

const COLOR_STYLES: Record<StatCardColor, string> = {
  green:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  red: "border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  blue: "border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400",
  yellow:
    "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
};

const TREND_STYLES = {
  positive: "border-emerald-500/20 text-emerald-600 dark:text-emerald-400",
  negative: "border-rose-500/20 text-rose-600 dark:text-rose-400",
  neutral: "border-border text-muted-foreground",
} as const;

function StatCardContent({
  title,
  value,
  change,
  description,
  icon: Icon,
  color = "blue",
  className,
}: StatCardProps) {
  const isPositive = change !== undefined && change > 0;
  const isNegative = change !== undefined && change < 0;
  const TrendIcon = isPositive ? TrendingUp : isNegative ? TrendingDown : Minus;
  return (
    <Card
      className={cn(
        "min-h-40 w-full gap-0 overflow-hidden rounded-primary bg-card p-0 border-0 shadow-none shadow-0",
        className
      )}
    >
      <CardHeader className="flex flex-row items-center justify-between gap-3 px-6 pb-0 pt-6">
        <CardTitle className="min-w-0 truncate text-base font-medium text-muted-foreground">
          {title}
        </CardTitle>
        {Icon && (
          <span
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-lg border",
              COLOR_STYLES[color]
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
          </span>
        )}
      </CardHeader>

      <CardContent className="flex flex-1 flex-wrap items-center gap-3 px-6 py-6">
        <p className="min-w-0 truncate text-3xl font-semibold tracking-tight text-foreground tabular-nums sm:text-4xl">
          {value}
        </p>
        {change !== undefined && (
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-sm font-medium tabular-nums",
              isPositive
                ? TREND_STYLES.positive
                : isNegative
                  ? TREND_STYLES.negative
                  : TREND_STYLES.neutral
            )}
          >
            <TrendIcon className="size-3.5" aria-hidden="true" />
            {change}%
          </span>
        )}
      </CardContent>

      {description && (
        <CardFooter className="border-border/60 bg-transparent px-6 py-5 text-sm text-muted-foreground">
          {description}
        </CardFooter>
      )}
    </Card>
  );
}

export const StatCard = StatCardContent;
export const StatsCard = StatCardContent;
