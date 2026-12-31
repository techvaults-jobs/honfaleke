// Sessions, devices and the agent-access switch.
//
// Every sign-in creates a Session row for that device; the cookie names the
// row. An agent account may be signed in on one device only: signing in on a
// second device ends the first session (that phone is told at once over the
// live stream) and is recorded as NEW_DEVICE so the back office sees it.
// The back office can end any session, bar a device, or close the agent app
// for everyone (the "kill switch"); FIELD_ACCESS=closed in the environment
// closes it even if the database setting says open.
import { randomUUID } from "node:crypto";
import type { Prisma, SecurityEventKind, SessionKind } from "@prisma/client";
import { cookies, headers } from "next/headers";
import { prisma } from "./db";
import { publish } from "./realtime";

export const DEVICE_COOKIE = "fm_device";

/** "Android · Chrome", "iPhone · Safari", "Windows · Edge"… from the user agent. */
export function describeDevice(ua: string) {
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X|Macintosh/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "Unknown device";
  const model = /Android[^;)]*;\s*([^;)]+?)(?:\s+Build|\))/.exec(ua)?.[1]?.trim();
  const browser = /SamsungBrowser/.test(ua) ? "Samsung Internet" : /OPR\/|Opera/.test(ua) ? "Opera" : /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  return [os === "Android" && model && model !== "K" ? `${os} (${model})` : os, browser].join(" · ").slice(0, 80);
}

export async function requestMeta() {
  const h = await headers();
  const ua = (h.get("user-agent") ?? "").slice(0, 400);
  return { ip: h.get("x-forwarded-for")?.split(",")[0].trim() || "local", userAgent: ua, device: describeDevice(ua) };
}

/** This browser's device id, created on first sign-in and kept for a year. */
async function deviceId() {
  const jar = await cookies();
  const existing = jar.get(DEVICE_COOKIE)?.value;
  if (existing && /^[0-9a-f-]{36}$/.test(existing)) return existing;
  const id = randomUUID();
  jar.set(DEVICE_COOKIE, id, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 400 * 24 * 3600 });
  return id;
}

export async function currentDeviceId() {
  return (await cookies()).get(DEVICE_COOKIE)?.value ?? null;
}

/** Events the back office is alerted to as they happen. */
const ALERT: Partial<Record<SecurityEventKind, string>> = {
  NEW_DEVICE: "Account signed in on a different device",
  BLOCKED_DEVICE_TRIED: "A blocked device tried to sign in",
  LOCKED_OUT: "Account locked after wrong PINs",
};

export async function logEvent(kind: SecurityEventKind, data: Omit<Prisma.SecurityEventUncheckedCreateInput, "kind"> = {}) {
  let who: string | undefined;
  try {
    const row = await prisma.securityEvent.create({
      data: { kind, ...data, detail: data.detail?.slice(0, 500) },
      select: { agent: { select: { name: true } }, admin: { select: { name: true } } },
    });
    who = row.agent?.name ?? row.admin?.name;
  } catch (e) {
    console.error("[security] could not record event", kind, e);
  }
  publish({ type: "security", alert: ALERT[kind] && `${ALERT[kind]}${who ? ` · ${who}` : ""}` });
}

export async function isDeviceBlocked(id: string | null) {
  return !!id && !!(await prisma.blockedDevice.findUnique({ where: { deviceId: id }, select: { deviceId: true } }));
}

/**
 * Starts a session for this device and returns its id for the cookie. For
 * agents, any other open session on the account is ended first.
 */
export async function openSession(kind: SessionKind, userId: string) {
  const meta = await requestMeta();
  const device = await deviceId();
  const owner = kind === "AGENT" ? { agentId: userId } : { adminId: userId };

  if (kind === "AGENT") {
    const others = await prisma.session.findMany({ where: { agentId: userId, endedAt: null }, select: { id: true, deviceId: true, device: true } });
    if (others.length) {
      await prisma.session.updateMany({ where: { id: { in: others.map((o) => o.id) } }, data: { endedAt: new Date(), endReason: "Signed in on another device" } });
      for (const o of others) publish({ type: "session", sessionId: o.id, reason: "Your account was signed in on another phone." });
    }
    const switched = others.find((o) => o.deviceId !== device);
    if (switched)
      await logEvent("NEW_DEVICE", { ...owner, deviceId: device, device: meta.device, ip: meta.ip, detail: `Was on ${switched.device}; that device was signed out.` });
  }

  const session = await prisma.session.create({ data: { kind, ...owner, deviceId: device, device: meta.device, userAgent: meta.userAgent, ip: meta.ip } });
  await logEvent("SIGN_IN", { ...owner, sessionId: session.id, deviceId: device, device: meta.device, ip: meta.ip });
  return session.id;
}

/** Ends sessions and tells the devices at once. */
export async function endSessions(where: Prisma.SessionWhereInput, reason: string) {
  const open = await prisma.session.findMany({ where: { ...where, endedAt: null }, select: { id: true } });
  if (!open.length) return 0;
  await prisma.session.updateMany({ where: { id: { in: open.map((s) => s.id) } }, data: { endedAt: new Date(), endReason: reason } });
  for (const s of open) publish({ type: "session", sessionId: s.id, reason });
  return open.length;
}

const SEEN_EVERY_MS = 60_000;

/** Marks a session as active, at most once a minute so busy pages stay cheap. */
export function touchSession(s: { id: string; lastSeenAt: Date }) {
  if (Date.now() - s.lastSeenAt.getTime() < SEEN_EVERY_MS) return;
  prisma.session.update({ where: { id: s.id }, data: { lastSeenAt: new Date() } }).catch(() => {});
}

/* ---------- Agent access (kill switch) ---------- */

export type FieldAccess = {
  open: boolean;
  /** Shown to agents while closed. */
  message: string | null;
  /** Closes by itself at this time (ISO), if set. */
  closeAt: string | null;
  changedAt: string | null;
  changedBy: string | null;
  /** Closed by FIELD_ACCESS=closed in the environment; cannot be reopened from the app. */
  forced: boolean;
};

const ACCESS_KEY = "field_access";
const DEFAULT_ACCESS: FieldAccess = { open: true, message: null, closeAt: null, changedAt: null, changedBy: null, forced: false };
const g = globalThis as unknown as { fieldAccess?: { value: FieldAccess; at: number } };

/** The stored setting (cached for a few seconds; every request asks). */
export async function readFieldAccess(): Promise<FieldAccess> {
  if (g.fieldAccess && Date.now() - g.fieldAccess.at < 5000) return g.fieldAccess.value;
  const row = await prisma.appSetting.findUnique({ where: { key: ACCESS_KEY } });
  const value = { ...DEFAULT_ACCESS, ...((row?.value as Partial<FieldAccess> | null) ?? {}), forced: process.env.FIELD_ACCESS === "closed" };
  g.fieldAccess = { value, at: Date.now() };
  return value;
}

/** Whether agents may use the app right now. */
export async function fieldIsOpen() {
  const a = await readFieldAccess();
  return !a.forced && a.open && !(a.closeAt && Date.now() >= Date.parse(a.closeAt));
}

export async function writeFieldAccess(next: Omit<FieldAccess, "forced">) {
  await prisma.appSetting.upsert({ where: { key: ACCESS_KEY }, create: { key: ACCESS_KEY, value: next, updatedBy: next.changedBy }, update: { value: next, updatedBy: next.changedBy } });
  g.fieldAccess = undefined;
  const open = await fieldIsOpen();
  publish({ type: "access", open });
  return open;
}
