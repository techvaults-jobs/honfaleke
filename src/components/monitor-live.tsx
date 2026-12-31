"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";
import { toast } from "sonner";
import { alertSound, LiveDot, PushToggle, useLiveStream } from "@/components/live";

/**
 * The back office's live connection: pops new concerns and agent replies as
 * they happen and re-renders the current page so counts and lists stay
 * current. Reports only trigger a quiet refresh, at most every few seconds.
 */
export function MonitorLive({ base, pushKey }: { base: string; pushKey: string | null }) {
  const router = useRouter();
  const last = useRef(0);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshSoon = () => {
    const wait = Math.max(0, 4000 - (Date.now() - last.current));
    if (pending.current) return;
    pending.current = setTimeout(() => {
      pending.current = null;
      last.current = Date.now();
      router.refresh();
    }, wait);
  };

  const state = useLiveStream(
    "monitor",
    (e) => {
      if (e.type === "report" || e.type === "session" || e.type === "access") return refreshSoon();
      if (e.type === "security") {
        if (e.alert) {
          alertSound(true);
          toast.warning(e.alert, { action: { label: "Review", onClick: () => router.push(`${base}/security`) }, duration: 20_000 });
        }
        return refreshSoon();
      }
      if (e.type !== "concern") return;
      const open = { label: "Open", onClick: () => router.push(`${base}/concerns/${e.id}`) };
      if (e.action === "new") {
        const danger = e.severity === "CRITICAL";
        alertSound(danger || e.severity === "HIGH");
        const opts = { description: e.body, action: open, duration: danger ? Infinity : 12_000 };
        if (danger) toast.error(`Danger now · ${e.title}`, opts);
        else toast.warning(`New concern · ${e.title}`, opts);
      } else if (e.action === "message") {
        alertSound();
        toast.info(`Agent replied · ${e.title}`, { description: e.body, action: open });
      }
      router.refresh();
    },
    () => router.refresh(),
  );

  return (
    <div className="flex items-center gap-2">
      <LiveDot state={state} className="text-muted-foreground" />
      <PushToggle app="monitor" publicKey={pushKey} variant="icon" />
    </div>
  );
}
