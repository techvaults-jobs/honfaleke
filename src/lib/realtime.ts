// In-process event bus behind the live stream (/api/stream). The app runs as
// one Railway instance, so every open browser is connected to this process.
// Messages are saved in Postgres first, so a browser that was disconnected
// catches up from the database when it reconnects; the bus only makes
// delivery instant. Moving to several instances would mean swapping this for
// Postgres LISTEN/NOTIFY with the same publish/subscribe shape.
import { EventEmitter } from "node:events";

export type Audience = { audience: "ALL" | "WARD" | "UNIT" | "AGENT"; wardId?: string | null; pollingUnitId?: string | null; agentId?: string | null };

export type LiveEvent =
  | { type: "announcement"; id: string; title: string; body: string; priority: "NORMAL" | "URGENT"; to: Audience }
  | {
      type: "concern";
      id: string;
      action: "new" | "status" | "message";
      status: string;
      severity: string;
      title: string; // e.g. "Violence · RA02/014"
      body: string;
      agentId: string | null;
      fromAgent: boolean; // who caused this event, so nobody is told about their own action
    }
  | { type: "report"; pollingUnitId: string }
  /** A device's session ended: that device signs out; the back office refreshes. */
  | { type: "session"; sessionId: string; reason: string }
  /** The agent app was opened or closed by the back office. */
  | { type: "access"; open: boolean }
  /** Something was added to the security log. */
  | { type: "security"; alert?: string };

export type Listener =
  | { kind: "agent"; id: string; sessionId: string; wardId: string | null; pollingUnitId: string | null }
  | { kind: "admin"; id: string; sessionId: string };

const g = globalThis as unknown as { liveBus?: EventEmitter };
const bus = (g.liveBus ??= new EventEmitter().setMaxListeners(0));

/** Sessions with a live connection open right now (one process, so this is complete). */
const online: Map<string, number> = ((globalThis as unknown as { liveOnline?: Map<string, number> }).liveOnline ??= new Map());

export function markOnline(sessionId: string, delta: 1 | -1) {
  const n = (online.get(sessionId) ?? 0) + delta;
  if (n > 0) online.set(sessionId, n);
  else online.delete(sessionId);
}

export function onlineSessions(): ReadonlySet<string> {
  return new Set(online.keys());
}

export function publish(e: LiveEvent) {
  bus.emit("event", e);
}

export function subscribe(fn: (e: LiveEvent) => void) {
  bus.on("event", fn);
  return () => void bus.off("event", fn);
}

export function reaches(to: Audience, l: Extract<Listener, { kind: "agent" }>) {
  if (to.audience === "ALL") return true;
  if (to.audience === "WARD") return !!to.wardId && to.wardId === l.wardId;
  if (to.audience === "UNIT") return !!to.pollingUnitId && to.pollingUnitId === l.pollingUnitId;
  return to.agentId === l.id;
}

/** Whether a listener should receive an event at all. */
export function isFor(e: LiveEvent, l: Listener) {
  if (e.type === "announcement") return l.kind === "agent" && reaches(e.to, l);
  if (e.type === "concern") return l.kind === "admin" ? e.fromAgent : !e.fromAgent && e.agentId === l.id;
  if (e.type === "session") return l.kind === "admin" || e.sessionId === l.sessionId;
  if (e.type === "access") return true;
  return l.kind === "admin";
}
