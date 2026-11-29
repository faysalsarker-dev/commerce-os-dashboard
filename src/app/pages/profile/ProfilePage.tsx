import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { BriefcaseBusiness, CalendarDays, KeyRound, Mail, MapPin, Phone, UserRound, Wallet } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { PageContainer } from "@/components/shared/common";
import { StatusBadge, UserAvatar } from "@/components/modules/user";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useUpdatePasswordMutation } from "@/redux/hooks";
import { updatePasswordSchema, type UpdatePasswordSchema } from "@/types/validations/auth/auth";
import type { ApiError } from "@/types/shared";
import type { SalaryRecord } from "@/types/data-types/user/salary-record.type";
import type { User } from "@/types/data-types/user/user.type";
import { useGetUserProfileQuery } from "@/redux/hooks";
import { formatCurrency } from "@/lib/formatCurrency";
import { formatDate, formatMonthYear } from "@/lib/format";
import defaultUserImage from "@/assets/system/commerce-os-user.png";

function Detail({ icon: Icon, label, value }: { icon: typeof UserRound; label: string; value?: string | null }) {
  return (
    <div className="flex min-w-0 items-start gap-3 py-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 wrap-break-word text-sm font-medium">{value || "Not provided"}</p>
      </div>
    </div>
  );
}

function SalaryHistory({ records }: { records: SalaryRecord[] }) {
  if (!records.length) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No salary records available.</p>;
  }

  return (
    <div className="divide-y">
      {records.map((record) => (
        <article key={record.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto_auto] sm:items-center">
          <div>
            <p className="font-medium">{formatMonthYear(record.month, record.year)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Base {formatCurrency(Number(record.baseSalary) || 0)}
              {Number(record.bonus) > 0 && ` · Bonus ${formatCurrency(Number(record.bonus))}`}
              {Number(record.deduction) > 0 && ` · Deduction ${formatCurrency(Number(record.deduction))}`}
            </p>
            {record.notes && <p className="mt-1 text-xs text-muted-foreground">{record.notes}</p>}
          </div>
          <p className="text-base font-semibold tabular-nums">{formatCurrency(Number(record.netPay) || 0)}</p>
          <div className="flex items-center gap-2 sm:justify-end">
            <StatusBadge value={record.status} />
            {record.status === "PAID" && record.paidAt && (
              <span className="text-xs text-muted-foreground">{formatDate(record.paidAt)}</span>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

function PasswordDialog() {
  const [open, setOpen] = useState(false);
  const [updatePassword, { isLoading }] = useUpdatePasswordMutation();
  const form = useForm<UpdatePasswordSchema>({
    resolver: zodResolver(updatePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  async function onSubmit(values: UpdatePasswordSchema) {
    try {
      const response = await updatePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }).unwrap();
      toast.success(response?.message || "Password updated successfully");
      form.reset();
      setOpen(false);
    } catch (error) {
      const apiError = error as ApiError;
      toast.error(apiError?.data?.message || "Unable to update password");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { setOpen(nextOpen); if (!nextOpen) form.reset(); }}>
      <DialogTrigger render={<Button variant="outline"><KeyRound className="mr-2 size-4" /> Update password</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update password</DialogTitle>
          <DialogDescription>Enter your current password and choose a new one.</DialogDescription>
        </DialogHeader>
        <form id="update-password-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {([
            ["currentPassword", "Current password"],
            ["newPassword", "New password"],
            ["confirmPassword", "Confirm new password"],
          ] as const).map(([name, label]) => (
            <div key={name} className="space-y-2">
              <label htmlFor={name} className="text-sm font-medium">{label}</label>
              <Input id={name} type="password" autoComplete={name === "currentPassword" ? "current-password" : "new-password"} {...form.register(name)} />
              {form.formState.errors[name] && <p className="text-xs text-destructive">{form.formState.errors[name]?.message}</p>}
            </div>
          ))}
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isLoading}>Cancel</Button>
          <Button type="submit" form="update-password-form" disabled={isLoading}>{isLoading ? "Updating…" : "Save password"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function ProfilePage() {
  const { data, isLoading, isError, refetch } = useGetUserProfileQuery(undefined);
  const user = data?.data as User | undefined;

  if (isLoading) {
    return <PageContainer className="mx-auto max-w-5xl"><div className="animate-pulse space-y-4"><div className="h-36 rounded-xl bg-muted" /><div className="h-64 rounded-xl bg-muted" /></div></PageContainer>;
  }

  if (isError || !user) {
    return (
      <PageContainer className="mx-auto max-w-5xl">
        <div className="rounded-xl border bg-card px-6 py-12 text-center">
          <h1 className="text-lg font-semibold">Unable to load profile</h1>
          <p className="mt-2 text-sm text-muted-foreground">Please try again in a moment.</p>
          <Button className="mt-4" variant="outline" onClick={() => refetch()}>Retry</Button>
        </div>
      </PageContainer>
    );
  }

  const detail = user.employeeDetail;
  const records = [...(user.salaryRecords ?? user.salary ?? [])].sort(
    (a, b) => b.year - a.year || b.month - a.month,
  );

  return (
    <PageContainer className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Profile</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your personal and employment information.</p>
        </div>
        <PasswordDialog />
      </header>

      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
          <UserAvatar name={user.name} image={user.image ?? defaultUserImage} isOnline={user.isOnline} className="size-20 rounded-2xl" />
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-semibold">{user.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{detail?.designation || user.role.replace(/_/g, " ")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <StatusBadge value={user.status} />
              <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{user.role.replace(/_/g, " ")}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><UserRound className="size-4 text-primary" /> Personal information</CardTitle></CardHeader>
          <CardContent className="divide-y">
            <Detail icon={Mail} label="Email" value={user.email} />
            <Detail icon={Phone} label="Phone" value={user.phone} />
            <Detail icon={MapPin} label="Address" value={detail?.address} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><BriefcaseBusiness className="size-4 text-primary" /> Employment</CardTitle></CardHeader>
          <CardContent className="divide-y">
            <Detail icon={BriefcaseBusiness} label="Designation" value={detail?.designation} />
            <Detail icon={CalendarDays} label="Join date" value={detail?.joinDate ? formatDate(detail.joinDate) : null} />
            <Detail icon={Wallet} label="Base salary" value={detail?.baseSalary != null ? formatCurrency(Number(detail.baseSalary)) : null} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Wallet className="size-4 text-primary" /> Salary history</CardTitle>
          <p className="text-sm text-muted-foreground">Monthly salary payments and their current status.</p>
        </CardHeader>
        <CardContent><SalaryHistory records={records} /></CardContent>
      </Card>
    </PageContainer>
  );
}
