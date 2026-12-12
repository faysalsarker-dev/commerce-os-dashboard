import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { DueDatePicker } from "./DueDatePicker";
import { formatCurrency } from "@/lib/formatCurrency";

interface CompleteSaleButtonProps {
  disabled?: boolean;
  onComplete: () => Promise<boolean | void> | boolean | void;
  isLoading: boolean;
  isPartialPayment: boolean;
  dueAmount: number;
  dueDate?: Date;
  onDueDateChange: (date: Date | undefined) => void;
  hasCustomer: boolean;
  isMember: boolean;
}

export function CompleteSaleButton({
  disabled,
  onComplete,
  isLoading,
  isPartialPayment,
  dueAmount,
  dueDate,
  onDueDateChange,
  hasCustomer,
  isMember,
}: CompleteSaleButtonProps) {
  const [done, setDone] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [acknowledgedNonMember, setAcknowledgedNonMember] = useState(false);

  const handleClick = async () => {
    if (isPartialPayment) {
      setAcknowledgedNonMember(false);
      setConfirmOpen(true);
      return;
    }

    try {
      const completed = await onComplete();
      if (completed === false) return;
      setDone(true);
      window.setTimeout(() => setDone(false), 1600);
    } catch {
      return;
    }
  };

  const handleConfirm = async (event: React.MouseEvent) => {
    event.preventDefault();
    if (!dueDate) return;

    try {
      const completed = await onComplete();
      if (completed === false) return;
      setConfirmOpen(false);
      setDone(true);
      window.setTimeout(() => setDone(false), 1600);
    } catch {
      return;
    }
  };

  return (
    <>
      <Button
        className="relative h-11 w-full overflow-hidden"
        disabled={disabled || done || isLoading}
        onClick={handleClick}
      >
        <AnimatePresence mode="wait" initial={false}>
          {done ? (
            <motion.span
              key="done"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex items-center gap-2"
            >
              <Check className="size-4" /> Sale completed
            </motion.span>
          ) : (
            <motion.span
              key="idle"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex items-center gap-2"
            >
              <Printer className="size-4" /> Complete sale &amp; print bill
            </motion.span>
          )}
        </AnimatePresence>
      </Button>

      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open);
          setAcknowledgedNonMember(false);
        }}
      >
        <AlertDialogContent className="max-w-md sm:max-w-md">
          <AlertDialogHeader>
            <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
              <AlertTriangle className="size-5" />
            </div>
            <AlertDialogTitle>
              {!hasCustomer
                ? "Customer registration required"
                : !isMember
                  ? "Customer is not a member"
                  : "Customer is not paying in full"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {!hasCustomer
                ? `${formatCurrency(dueAmount)} would remain due, but a walk-in sale cannot have a due balance.`
                : !isMember
                    ? `${formatCurrency(dueAmount)} will remain due after checkout. Select a payment date.`
                  : `${formatCurrency(dueAmount)} will remain due after checkout. Confirm the sale and select a date for the remaining payment.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {!hasCustomer ? (
            <p className="text-sm text-destructive">
              Walk-in customers cannot buy on due. Select or register a customer,
              or collect the full amount before completing this sale.
            </p>
          ) : (
            <>
              {!isMember ? (
                <div
                  role="alert"
                  className="space-y-3 rounded-lg border-2 border-amber-500 bg-amber-50 p-4 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100"
                >
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 size-6 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div className="space-y-1">
                      <p className="font-bold">
                        Attention: This customer does not have a membership.
                      </p>
                      <p className="text-sm font-medium">
                        Verify this sale before allowing a due balance.
                      </p>
                    </div>
                  </div>
                  <label className="flex cursor-pointer items-start gap-2 border-t border-amber-500/40 pt-3 text-sm font-semibold">
                    <Checkbox
                      checked={acknowledgedNonMember}
                      onCheckedChange={(checked) =>
                        setAcknowledgedNonMember(checked === true)
                      }
                      className="mt-0.5"
                    />
                    <span>
                      I understand and want to continue with this non-member
                      customer.
                    </span>
                  </label>
                </div>
              ) : null}
              <DueDatePicker date={dueDate} onChange={onDueDateChange} />
            </>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            {hasCustomer ? (
              <AlertDialogAction
                disabled={
                  !dueDate ||
                  isLoading ||
                  (!isMember && !acknowledgedNonMember)
                }
                onClick={handleConfirm}
              >
                {isMember ? "Continue sale" : "Continue anyway"}

                {
                  isLoading && (
                    <span className="ml-2 inline-block animate-spin">
                      <svg
                        className="size-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                    </span>
                  ) 
                }
              </AlertDialogAction>
            ) : null}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}