import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  danger: { cls: "border-danger/20 bg-danger-soft text-danger", Icon: AlertTriangle },
  warning: { cls: "border-warning/20 bg-warning-soft text-warning", Icon: AlertTriangle },
  success: { cls: "border-success/20 bg-success-soft text-success", Icon: CheckCircle2 },
  info: { cls: "border-primary/15 bg-primary-soft text-primary", Icon: Info },
};

export function Alert({ tone = "info", children, className }: { tone?: keyof typeof TONES; children: React.ReactNode; className?: string }) {
  const { cls, Icon } = TONES[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex gap-2.5 rounded-xl border p-3 text-sm font-medium", cls, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
