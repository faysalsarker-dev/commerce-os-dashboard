import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ArrowDownRight, ArrowUpRight, BriefcaseBusiness, CalendarDays, Clock3, Pencil, ShieldCheck, Wallet } from "lucide-react";
import { EmptyState, InfoRow, StatusBadge } from "@/components/modules/user";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAdjustEmployeeSalaryMutation } from "@/redux/hooks";
import { formatCurrency, formatDate, formatTenure } from "@/lib/format";
import type { User } from "@/types/data-types/user/user.type";
import { salaryAdjustmentFormSchema, type SalaryAdjustmentFormValues } from "@/types/validations/user/salary.validation";
import type { ApiError } from "@/types/shared";

function SalaryAdjustmentDialog({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const [direction, setDirection] = useState<"increase" | "decrease">("increase");
  const [adjustSalary, { isLoading: isAdjusting }] = useAdjustEmployeeSalaryMutation();
  const form = useForm<SalaryAdjustmentFormValues>({
    resolver: zodResolver(salaryAdjustmentFormSchema),
    defaultValues: { userId: user.id, amount: "" },
  });
  const isSaving = isAdjusting;
  const currentSalary = Number(user.employeeDetail?.baseSalary ?? 0);

  const submit = async (values: SalaryAdjustmentFormValues) => {
    const amount = Number(values.amount);
    if (direction === "decrease" && amount > currentSalary) {
      form.setError("amount", { message: "Decrease cannot exceed the current base salary." });
      return;
    }

    try {
      await adjustSalary({ userId: user.id, amount, method: direction }).unwrap();
      toast.success(`Base salary ${direction === "increase" ? "increased" : "decreased"}`);
      form.reset({ userId: user.id, amount: "" });
      setOpen(false);
    } catch (error) {
      const apiError = error as ApiError;
      toast.error(apiError?.data?.message || `Unable to ${direction} base salary`);
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}><Wallet className="mr-2 size-3.5" />Adjust salary</Button>
      <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) form.reset({ userId: user.id, amount: "" }); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Adjust base salary</DialogTitle><DialogDescription>Change the monthly base salary for {user.name}.</DialogDescription></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="rounded-xl border border-border/60 bg-muted/30 p-4"><p className="text-xs text-muted-foreground">Current base salary</p><p className="mt-1 text-xl font-semibold tabular-nums">{formatCurrency(currentSalary)}</p></div>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant={direction === "increase" ? "default" : "outline"} onClick={() => setDirection("increase")}><ArrowUpRight className="mr-2 size-4" />Increase</Button>
              <Button type="button" variant={direction === "decrease" ? "default" : "outline"} onClick={() => setDirection("decrease")}><ArrowDownRight className="mr-2 size-4" />Decrease</Button>
            </div>
            <form id="salary-adjustment-form" onSubmit={form.handleSubmit(submit)} className="space-y-2">
              <label htmlFor="salary-adjustment-amount" className="text-sm font-medium">Amount (৳)</label>
              <Input id="salary-adjustment-amount" type="number" min="0.01" step="0.01" placeholder="Enter amount" {...form.register("amount")} />
              {form.formState.errors.amount && <p className="text-xs text-destructive">{form.formState.errors.amount.message}</p>}
              <p className="text-xs text-muted-foreground">New base salary: {formatCurrency(Math.max(0, currentSalary + (direction === "increase" ? 1 : -1) * (Number(form.watch("amount")) || 0)))}</p>
            </form>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isSaving}>Cancel</Button>
            <Button type="submit" form="salary-adjustment-form" disabled={isSaving}>{isSaving ? "Saving…" : `Confirm ${direction}`}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function EmploymentCard({ title, description, icon: Icon, children, className = "" }: {
  title: string;
  description: string;
  icon: typeof BriefcaseBusiness;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm ${className}`}>
      <header className="flex items-center gap-3 border-b border-border/50 px-5 py-4">
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-4" /></span>
        <div><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 text-xs text-muted-foreground">{description}</p></div>
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

export function EmploymentTab({ user }: { user: User }) {
  const detail = user.employeeDetail;

  if (!detail) {
    return <EmptyState icon={BriefcaseBusiness} title="No employment record" description="Employment details have not been added for this user yet." />;
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
      <div className="space-y-5">
        <section className="relative overflow-hidden rounded-2xl border border-primary/20 bg-linear-to-br from-primary/10 via-card to-card p-5 shadow-sm sm:p-6">
          <div className="absolute -right-8 -top-10 size-40 rounded-full bg-primary/5 blur-2xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div><p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Current monthly base salary</p><p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">{formatCurrency(Number(detail.baseSalary) || 0)}</p><p className="mt-2 text-sm text-muted-foreground">{detail.designation || "Employee"}</p></div>
            <div className="flex flex-wrap items-center gap-2"><SalaryAdjustmentDialog user={user} /><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Wallet className="size-5" /></span></div>
          </div>
        </section>

        <EmploymentCard title="Employment details" description="Position and tenure information" icon={BriefcaseBusiness}>
          <InfoRow icon={BriefcaseBusiness} label="Designation" value={detail.designation || "Not specified"} />
          <InfoRow icon={CalendarDays} label="Join date" value={formatDate(detail.joinDate)} />
          <InfoRow icon={Clock3} label="Length of service" value={formatTenure(detail.joinDate)} />
        </EmploymentCard>
      </div>

      <div className="space-y-5">
        <EmploymentCard title="Access and status" description="Current account permissions" icon={ShieldCheck}>
          <div className="space-y-3 p-2">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 p-4"><div><p className="text-xs text-muted-foreground">Role</p><p className="mt-1 font-semibold">{user.role.replace(/_/g, " ")}</p></div><StatusBadge value={user.role} /></div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 p-4"><div><p className="text-xs text-muted-foreground">Employment status</p><p className="mt-1 font-semibold">{user.status.replace(/_/g, " ")}</p></div><StatusBadge value={user.status} /></div>
          </div>
        </EmploymentCard>

        <EmploymentCard title="Record activity" description="Employee and user record timestamps" icon={Clock3}>
          <InfoRow icon={CalendarDays} label="Employee record created" value={formatDate(detail.createdAt)} />
          <InfoRow icon={Pencil} label="Employee record updated" value={formatDate(detail.updatedAt)} />
          <InfoRow icon={CalendarDays} label="User account updated" value={formatDate(user.updatedAt)} />
        </EmploymentCard>
      </div>
    </div>
  );
}

export default EmploymentTab;
