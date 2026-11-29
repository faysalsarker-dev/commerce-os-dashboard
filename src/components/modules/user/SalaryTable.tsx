import { motion } from "framer-motion";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SalaryRecord } from "@/types/data-types/user/salary-record.type";
import { formatCurrency, formatDate, formatMonthYear } from "@/lib/format";
import { StatusBadge } from "./StatusBadge";

function Adjustment({ label, amount, tone }: { label: string; amount: number; tone?: "positive" | "negative" }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`mt-1 font-medium tabular-nums ${tone === "positive" ? "text-emerald-600 dark:text-emerald-400" : tone === "negative" ? "text-destructive" : "text-foreground"}`}>
        {amount ? `${tone === "positive" ? "+" : tone === "negative" ? "−" : ""}${formatCurrency(amount)}` : "—"}
      </dd>
    </div>
  );
}

export function SalaryTable({ records, onMarkPaid }: { records: SalaryRecord[]; onMarkPaid: (record: SalaryRecord) => void }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
      <header className="flex flex-col gap-1 border-b border-border/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div><h2 className="text-sm font-semibold">Payroll records</h2><p className="mt-1 text-xs text-muted-foreground">Monthly earnings, adjustments, and payment status</p></div>
        <span className="w-fit rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">{records.length} {records.length === 1 ? "record" : "records"}</span>
      </header>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[850px] text-sm">
          <caption className="sr-only">Salary history</caption>
          <thead>
            <tr className="border-b border-border/60 bg-muted/30 text-[11px] uppercase tracking-wide text-muted-foreground">
              <th scope="col" className="px-5 py-3 text-left font-semibold">Pay period</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Base salary</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Bonus</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Deduction</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Net pay</th>
              <th scope="col" className="px-4 py-3 text-left font-semibold">Status</th>
              <th scope="col" className="px-5 py-3 text-left font-semibold">Payment details</th>
              <th scope="col" className="px-5 py-3 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record, index) => (
              <motion.tr key={record.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.025 }} className="border-b border-border/40 last:border-0 hover:bg-muted/20">
                <td className="px-5 py-4 font-medium"><span className="block">{formatMonthYear(record.month, record.year)}</span><span className="mt-1 block text-[11px] font-normal text-muted-foreground">Monthly payroll</span></td>
                <td className="px-4 py-4 text-right tabular-nums">{formatCurrency(record.baseSalary)}</td>
                <td className="px-4 py-4 text-right tabular-nums text-emerald-600 dark:text-emerald-400">{record.bonus ? `+${formatCurrency(record.bonus)}` : "—"}</td>
                <td className="px-4 py-4 text-right tabular-nums text-destructive">{record.deduction ? `−${formatCurrency(record.deduction)}` : "—"}</td>
                <td className="px-4 py-4 text-right font-semibold tabular-nums">{formatCurrency(record.netPay)}</td>
                <td className="px-4 py-4"><StatusBadge value={record.status} /></td>
                <td className="max-w-64 px-5 py-4"><span className="block text-xs text-muted-foreground">{record.status === "PAID" ? `Paid ${formatDate(record.paidAt)}` : "Awaiting payment"}</span>{record.notes && <span className="mt-1 block truncate text-xs" title={record.notes}>{record.notes}</span>}</td>
                <td className="px-5 py-4 text-right">{record.status === "PENDING" && <Button size="sm" variant="outline" className="h-8" onClick={() => onMarkPaid(record)}><CircleCheck className="mr-1.5 size-3.5" />Mark paid</Button>}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="divide-y divide-border/50 md:hidden">
        {records.map((record, index) => (
          <motion.article key={record.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.025 }} className="p-4">
            <div className="flex items-center justify-between gap-3"><div><p className="font-semibold">{formatMonthYear(record.month, record.year)}</p><p className="mt-1 text-xs text-muted-foreground">Monthly payroll</p></div><StatusBadge value={record.status} /></div>
            <div className="mt-4 flex items-end justify-between gap-3"><div><p className="text-[11px] uppercase tracking-wide text-muted-foreground">Net pay</p><p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{formatCurrency(record.netPay)}</p></div>{record.status === "PAID" && <p className="text-right text-xs text-muted-foreground">Paid {formatDate(record.paidAt)}</p>}</div>
            <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-muted/30 p-3 text-xs"><Adjustment label="Base" amount={record.baseSalary} /><Adjustment label="Bonus" amount={record.bonus} tone="positive" /><Adjustment label="Deduction" amount={record.deduction} tone="negative" /></dl>
            {record.notes && <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{record.notes}</p>}
            {record.status === "PENDING" && <Button className="mt-4 w-full" variant="outline" onClick={() => onMarkPaid(record)}><CircleCheck className="mr-2 size-4" />Mark as paid</Button>}
          </motion.article>
        ))}
      </div>
    </section>
  );
}

export default SalaryTable;
