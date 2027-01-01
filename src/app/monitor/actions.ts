"use server";

import { hashSecret, verifySecret } from "@/lib/hash";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentAdminSession, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readElections } from "@/lib/election-settings";
import { parseElection } from "@/lib/elections";
import { FIGURE_KEYS, parseCount, type Figures } from "@/lib/figures";
import { getBase } from "@/lib/hosts";
import { normalisePhone } from "@/lib/phone";
import { checkImport, MAX_IMPORT_ROWS, runImport, type CheckedRow, type ImportResult, type ImportRow } from "@/lib/agent-import";
import { agentPinHash, readAgentPin, setAgentPin } from "@/lib/agent-pin";
import { isWeakPin } from "@/lib/pin-rules";
import { rateLimited } from "@/lib/ratelimit";
import { recordReport } from "@/lib/reports";
import { endSessions, logEvent, openSession, requestMeta } from "@/lib/security";
import { clearSession, createSession } from "@/lib/session";
import { resolveUnitRef } from "@/lib/unit-ref";

export type ActionState = { error?: string; ok?: string; pin?: string; phone?: string } | undefined;

let dummyHash: string | undefined;

export async function loginAdmin(_: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (rateLimited(`admin-login:${ip}`, 30, 15 * 60_000) || rateLimited(`admin-login:${email}`, 10, 15 * 60_000))
    return { error: "Too many attempts. Wait 15 minutes." };
  const user = await prisma.adminUser.findUnique({ where: { email } });
  // Compare even when the user is missing so timing does not reveal emails.
  dummyHash ??= await hashSecret("not-a-real-password", "password");
  const check = await verifySecret(password, user?.passwordHash ?? dummyHash);
  const ok = !!user && check.ok;
  if (!user || !ok) {
    const meta = await requestMeta();
    await logEvent("SIGN_IN_FAILED", { adminId: user?.id, device: meta.device, ip: meta.ip, detail: user ? "Back office: wrong password" : `Back office: unknown email ${email.slice(0, 80)}` });
    return { error: "Email or password is not correct." };
  }
  if (check.upgrade) await prisma.adminUser.update({ where: { id: user.id }, data: { passwordHash: await hashSecret(password, "password") } });
  await createSession("admin", user.id, await openSession("ADMIN", user.id));
  redirect((await getBase("monitor")) || "/");
}

export async function logoutAdmin() {
  const s = await currentAdminSession();
  if (s) {
    await endSessions({ id: s.sessionId }, "Signed out");
    await logEvent("SIGNED_OUT", { adminId: s.admin.id, sessionId: s.sessionId });
  }
  await clearSession("admin");
  redirect(`${await getBase("monitor")}/login`);
}


function refresh() {
  revalidatePath("/monitor", "layout");
}

export type NewAgentRow = { name: string; phone: string; unit: string };
export type NewAgentResult = { name: string; phone: string; unitLabel: string; ok: boolean; message?: string };

/** Adds several agents at once. They all sign in with the shared agent PIN. */
export async function createAgents(rows: unknown): Promise<{ results?: NewAgentResult[]; pin?: string; error?: string }> {
  await requireAdmin({ write: true });
  const [hash, shared] = await Promise.all([agentPinHash(), readAgentPin()]);
  if (!hash || !shared) return { error: "Set the agent PIN first (top of this page)." };
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > 200) return { error: "Add between 1 and 200 agents at a time." };
  const clean = rows.map((r, i) => {
    const o = (r ?? {}) as Record<string, unknown>;
    return { line: i + 1, name: String(o.name ?? "").slice(0, 200), phone: String(o.phone ?? "").slice(0, 40), unit: String(o.unit ?? "").slice(0, 40) };
  });
  const checked = await checkImport(clean);
  const results: NewAgentResult[] = checked.map((r) => {
    if (r.status === "error") return { name: r.name, phone: r.phone, unitLabel: "", ok: false, message: r.message };
    if (r.status === "update") return { name: r.name, phone: r.phoneNorm!, unitLabel: r.unitLabel ?? "", ok: false, message: "An agent with this phone number already exists" };
    if (!r.unitId) return { name: r.name, phone: r.phoneNorm!, unitLabel: "", ok: false, message: "Choose the ward and polling unit" };
    return { name: r.name, phone: r.phoneNorm!, unitLabel: r.unitLabel!, ok: true };
  });
  const toCreate = checked.filter((r, i) => results[i].ok);
  if (toCreate.length) {
    await prisma.agent.createMany({ data: toCreate.map((r) => ({ name: r.name, phone: r.phoneNorm!, pinHash: hash, pollingUnitId: r.unitId })), skipDuplicates: true });
    refresh();
  }
  return { results, pin: shared.pin };
}

