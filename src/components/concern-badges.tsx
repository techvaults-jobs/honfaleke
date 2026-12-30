import { SEVERITY_LABEL, STATUS_LABEL } from "@/lib/messaging";
import { cn } from "@/lib/utils";
import type { ConcernStatus, Severity } from "@prisma/client";

const SEV: Record<Severity, string> = {
  CRITICAL: "bg-danger text-white",
  HIGH: "bg-against/15 text-against",
  MEDIUM: "bg-warning-soft text-warning",
  LOW: "bg-muted text-muted-foreground",
};
const STAT: Record<ConcernStatus, string> = {
  OPEN: "bg-danger-soft text-danger",
  ACKNOWLEDGED: "bg-primary-soft text-primary",
  ESCALATED: "bg-gold-100 text-brand-900",
  RESOLVED: "bg-success-soft text-success",
};

export function SeverityBadge({ severity, className }: { severity: Severity; className?: string }) {
  return <span className={cn("inline-block rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap uppercase", SEV[severity], className)}>{SEVERITY_LABEL[severity]}</span>;
}

export function ConcernStatusBadge({ status }: { status: ConcernStatus }) {
  return <span className={cn("inline-block rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap", STAT[status])}>{status === "ACKNOWLEDGED" ? "Acknowledged" : STATUS_LABEL[status]}</span>;
}

/** wa.me wants the number in international form without +. */
export function whatsappLink(phone: string, text: string) {
  const intl = /^0\d{10}$/.test(phone) ? `234${phone.slice(1)}` : phone.replace(/\D/g, "");
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}
