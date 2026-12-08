import { Button, Card, CardContent } from "@/components/ui";
import { courier } from "@/utils/icons";
import { ArrowRight, Plus, type Truck } from "lucide-react";

export default function ProviderCard({
  name,
  description,
  icon: Icon,
  onConnect,
}: {
  name: string;
  description: string;
  icon: typeof Truck;
  onConnect: () => void;
}) {
  const providerName = name.trim().toLowerCase();
  const logo =
    providerName === "pathao"
      ? courier.PATHAO
      : providerName === "steadfast"
        ? courier.STEADFAST
        : undefined;

  return (
    <Card className="group h-full overflow-hidden rounded-primary border-border/70 bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
      <CardContent className="flex h-full flex-col gap-5 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-4">
            <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-border/70 bg-white shadow-sm">
              {logo ? (
                <img
                  src={logo}
                  alt=""
                  className={
                    providerName === "steadfast"
                      ? "absolute left-1/2 top-1/2 size-20 max-w-none -translate-x-1/2 -translate-y-1/2 object-contain"
                      : "h-auto w-14 max-w-none object-contain"
                  }
                />
              ) : (
                <Icon className="size-6 text-primary" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Delivery partner
              </p>
              <h3 className="mt-1 truncate text-base font-semibold tracking-tight">
                {name}
              </h3>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <span
              className="size-1.5 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            Available
          </span>
        </div>

        <p className="flex-1 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>

        <Button
          type="button"
          variant="outline"
          className="w-full justify-between gap-3 rounded-xl border-border/70 px-4 py-5 font-semibold transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
          onClick={onConnect}
          aria-label={`Connect ${name}`}
        >
          <span className="inline-flex items-center gap-2">
            <Plus className="size-4" />
            Connect account
          </span>
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Button>
      </CardContent>
    </Card>
  );
}