/** Sets or changes the one PIN every agent uses. Needs the admin's own password. */
export async function setAgentPinAction(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin({ write: true });
  if (rateLimited(`agent-pin:${admin.id}`, 10, 15 * 60_000)) return { error: "Too many attempts. Wait 15 minutes." };
  const pin = String(form.get("pin") ?? "").replace(/\D/g, "");
  if (!/^\d{6}$/.test(pin) || isWeakPin(pin)) return { error: "Use 6 digits that are hard to guess (not 123456, 111111, a date…). Tap “Suggest” for one." };
  if (pin !== String(form.get("confirm") ?? "").replace(/\D/g, "")) return { error: "The two PINs do not match." };
  const user = await prisma.adminUser.findUniqueOrThrow({ where: { id: admin.id } });
  if (!(await verifySecret(String(form.get("password") ?? ""), user.passwordHash)).ok) return { error: "Your password is not correct." };
  await setAgentPin(pin, admin);
  refresh();
  return { ok: "Agent PIN saved. Every agent now signs in with it; anyone signed in was signed out.", pin };
}

/** Clears a lock-out from wrong PINs and signs the agent's device out. */
export async function unlockAgent(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin({ write: true });
  const agent = await prisma.agent.findUnique({ where: { id: String(form.get("agentId")) } });
  if (!agent) return { error: "Agent not found." };
  await prisma.agent.update({ where: { id: agent.id }, data: { failedLogins: 0, lockedUntil: null } });
  await endSessions({ agentId: agent.id }, "Signed out by the situation room");
  refresh();
  return { ok: `${agent.name} can sign in again on any phone.` };
}

export async function updateAgent(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin({ write: true });
  const id = String(form.get("agentId"));
  const pollingUnitId = form.has("unit") ? await resolveUnitRef(String(form.get("unit"))) : undefined;
  if (pollingUnitId === "invalid") return { error: "Pick a unit from the list." };
  const status = form.get("status");
  await prisma.agent.update({
    where: { id },
    data: {
      ...(pollingUnitId !== undefined ? { pollingUnitId } : {}),
      ...(status === "ACTIVE" || status === "DISABLED" ? { status } : {}),
    },
  });
  if (status === "DISABLED") await endSessions({ agentId: id }, "Account disabled by the situation room");
  refresh();
  return { ok: "Saved." };
}

export async function correctUnit(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin({ write: true });
  const pollingUnitId = String(form.get("pollingUnitId"));
  // The back office may correct any of the three, even one closed to agents.
  const election = (await readElections()).find((e) => e.id === parseElection(form.get("election")));
  if (!election) return { error: "Choose the election." };
  const figures: Partial<Figures> = {};
  for (const k of FIGURE_KEYS) {
    const v = parseCount(form.get(k));
    if (v === "invalid") return { error: "Numbers must be whole numbers from 0." };
    if (v != null) figures[k] = v;
  }
  const note = String(form.get("note") ?? "").trim();
  if (!Object.keys(figures).length) return { error: "Enter at least one figure." };
  if (note.length < 3) return { error: "Say why you are correcting it (e.g. 'agent phoned in')." };
  await recordReport({ ...figures, pollingUnitId, election: election.id, adminId: admin.id, isFinal: form.get("isFinal") === "on", note });
  refresh();
  return { ok: "Saved. It is in the unit's history as a back-office entry." };
}

