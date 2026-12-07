import { Button, Card, CardContent } from "@/components/ui";
import { Plus, type Truck } from "lucide-react";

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
  return (
    <Card className="rounded-primary">
      <CardContent className="flex items-center justify-between gap-4 p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Icon className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold">{name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          className="shrink-0 gap-2"
          onClick={onConnect}
        >
          <Plus className="size-4" />
          Connect
        </Button>
      </CardContent>
    </Card>
  );
}