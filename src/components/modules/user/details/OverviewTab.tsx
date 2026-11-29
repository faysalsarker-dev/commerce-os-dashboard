import { useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, Check, Clock3, Copy, Eye, EyeOff, Fingerprint, Mail, MapPin, Phone, ShieldAlert, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InfoRow, StatusBadge } from "@/components/modules/user";
import { formatDate, formatRelativeTime, maskNid } from "@/lib/format";
import type { User } from "@/types/data-types/user/user.type";
import { cn } from "@/lib/utils";

function OverviewCard({ title, subtitle, icon: Icon, action, children, className }: {
  title: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm", className)}>
      <header className="flex items-start justify-between gap-3 border-b border-border/50 px-5 py-4">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-4" /></span>
          <div><h2 className="text-sm font-semibold">{title}</h2>{subtitle && <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>}</div>
        </div>
        {action}
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

export function OverviewTab({ user, onCopy, copiedKey, onEdit }: {
  user: User;
  onCopy: (text: string, label: string) => void;
  copiedKey: string | null;
  onEdit: () => void;
}) {
  const [showNid, setShowNid] = useState(false);
  const detail = user.employeeDetail;

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid gap-5 xl:grid-cols-2">
      <OverviewCard title="Contact information" subtitle="Account contact details and activity" icon={UserRound} action={<Button variant="outline" size="sm" onClick={onEdit}><Phone className="mr-2 size-3.5" />Edit contact</Button>}>
        <InfoRow icon={Mail} label="Email address" value={<span className="flex items-center justify-between gap-2"><span className="truncate">{user.email}</span><Button variant="ghost" size="icon" className="size-7 shrink-0" onClick={() => onCopy(user.email, "Email")} aria-label="Copy email">{copiedKey === "Email" ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}</Button></span>} />
        <InfoRow icon={Phone} label="Phone number" value={<span className="flex items-center justify-between gap-2"><span className={user.phone ? "font-medium" : "text-muted-foreground"}>{user.phone || "Not provided"}</span>{user.phone && <Button variant="ghost" size="icon" className="size-7 shrink-0" onClick={() => onCopy(user.phone!, "Phone")} aria-label="Copy phone"><Copy className="size-3.5" /></Button>}</span>} />
        <InfoRow icon={CalendarDays} label="Account created" value={formatDate(user.createdAt)} />
        <InfoRow icon={Clock3} label="Last seen" value={user.isOnline ? <span className="inline-flex items-center gap-2 text-emerald-600"><span className="size-2 animate-pulse rounded-full bg-emerald-500" />Online now</span> : formatRelativeTime(user.lastSeenAt)} />
      </OverviewCard>

      <OverviewCard title="Account access" subtitle="Current permissions and account state" icon={Fingerprint}>
        <div className="grid gap-3 p-2 sm:grid-cols-2">
          <div className="rounded-xl border border-border/60 bg-muted/20 p-4"><p className="text-xs text-muted-foreground">Assigned role</p><div className="mt-2"><StatusBadge value={user.role} /></div><p className="mt-3 text-xs leading-relaxed text-muted-foreground">Role controls the sections and actions available to this account.</p></div>
          <div className="rounded-xl border border-border/60 bg-muted/20 p-4"><p className="text-xs text-muted-foreground">Account status</p><div className="mt-2"><StatusBadge value={user.status} /></div><p className="mt-3 text-xs leading-relaxed text-muted-foreground">{user.status === "ACTIVE" ? "This account is enabled." : "This account currently has restricted access."}</p></div>
        </div>
        <InfoRow icon={MapPin} label="Address" value={detail?.address || "Not provided"} />
      </OverviewCard>

      <OverviewCard title="Emergency contact" subtitle="Contact used for urgent situations" icon={ShieldAlert}>
        <InfoRow icon={Phone} label="Phone number" value={detail?.emergencyContact ? <a className="text-primary hover:underline" href={`tel:${detail.emergencyContact}`}>{detail.emergencyContact}</a> : "Not provided"} />
      </OverviewCard>

      <OverviewCard title="Identity information" subtitle="Sensitive identifiers are masked by default" icon={Fingerprint}>
        <InfoRow icon={Fingerprint} label="National ID (NID)" value={<span className="flex items-center justify-between gap-2"><span className="font-mono tracking-wide">{showNid ? detail?.nidNumber || "Not provided" : maskNid(detail?.nidNumber)}</span><span className="flex items-center">{detail?.nidNumber && <Button variant="ghost" size="icon" className="size-7" onClick={() => onCopy(detail.nidNumber!, "NID Number")} aria-label="Copy NID"><Copy className="size-3.5" /></Button>}<Button variant="ghost" size="icon" className="size-7" onClick={() => setShowNid((shown) => !shown)} aria-label={showNid ? "Hide NID" : "Show NID"}>{showNid ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}</Button></span></span>} />
        <InfoRow icon={Fingerprint} label="Birth certificate" value={detail?.birthCertificateNumber || "Not provided"} />
      </OverviewCard>
    </motion.div>
  );
}

export default OverviewTab;
