"use server";

import { verifySecret } from "@/lib/hash";
import { hashPin } from "@/lib/pin";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { currentAgent, currentAgentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { FIGURE_KEYS, REGISTER_MAX, reportProblem, type Figures } from "@/lib/figures";
import { getBase } from "@/lib/hosts";
import { normalisePhone } from "@/lib/phone";
import { rateLimited } from "@/lib/ratelimit";
import { announcementsFor, raiseConcern, replyToConcern } from "@/lib/messaging";
import { recordReport } from "@/lib/reports";
import { currentDeviceId, endSessions, fieldIsOpen, isDeviceBlocked, logEvent, openSession, readFieldAccess, requestMeta } from "@/lib/security";
import { clearSession, createSession } from "@/lib/session";
import { savePhoto } from "@/lib/uploads";

export type FormState = { error?: string; ok?: string } | undefined;

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}

export async function loginAgent(_: FormState, form: FormData): Promise<FormState> {
  const phone = normalisePhone(String(form.get("phone") ?? ""));
  const pin = String(form.get("pin") ?? "").trim();
  if (!phone || !/^\d{6}$/.test(pin)) return { error: "Enter your phone number and 6-digit PIN." };
  if (!(await fieldIsOpen())) return { error: (await readFieldAccess()).message || "Agent reporting has closed. Thank you for your service." };
  // Many phones share one public address on Nigerian mobile networks, so the
  // per-address limit is generous; each account also locks after 5 wrong PINs.
  if (rateLimited(`agent-login:${await clientIp()}`, 300, 15 * 60_000))
    return { error: "Too many attempts. Wait 15 minutes and try again." };

  const meta = await requestMeta();
  const agent = await prisma.agent.findUnique({ where: { phone } });
  if (!agent || agent.status !== "ACTIVE") return { error: "Phone number or PIN is not correct." };
  if (agent.lockedUntil && agent.lockedUntil > new Date())
    return { error: "Too many wrong PINs. Call your coordinator to reset it." };
  const device = await currentDeviceId();

  const check = await verifySecret(pin, agent.pinHash);
  if (!check.ok) {
    const failed = agent.failedLogins + 1;
    const locked = failed >= 5;
    await prisma.agent.update({
      where: { id: agent.id },
      data: { failedLogins: failed, lockedUntil: locked ? new Date(Date.now() + 15 * 60_000) : null },
    });
    await logEvent(locked ? "LOCKED_OUT" : "SIGN_IN_FAILED", { agentId: agent.id, deviceId: device, device: meta.device, ip: meta.ip, detail: `Wrong PIN (${failed} in a row)` });
    return { error: "Phone number or PIN is not correct." };
  }
  // Checked only after a correct PIN, so the message never reveals which numbers have accounts.
  if (await isDeviceBlocked(device)) {
    await logEvent("BLOCKED_DEVICE_TRIED", { agentId: agent.id, deviceId: device, device: meta.device, ip: meta.ip });
    return { error: "This phone has been blocked by the situation room. Call your coordinator." };
  }
  await prisma.agent.update({
    where: { id: agent.id },
    data: { failedLogins: 0, lockedUntil: null, lastSeenAt: new Date(), ...(check.upgrade ? { pinHash: await hashPin(pin) } : {}) },
  });
  await createSession("agent", agent.id, await openSession("AGENT", agent.id));
  redirect((await getBase("field")) || "/");
}

export async function logoutAgent() {
  const s = await currentAgentSession();
  if (s) {
    await endSessions({ id: s.sessionId }, "Signed out");
    await logEvent("SIGNED_OUT", { agentId: s.agent.id, sessionId: s.sessionId });
  }
  await clearSession("agent");
  redirect(`${await getBase("field")}/login`);
}

const count = z.number().int().min(0).max(REGISTER_MAX).nullable().optional();

const reportSchema = z.object({
  clientId: z.string().uuid(),
  capturedAt: z.string().datetime(),
  registered: count,
  accredited: count,
  votesCast: count,
  votesFor: count,
  votesAgainst: count,
  rejected: count,
  isFinal: z.boolean().optional(),
  note: z.string().max(500).nullable().optional(),
});

export type ReportInput = z.infer<typeof reportSchema>;

