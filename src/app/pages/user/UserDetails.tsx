import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeDollarSign,
  TrendingUp,
  ReceiptText,
  Target,
  Trophy,
  ArrowUpDown,
  Plus,
} from "lucide-react";
import { useParams } from "react-router";
import { toast } from "sonner";

import { PageContainer } from "@/components/shared/common";
import PageEmptyState from "@/components/shared/common/PageEmptyState";
import {
  TabNav,
  type TabItem,
  SalaryTable,
  EmptyState,
  UserDetailsSkeleton,
  ProfileHero,
  OverviewTab,
  EmploymentTab,
  EditUserDialog,
} from "@/components/modules/user";

import { formatCurrency } from "@/lib/format";
import { useGetUserQuery, useUpdateUserMutation } from "@/redux/hooks";
import { handleAsyncMutation } from "@/utils/asyncHandler";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { Role, EmployeeStatus } from "@/types/data-types/enums";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { SalaryRecordDialog } from "@/components/modules/salary/SalaryRecordDialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useUpdateSalaryRecordMutation } from "@/redux/hooks";
import type { SalaryRecord } from "@/types/data-types/user/salary-record.type";
import { formatMonthYear } from "@/lib/format";
import StatCardSection from "@/components/shared/common/StatCardSection";

/* ─── Animation Variants ─── */
const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const item = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const },
  },
};

