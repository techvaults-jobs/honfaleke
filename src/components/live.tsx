"use client";

import { BellOff, BellRing } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { savePushSubscription } from "@/lib/push-actions";
import type { LiveEvent } from "@/lib/realtime";
import { cn } from "@/lib/utils";

export type LiveState = "connecting" | "live" | "offline";

/** Why this device was signed out, shown once on the sign-in page. */
export const SIGNED_OUT_KEY = "fm_signed_out_reason";

/**
 * Keeps one live connection to /api/stream open and hands each event to
 * onEvent. The browser reconnects by itself; onReconnect lets the page
 * re-read anything it missed while the line was down.
 */
export function useLiveStream(app: "field" | "monitor", onEvent: (e: LiveEvent) => void, onReconnect?: () => void) {
  const [state, setState] = useState<LiveState>("connecting");
  const handler = useRef(onEvent);
  const reconnect = useRef(onReconnect);
  useEffect(() => {
    handler.current = onEvent;
    reconnect.current = onReconnect;
  });
  useEffect(() => {
    let es: EventSource | null = null;
    let opened = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const connect = () => {
      es = new EventSource(`/api/stream?app=${app}`);
      es.addEventListener("ready", () => {
        setState("live");
        if (opened) reconnect.current?.();
        opened = true;
      });
      // This device's session was ended: say why on the sign-in page.
      es.addEventListener("signedout", (m) => {
        es?.close();
        clearTimeout(retry);
        let reason = "You were signed out.";
        try {
          reason = JSON.parse((m as MessageEvent).data).reason || reason;
          sessionStorage.setItem(SIGNED_OUT_KEY, reason);
        } catch {}
        const prefix = `/${app}`;
        // A full page load, so nothing from the ended session stays in memory.
        window.location.replace(`${location.pathname.startsWith(prefix) ? prefix : ""}/login`);
      });
      for (const t of ["announcement", "concern", "report", "session", "security", "access"] as const)
        es.addEventListener(t, (m) => {
          try {
            handler.current(JSON.parse((m as MessageEvent).data));
          } catch {}
        });
      es.onerror = () => {
        setState("offline");
        // A 401 (signed out) closes the stream for good; try again slowly.
        if (es?.readyState === EventSource.CLOSED) retry = setTimeout(connect, 15_000);
      };
    };
    connect();
    return () => {
      clearTimeout(retry);
      es?.close();
    };
  }, [app]);
  return state;
}

/** A short two-tone alert, made in the browser (no sound file to download). */
export function alertSound(urgent = false) {
  try {
    const ctx = new AudioContext();
    const tones = urgent ? [880, 660, 880, 660] : [660, 880];
    tones.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f;
      o.connect(g).connect(ctx.destination);
      const t = ctx.currentTime + i * 0.18;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.start(t);
      o.stop(t + 0.17);
    });
    setTimeout(() => ctx.close(), 1200);
  } catch {}
  try {
    navigator.vibrate?.(urgent ? [300, 120, 300, 120, 300] : [150]);
  } catch {}
}

export function LiveDot({ state, className }: { state: LiveState; className?: string }) {
  const label = state === "live" ? "Live" : state === "connecting" ? "Connecting" : "Reconnecting";
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold", className)} title={state === "live" ? "Messages arrive instantly" : "Trying to reconnect"}>
      <span className="relative flex size-2">
        {state === "live" && <span className="absolute inline-flex size-full animate-ping rounded-full bg-for opacity-60" />}
        <span className={cn("relative inline-flex size-2 rounded-full", state === "live" ? "bg-for" : state === "connecting" ? "bg-gold-500" : "bg-danger")} />
      </span>
      {label}
    </span>
  );
}

function b64ToBytes(b64: string) {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

/**
 * Asks once for notification permission and registers this phone or
 * browser for push, so alerts arrive even when the app is closed.
 */
export function PushToggle({ app, publicKey, variant = "button", className }: { app: "field" | "monitor"; publicKey: string | null; variant?: "button" | "icon" | "card"; className?: string }) {
  const [status, setStatus] = useState<"unknown" | "unsupported" | "off" | "on" | "blocked">("unknown");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const t = setTimeout(async () => {
      if (!publicKey || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setStatus("unsupported");
      if (Notification.permission === "denied") return setStatus("blocked");
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        // Re-save in case it belonged to someone else who used this phone.
        savePushSubscription(app, sub.toJSON()).catch(() => {});
        setStatus("on");
      } else setStatus("off");
    }, 0);
    return () => clearTimeout(t);
  }, [app, publicKey]);

  async function enable() {
    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setStatus(perm === "denied" ? "blocked" : "off");
        return;
      }
      const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey!) });
      const res = await savePushSubscription(app, sub.toJSON());
      if (!res.ok) throw new Error();
      setStatus("on");
      toast.success("Alerts are on. You will be notified even when the app is closed.");
    } catch {
      toast.error("Could not turn on alerts on this device.");
    } finally {
      setBusy(false);
    }
  }

  if (status === "unknown" || status === "unsupported") return null;
  if (status === "on") {
    if (variant === "card") return null;
    return (
      <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold text-success", className)} title="Push alerts are on for this device">
        <BellRing className="size-4" /> {variant === "button" && "Alerts on"}
      </span>
    );
  }
  if (status === "blocked") {
    if (variant === "card") return null;
    return (
      <span className={cn("inline-flex items-center gap-1.5 text-xs text-muted-foreground", className)} title="Notifications are blocked in this browser's settings">
        <BellOff className="size-4" /> {variant === "button" && "Alerts blocked"}
      </span>
    );
  }
  if (variant === "card")
    return (
      <div className={cn("flex items-center gap-3 rounded-2xl border border-primary/15 bg-primary-soft p-3", className)}>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-gold-500"><BellRing className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-brand-900">Turn on alerts</p>
          <p className="text-xs text-muted-foreground">Get urgent messages even when the app is closed.</p>
        </div>
        <button onClick={enable} disabled={busy} className="rounded-xl bg-primary px-3.5 py-2 text-sm font-bold text-white disabled:opacity-60">{busy ? "…" : "Turn on"}</button>
      </div>
    );
  return (
    <button onClick={enable} disabled={busy} className={cn("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary-soft disabled:opacity-60", className)} title="Get alerts even when this tab is closed">
      <BellRing className="size-4" /> {variant === "button" && (busy ? "Turning on…" : "Turn on alerts")}
    </button>
  );
}
