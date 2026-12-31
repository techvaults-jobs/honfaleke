"use server";

import { verifySecret } from "@/lib/hash";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { rateLimited } from "@/lib/ratelimit";
import { endSessions, logEvent, readFieldAccess, writeFieldAccess } from "@/lib/security";

export type SecurityState = { error?: string; ok?: string } | undefined;

const id = z.string().min(1).max(64);

function done(ok: string): SecurityState {
  revalidatePath("/monitor/security");
  return { ok };
}

/** Signs one device out now. */
export async function endSessionAction(_: SecurityState, form: FormData): Promise<SecurityState> {
  const admin = await requireAdmin({ write: true });
  const sessionId = id.safeParse(form.get("sessionId")).data;
  const s = sessionId && (await prisma.session.findUnique({ where: { id: sessionId } }));
  if (!s || s.endedAt) return { error: "That device is already signed out." };
  await endSessions({ id: s.id }, `Signed out by ${admin.name}`);
  await logEvent("SESSION_ENDED", { agentId: s.agentId, adminId: s.adminId ?? admin.id, sessionId: s.id, deviceId: s.deviceId, device: s.device, ip: s.ip, detail: `Signed out by ${admin.name}` });
  return done("Device signed out.");
}

/** Signs a device out and bars it from signing in to any agent account. */
export async function blockDeviceAction(_: SecurityState, form: FormData): Promise<SecurityState> {
  const admin = await requireAdmin({ write: true });
  const sessionId = id.safeParse(form.get("sessionId")).data;
  const s = sessionId && (await prisma.session.findUnique({ where: { id: sessionId } }));
  if (!s) return { error: "Session not found." };
  if (s.kind === "ADMIN") return { error: "Back-office devices cannot be blocked here. Sign the device out and reset that person's password." };
  const reason = String(form.get("reason") ?? "").trim().slice(0, 200) || null;
  await prisma.blockedDevice.upsert({ where: { deviceId: s.deviceId }, create: { deviceId: s.deviceId, reason, blockedBy: admin.name }, update: { reason, blockedBy: admin.name } });
  await endSessions({ deviceId: s.deviceId, kind: "AGENT" }, "This device was blocked by the situation room");
  await logEvent("DEVICE_BLOCKED", { agentId: s.agentId, adminId: admin.id, deviceId: s.deviceId, device: s.device, ip: s.ip, detail: `Blocked by ${admin.name}${reason ? `: ${reason}` : ""}` });
  return done("Device blocked and signed out.");
}

export async function unblockDeviceAction(form: FormData) {
  const admin = await requireAdmin({ write: true });
  const deviceId = id.safeParse(form.get("deviceId")).data;
  if (!deviceId) return;
  await prisma.blockedDevice.delete({ where: { deviceId } }).catch(() => {});
  await logEvent("DEVICE_UNBLOCKED", { adminId: admin.id, deviceId, detail: `Unblocked by ${admin.name}` });
  revalidatePath("/monitor/security");
}

/** Opens or closes the agent app. Needs the admin's own password. */
export async function setFieldAccessAction(_: SecurityState, form: FormData): Promise<SecurityState> {
  const admin = await requireAdmin({ write: true });
  if (rateLimited(`access:${admin.id}`, 10, 15 * 60_000)) return { error: "Too many attempts. Wait 15 minutes." };
  const user = await prisma.adminUser.findUniqueOrThrow({ where: { id: admin.id } });
  if (!(await verifySecret(String(form.get("password") ?? ""), user.passwordHash)).ok) return { error: "Your password is not correct." };

  const current = await readFieldAccess();
  const intent = form.get("intent");
  const stamp = { changedAt: new Date().toISOString(), changedBy: admin.name };

  if (intent === "close") {
    if (String(form.get("confirm") ?? "").trim().toUpperCase() !== "CLOSE") return { error: "Type CLOSE to confirm." };
    const message = String(form.get("message") ?? "").trim().slice(0, 300) || null;
    await writeFieldAccess({ open: false, message, closeAt: null, ...stamp });
    const ended = await endSessions({ kind: "AGENT" }, "Agent reporting has been closed by the situation room.");
    await logEvent("ACCESS_CLOSED", { adminId: admin.id, detail: `Closed by ${admin.name}; ${ended} device${ended === 1 ? "" : "s"} signed out.` });
    return done(`Agent app closed. ${ended} device${ended === 1 ? "" : "s"} signed out.`);
  }
  if (intent === "open") {
    if (current.forced) return { error: "The app is closed by the server setting FIELD_ACCESS=closed. Remove it on Railway to reopen." };
    await writeFieldAccess({ open: true, message: null, closeAt: null, ...stamp });
    await logEvent("ACCESS_OPENED", { adminId: admin.id, detail: `Opened by ${admin.name}` });
    return done("Agent app open. Agents can sign in again.");
  }
  if (intent === "schedule") {
    // datetime-local, entered in Lagos time (UTC+1, no daylight saving).
    const raw = String(form.get("closeAt") ?? "");
    const at = raw ? Date.parse(`${raw}:00+01:00`) : NaN;
    if (raw && (!Number.isFinite(at) || at <= Date.now())) return { error: "Choose a time in the future." };
    const closeAt = raw ? new Date(at).toISOString() : null;
    await writeFieldAccess({ open: current.open, message: current.message, closeAt, ...stamp });
    await logEvent(closeAt ? "ACCESS_CLOSED" : "ACCESS_OPENED", { adminId: admin.id, detail: closeAt ? `Scheduled to close at ${raw} (Lagos) by ${admin.name}` : `Scheduled close removed by ${admin.name}` });
    return done(closeAt ? "The agent app will close by itself at that time." : "Scheduled close removed.");
  }
  return { error: "Unknown action." };
}