/** Plain-object input so the phone can queue it while offline and resend. */
export async function submitReport(input: ReportInput): Promise<{ ok: true } | { ok: false; error: string; retry?: boolean }> {
  const agent = await currentAgent();
  if (!agent) return { ok: false, error: "You are signed out. Sign in again." };
  if (!agent.pollingUnitId) return { ok: false, error: "You have no polling unit yet. Call your coordinator." };
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Numbers must be whole numbers from 0." };
  const d = parsed.data;
  const hasFigure = [d.registered, d.accredited, d.votesCast, d.votesFor, d.votesAgainst, d.rejected].some((v) => v != null);
  if (!hasFigure && !d.note) return { ok: false, error: "Nothing to send." };

  if (rateLimited(`report:${agent.id}`, 60, 60_000)) return { ok: false, error: "Too many sends in one minute. Wait a moment and send again." };
  const unit = await prisma.pollingUnit.findUniqueOrThrow({ where: { id: agent.pollingUnitId } });
  // A final count is locked for agents; only the back office can change it.
  if (unit.isFinal) return { ok: false, error: "The final count for your unit is already in. Call the situation room to correct it." };
  const sent: Partial<Figures> = {};
  for (const k of FIGURE_KEYS) if (d[k] != null) sent[k] = d[k];
  const merged = Object.fromEntries(FIGURE_KEYS.map((k) => [k, sent[k] ?? unit[k]])) as Figures;
  const problem = reportProblem(sent, merged, d.isFinal);
  if (problem) return { ok: false, error: problem };

  // Trust the phone's clock for ordering, but not if it is in the future.
  const captured = new Date(Math.min(new Date(d.capturedAt).getTime(), Date.now()));
  await recordReport({ ...d, capturedAt: captured, pollingUnitId: agent.pollingUnitId, agentId: agent.id });
  await prisma.agent.update({ where: { id: agent.id }, data: { lastSeenAt: new Date() } });
  return { ok: true };
}

export async function submitPhoto(_: FormState, form: FormData): Promise<FormState> {
  const agent = await currentAgent();
  if (!agent?.pollingUnitId) return { error: "You are signed out or have no polling unit." };
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "Take or choose a picture first." };
  if (rateLimited(`photo:${agent.id}`, 30, 10 * 60_000)) return { error: "Too many pictures in a short time. Wait a few minutes." };
  const kind = z.enum(["INCIDENT", "RESULT_SHEET", "GENERAL"]).catch("GENERAL").parse(form.get("kind"));
  const comment = String(form.get("comment") ?? "").trim().slice(0, 1000) || null;
  const clientId = z.string().uuid().safeParse(form.get("clientId")).data ?? null;
  const capturedRaw = z.string().datetime().safeParse(form.get("capturedAt")).data;
  const capturedAt = capturedRaw ? new Date(Math.min(Date.parse(capturedRaw), Date.now())) : null;
  // A phone that was offline may send the same picture twice.
  if (clientId && (await prisma.photo.findFirst({ where: { clientId }, select: { id: true } }))) return { ok: "Picture already received." };
  try {
    const saved = await savePhoto(file);
    await prisma.photo.create({ data: { ...saved, kind, comment, clientId, capturedAt, pollingUnitId: agent.pollingUnitId, agentId: agent.id } });
    await prisma.pollingUnit.update({ where: { id: agent.pollingUnitId }, data: { lastReportAt: new Date() } });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Upload failed. Try again." };
  }
  return { ok: "Picture sent. Thank you." };
}

const concernSchema = z.object({
  clientId: z.string().uuid(),
  category: z.enum(["VIOLENCE", "BALLOT_SNATCHING", "VOTE_BUYING", "INTIMIDATION", "BVAS_FAILURE", "MATERIALS", "OFFICIALS_ABSENT", "OTHER"]),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  body: z.string().trim().min(3).max(1000),
});

export type ConcernInput = z.infer<typeof concernSchema>;

/** Plain-object input, like reports, so a phone can queue it offline and resend. */
export async function submitConcern(input: ConcernInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const agent = await currentAgent();
  if (!agent?.pollingUnitId) return { ok: false, error: "You are signed out or have no polling unit." };
  const d = concernSchema.safeParse(input);
  if (!d.success) return { ok: false, error: "Choose what happened and describe it in a few words." };
  if (rateLimited(`concern:${agent.id}`, 20, 10 * 60_000)) return { ok: false, error: "Too many concerns in a short time. Call your coordinator." };
  await raiseConcern({ ...d.data, agentId: agent.id, pollingUnitId: agent.pollingUnitId });
  return { ok: true };
}

export async function replyAsAgent(concernId: string, body: string): Promise<{ ok: boolean; error?: string }> {
  const agent = await currentAgent();
  if (!agent) return { ok: false, error: "You are signed out." };
  if (typeof concernId !== "string" || typeof body !== "string" || concernId.length > 64) return { ok: false, error: "Concern not found." };
  if (rateLimited(`reply:${agent.id}`, 30, 10 * 60_000)) return { ok: false, error: "Too many messages in a short time." };
  const text = body.trim().slice(0, 1000);
  if (!text) return { ok: false, error: "Type a message." };
  const mine = await prisma.concern.findFirst({ where: { id: concernId, agentId: agent.id }, select: { id: true } });
  if (!mine) return { ok: false, error: "Concern not found." };
  await replyToConcern({ concernId, body: text, fromAgentId: agent.id });
  return { ok: true };
}

/** Marks announcements read; only ones actually addressed to this agent. */
export async function markAnnouncementsRead(ids: string[]): Promise<void> {
  const agent = await currentAgent();
  if (!agent || !Array.isArray(ids) || !ids.length) return;
  ids = ids.filter((id): id is string => typeof id === "string" && id.length <= 64);
  const mine = await prisma.announcement.findMany({ where: { id: { in: ids.slice(0, 200) }, ...announcementsFor(agent) }, select: { id: true } });
  await prisma.announcementRead.createMany({ data: mine.map((a) => ({ announcementId: a.id, agentId: agent.id })), skipDuplicates: true });
}
