import { motion } from "framer-motion";
import { Eye } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/formatCurrency";
import { PAYMENT_METHOD_LABEL } from "@/types/data-types/payment.types";
import type { Refund } from "@/types/data-types/refund/refund.types";
import type { Sale } from "./types";

interface SaleSummaryCardProps {
  sale: Sale;
  onViewRefund: (refund: Refund) => void;
}

function statusVariant(status: Sale["paymentStatus"]) {
  if (status === "PAID") return "default" as const;
  if (status === "REFUNDED") return "outline" as const;
  return "secondary" as const;
}

export function SaleSummaryCard({ sale, onViewRefund }: SaleSummaryCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
    >
      <Card className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="numeric text-sm font-semibold text-foreground">{sale.invoiceNo}</p>
            <p className="truncate text-sm text-muted-foreground">
              {sale.customer.name} · <span className="numeric">{sale.customer.phone}</span>
            </p>
            <p className="numeric mt-1 text-xs text-muted-foreground">
              {new Date(sale.createdAt).toLocaleString()}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{sale.status.replace("_", " ")}</Badge>
            <Badge variant={statusVariant(sale.paymentStatus)}>{sale.paymentStatus}</Badge>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-3">
          <Figure label="Total" value={formatCurrency(sale.total)} />
          <Figure label="Paid" value={formatCurrency(sale.paidAmount)} />
          <Figure label="Due" value={formatCurrency(sale.dueAmount)} />
        </dl>
        {sale.payments?.length ? (
          <div className="mt-3 space-y-1 border-t border-border pt-3">
            <p className="text-xs text-muted-foreground">Original payment breakdown</p>
            {sale.payments.map((payment, index) => (
              <div
                key={`${payment.method}-${index}`}
                className="flex justify-between gap-3 text-xs"
              >
                <span>
                  {PAYMENT_METHOD_LABEL[payment.method] ?? payment.method}
                  {payment.reference ? ` · ${payment.reference}` : ""}
                </span>
                <span className="numeric font-medium">
                  {formatCurrency(Number(payment.amount))}
                </span>
              </div>
            ))}
          </div>
        ) : null}
        {sale.refunds?.length ? (
          <div className="mt-3 space-y-2 border-t border-border pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">
                Previous returns on this sale
              </p>
              <Badge variant="secondary">
                {sale.refunds.length}{" "}
                {sale.refunds.length === 1 ? "return" : "returns"}
              </Badge>
            </div>
            <div className="divide-y divide-border rounded-md border border-border">
              {sale.refunds.map((refund) => {
                const refundedQuantity = refund.items?.reduce(
                  (total, item) => total + item.quantity,
                  0,
                )
                const refundDate = refund.refundedAt ?? refund.createdAt

                return (
                  <div
                    key={refund.id}
                    className="flex items-center justify-between gap-3 p-3"
                  >
                    <div className="min-w-0">
                      <p className="numeric text-sm font-medium">
                        {formatCurrency(Number(refund.amount))}
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          {refundDate
                            ? new Date(refundDate).toLocaleString()
                            : "Date unavailable"}
                        </span>
                      </p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {refundedQuantity == null
                          ? "Returned items"
                          : `${refundedQuantity} item${refundedQuantity === 1 ? "" : "s"} returned`}
                        {refund.reason ? ` · ${refund.reason}` : ""}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`View refund ${refund.id}`}
                      title="View refund details"
                      onClick={() => onViewRefund(refund)}
                    >
                      <Eye className="size-4" />
                    </Button>
                  </div>
                )
              })}
            </div>
          </div>
        ) : null}
      </Card>
    </motion.div>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="numeric truncate text-sm font-medium text-foreground">{value}</dd>
    </div>
  );
}