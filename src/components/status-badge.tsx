import { STATUS_LABEL, type UnitStatus } from "@/lib/figures";

const TONE: Record<UnitStatus, string> = {
  NO_AGENT: "bg-danger-soft text-danger",
  AWAITING: "bg-muted text-foreground",
  REPORTING: "bg-success-soft text-success",
  STALE: "bg-warning-soft text-warning",
  FINAL: "bg-brand-800 text-white",
};

export function StatusBadge({ status }: { status: UnitStatus }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}