/* ─── Page Component ─── */
export function UserDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const {
    data: response,
    isLoading,
    isError,
    refetch,
  } = useGetUserQuery(id as string, { skip: !id });
  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const [updateSalary, { isLoading: isPaying }] = useUpdateSalaryRecordMutation();

  const user = response?.data;

  /* ─── Local State ─── */
  const [tab, setTab] = useState("overview");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [salaryOpen, setSalaryOpen] = useState(false);
  const [salaryToPay, setSalaryToPay] = useState<SalaryRecord>();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Edit form state
  const [editPhone, setEditPhone] = useState("");
  const [roleOpen, setRoleOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role>(Role.SALESMAN);
  const [editStatus, setEditStatus] = useState<EmployeeStatus>(
    EmployeeStatus.ACTIVE
  );

  /* ─── Handlers ─── */
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(label);
    toast.success(`${label} copied to clipboard`);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleOpenEdit = () => {
    if (!user) return;
    setEditPhone(user.phone ?? "");
    setEditStatus(user.status as EmployeeStatus);
    setEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    await handleAsyncMutation(
      () =>
        updateUser({
          id: user.id,
          data: {
            phone: editPhone.trim(),
            status: editStatus,
          },
        }).unwrap(),
      {
        successMessage: "User updated successfully",
        errorMessage: "Failed to update user profile",
        onSuccess: () => {
          setEditOpen(false);
          refetch();
        },
      }
    );
  };

  const handleChangeRole = async () => {
    if (!user || selectedRole === user.role) return;
    await handleAsyncMutation(
      () => updateUser({ id: user.id, data: { role: selectedRole } }).unwrap(),
      {
        successMessage: `${user.name}'s role changed to ${selectedRole.replace(/_/g, " ")}`,
        errorMessage: "Failed to change user role",
        onSuccess: () => {
          setRoleOpen(false);
          refetch();
        },
      }
    );
  };

  const handleToggleStatus = async () => {
    if (!user) return;
    const nextStatus =
      user.status === EmployeeStatus.ACTIVE
        ? EmployeeStatus.INACTIVE
        : EmployeeStatus.ACTIVE;

    await handleAsyncMutation(
      () => updateUser({
        id: user.id,
        data: { status: nextStatus },
      }).unwrap(),
      {
        successMessage:
          nextStatus === EmployeeStatus.ACTIVE
            ? `${user.name} has been activated`
            : `${user.name} has been deactivated`,
        errorMessage: "Failed to update user status",
        onSuccess: () => {
          setConfirmOpen(false);
          refetch();
        },
      }
    );
  };

  const handleMarkSalaryPaid = async () => {
    if (!salaryToPay) return;
    await handleAsyncMutation(
      () => updateSalary({ id: salaryToPay.id, data: { status: "PAID" } }).unwrap(),
      {
        successMessage: `${formatMonthYear(salaryToPay.month, salaryToPay.year)} salary marked as paid`,
        errorMessage: "Unable to mark salary as paid",
        onSuccess: () => setSalaryToPay(undefined),
      }
    );
  };

  /* ─── Loading ─── */
  if (isLoading) {
    return (
      <PageContainer className="mx-auto max-w-6xl">
        <UserDetailsSkeleton />
      </PageContainer>
    );
  }

  /* ─── Error / Not Found ─── */
  if (isError || !user) {
    return (
      <PageContainer className="mx-auto max-w-6xl">
        <PageEmptyState
          title="User not found"
          description={
            isError
              ? "We couldn't retrieve the user details at this time. Please check your connection or retry."
              : `We couldn't find a user with the ID "${id}". They may have been removed.`
          }
          buttonText="Back to Users"
          navigateTo="/app/users"
        />
      </PageContainer>
    );
  }

  /* ─── Derived Data ─── */
  const records = [...(user.salaryRecords ?? [])].sort(
    (a, b) => b.year - a.year || b.month - a.month
  );
  const currentYear = new Date().getFullYear();
  const paidYtd = records
    .filter((r) => r.status === "PAID" && r.year === currentYear)
    .reduce((sum, r) => sum + r.netPay, 0);
  const pendingTotal = records
    .filter((r) => r.status === "PENDING")
    .reduce((sum, r) => sum + r.netPay, 0);

  const tabs: TabItem[] = [
    { value: "overview", label: "Overview" },
    { value: "employment", label: "Employment" },
    { value: "salary", label: "Salary History" },
    ...(user.salesSummary
      ? [{ value: "sales", label: "Sales Performance" }]
      : []),
  ];

  /* ─── Render ─── */
  return (
    <PageContainer className="space-y-6">

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="space-y-6"
      >
        {/* Profile Hero Card */}
        <ProfileHero
          user={user}
          copiedKey={copiedKey}
          onCopy={copyToClipboard}
          onEdit={handleOpenEdit}
          onChangeRole={() => { setSelectedRole(user.role); setRoleOpen(true); }}
        />

        {/* Tab Navigation */}
        <motion.div variants={item}>
          <TabNav tabs={tabs} active={tab} onChange={setTab} />
        </motion.div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            id={`panel-${tab}`}
            role="tabpanel"
            aria-labelledby={`tab-${tab}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            {tab === "overview" && (
              <OverviewTab
                user={user}
                onCopy={copyToClipboard}
                copiedKey={copiedKey}
                onEdit={handleOpenEdit}
              />
            )}

            {tab === "employment" && (
              <EmploymentTab user={user} />
            )}

            {tab === "salary" && (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div><h2 className="text-sm font-semibold">Salary payments</h2><p className="mt-1 text-xs text-muted-foreground">Create a monthly salary record for this employee.</p></div>
                  <Button onClick={() => setSalaryOpen(true)}><Plus className="mr-2 size-4" />Create salary record</Button>
                </div>
                {records.length === 0 ? (
                  <EmptyState
                    icon={ReceiptText}
                    title="No salary records"
                    description="Salary records will appear here once monthly payroll is processed."
                    actionLabel="Create salary record"
                    onAction={() => setSalaryOpen(true)}
                  />
                ) : (
                  <>
                    <StatCardSection
                      className="sm:grid-cols-3 xl:grid-cols-3"
                      stats={[
                        {
                          title: `Total Paid in ${currentYear}`,
                          value: formatCurrency(paidYtd),
                          description: "Salary paid this year",
                          icon: BadgeDollarSign,
                          color: "green",
                        },
                        {
                          title: "Pending Disbursements",
                          value: formatCurrency(pendingTotal),
                          description: "Salary awaiting payment",
                          icon: ReceiptText,
                          color: "yellow",
                        },
                        {
                          title: "Total Payroll Records",
                          value: records.length,
                          description: "Recorded salary periods",
                          icon: TrendingUp,
                          color: "blue",
                        },
                      ]}
                    />
                    <SalaryTable records={records} onMarkPaid={setSalaryToPay} />
                  </>
                )}
              </div>
            )}

            {tab === "sales" && user.salesSummary && (
              <div className="space-y-4">
                <StatCardGrid
                  className="lg:grid-cols-4"
                  stats={[
                    {
                      title: "Total Sales Revenue",
                      value: formatCurrency(user.salesSummary.totalSales),
                      icon: ReceiptText,
                      color: "blue",
                    },
                    {
                      title: "Total Collected",
                      value: formatCurrency(user.salesSummary.totalPaid),
                      icon: TrendingUp,
                      color: "green",
                    },
                    {
                      title: "Total Items Sold",
                      value: user.salesSummary.totalItemsSold,
                      icon: Target,
                      color: "yellow",
                    },
                    {
                      title: "Refunded Items",
                      value: user.salesSummary.totalRefundItems,
                      icon: Trophy,
                      color: "red",
                    },
                  ]}
                />
                <div className="rounded-2xl border border-border/40 bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">
                    Performance metrics reflect completed point-of-sale
                    transactions attributed to this employee.
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>

      <SalaryRecordDialog
        userId={user.id}
        baseSalary={user.employeeDetail?.baseSalary}
        open={salaryOpen}
        onOpenChange={setSalaryOpen}
        trigger={null}
      />

      <AlertDialog open={Boolean(salaryToPay)} onOpenChange={(open) => { if (!open && !isPaying) setSalaryToPay(undefined); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm salary payment</AlertDialogTitle>
            <AlertDialogDescription>
              Mark the {salaryToPay && formatMonthYear(salaryToPay.month, salaryToPay.year)} salary of {salaryToPay && formatCurrency(salaryToPay.netPay)} as paid for {user.name}? This will update its payroll status.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPaying}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={isPaying} onClick={(event) => { event.preventDefault(); void handleMarkSalaryPaid(); }}>
              {isPaying ? "Updating…" : "Confirm paid"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Update phone and status */}
      <EditUserDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        userName={user.name}
        isUpdating={isUpdating}
        onSubmit={handleSaveEdit}
        editPhone={editPhone}
        setEditPhone={setEditPhone}
        editStatus={editStatus}
        setEditStatus={setEditStatus}
      />

      <Dialog open={roleOpen} onOpenChange={setRoleOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Promote or demote user</DialogTitle>
            <DialogDescription>
              Change {user.name}&apos;s role. This updates the permissions available to this account.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-3">
            <p className="text-sm font-medium">New role</p>
            <Select value={selectedRole} onValueChange={(value) => value && setSelectedRole(value as Role)}>
              <SelectTrigger><SelectValue placeholder="Select a role" /></SelectTrigger>
              <SelectContent>
                {Object.values(Role).filter((role) => role !== Role.SUPER_ADMIN).map((role) => (
                  <SelectItem key={role} value={role}>{role.replace(/_/g, " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">Current role: {user.role.replace(/_/g, " ")}</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRoleOpen(false)} disabled={isUpdating}>Cancel</Button>
            <Button type="button" onClick={handleChangeRole} disabled={isUpdating || selectedRole === user.role}>
              <ArrowUpDown className="mr-2 size-4" />{isUpdating ? "Updating…" : "Confirm role change"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Status Toggle */}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={
          user.status === EmployeeStatus.ACTIVE
            ? `Deactivate ${user.name}?`
            : `Activate ${user.name}?`
        }
        description={
          user.status === EmployeeStatus.ACTIVE
            ? "They will lose access immediately. You can reactivate their account whenever needed."
            : "Their platform access will be restored immediately."
        }
        confirmLabel={
          user.status === EmployeeStatus.ACTIVE ? "Deactivate" : "Activate"
        }
        destructive={user.status === EmployeeStatus.ACTIVE}
        onConfirm={handleToggleStatus}
      />
    </PageContainer>
  );
}

export default UserDetailsPage;
