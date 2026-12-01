import { cn } from "@/lib/utils";
import { StatCard } from "./StatCard";
import type { StatCardProps } from "./StatCard";

export interface StatCardGridProps {
  stats: StatCardProps[];
  className?: string;
}

export function StatCardGrid({ stats, className }: StatCardGridProps) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-4", className)}>
      {stats.map((stat, index) => (
        <StatCard key={`${stat.title}-${index}`} {...stat} />
      ))}
    </div>
  );
}