export async function createAdminUser(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin({ write: true });
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const name = String(form.get("name") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const role = form.get("role") === "ADMIN" ? "ADMIN" : "VIEWER";
  if (!/^\S+@\S+\.\S+$/.test(email) || name.length < 2) return { error: "Enter a name and a valid email." };
  if (password.length < 10) return { error: "Password must be at least 10 characters." };
  if (await prisma.adminUser.findUnique({ where: { email } })) return { error: "That email already has access." };
  await prisma.adminUser.create({ data: { email, name, role, passwordHash: await hashSecret(password, "password") } });
  refresh();
  return { ok: `${name} can now sign in.` };
}

function tempPassword() {
  // Readable when read out over the phone: no 0/O or 1/l.
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => abc[b % abc.length]).join("").replace(/(.{4})(?!$)/g, "$1-");
}

export async function changeOwnPassword(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  if (rateLimited(`pw-change:${me.id}`, 8, 15 * 60_000)) return { error: "Too many attempts. Wait 15 minutes." };
  if (next.length < 10) return { error: "New password must be at least 10 characters." };
  if (next !== String(form.get("confirm") ?? "")) return { error: "The two new passwords do not match." };
  if (next === current) return { error: "Choose a password different from the current one." };
  const user = await prisma.adminUser.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await verifySecret(current, user.passwordHash)).ok) return { error: "Current password is not correct." };
  await prisma.adminUser.update({ where: { id: me.id }, data: { passwordHash: await hashSecret(next, "password"), passwordChangedAt: new Date() } });
  // Sign out other devices; keep this one going with a fresh token.
  const mine = (await currentAdminSession())!.sessionId;
  await endSessions({ adminId: me.id, id: { not: mine } }, "Password changed");
  await createSession("admin", me.id, mine);
  return { ok: "Password changed. You were signed out on other devices." };
}

export async function resetMemberPassword(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin({ write: true });
  const id = String(form.get("userId"));
  if (id === me.id) return { error: "Use My account to change your own password." };
  const user = await prisma.adminUser.findUnique({ where: { id } });
  if (!user) return { error: "User not found." };
  const password = tempPassword();
  await prisma.adminUser.update({ where: { id }, data: { passwordHash: await hashSecret(password, "password"), passwordChangedAt: new Date() } });
  await endSessions({ adminId: id }, "Password reset by an admin");
  return { ok: `Temporary password for ${user.name}. Ask them to change it under My account.`, pin: password };
}

export async function removeAdminUser(form: FormData) {
  const me = await requireAdmin({ write: true });
  const id = String(form.get("userId"));
  if (id === me.id) return;
  await endSessions({ adminId: id }, "Access removed");
  await prisma.adminUser.delete({ where: { id } }).catch(() => {});
  refresh();
}

function cleanRows(rows: unknown): ImportRow[] | null {
  if (!Array.isArray(rows) || rows.length > MAX_IMPORT_ROWS) return null;
  return rows.map((r, i) => {
    const o = (r ?? {}) as Record<string, unknown>;
    return { line: Number(o.line) || i + 2, name: String(o.name ?? ""), phone: String(o.phone ?? ""), unit: String(o.unit ?? "") };
  });
}

export async function previewAgentImport(rows: unknown): Promise<{ rows?: CheckedRow[]; error?: string }> {
  await requireAdmin({ write: true });
  const clean = cleanRows(rows);
  if (!clean) return { error: `Up to ${MAX_IMPORT_ROWS} agents per file. Split it and import in parts.` };
  return { rows: await checkImport(clean) };
}

export async function runAgentImport(rows: unknown, updateExisting: boolean): Promise<{ results?: ImportResult[]; skipped?: number; error?: string }> {
  await requireAdmin({ write: true });
  const clean = cleanRows(rows);
  if (!clean) return { error: `Up to ${MAX_IMPORT_ROWS} agents per file.` };
  try {
    const out = await runImport(clean, !!updateExisting);
    refresh();
    return out;
  } catch {
    return { error: "Import failed and nothing was saved. Check the file and try again." };
  }
}
