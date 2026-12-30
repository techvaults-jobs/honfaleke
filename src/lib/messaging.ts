// Announcements (back office -> agents) and concerns (agent -> back office ->
// authorities). Every change is saved first, then sent live to open screens
// and as a push notification to phones where the app is closed.
import type { AuthorityKind, ConcernCategory, ConcernStatus, Priority, Severity } from "@prisma/client";
import { prisma } from "./db";
import { sendPush } from "./push";
import { publish, type Audience } from "./realtime";

export const CATEGORY_LABEL: Record<ConcernCategory, string> = {
  VIOLENCE: "Violence or attack",
  BALLOT_SNATCHING: "Ballot snatching",
  VOTE_BUYING: "Vote buying",
  INTIMIDATION: "Intimidation of voters",
  BVAS_FAILURE: "BVAS not working",
  MATERIALS: "Materials late or missing",
  OFFICIALS_ABSENT: "INEC officials absent",
  OTHER: "Something else",
};

export const SEVERITY_LABEL: Record<Severity, string> = { LOW: "Low", MEDIUM: "Medium", HIGH: "High", CRITICAL: "Danger now" };
export const STATUS_LABEL: Record<ConcernStatus, string> = { OPEN: "Open", ACKNOWLEDGED: "Seen by situation room", ESCALATED: "Escalated", RESOLVED: "Resolved" };
export const AUTHORITY_LABEL: Record<AuthorityKind, string> = { POLICE: "Police", INEC: "INEC", SECURITY: "Security", LEGAL: "Legal", MEDICAL: "Medical", PARTY: "Party", OTHER: "Other" };
export const SEVERITY_RANK: Record<Severity, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

/** Agents an announcement goes to. */
export function audienceWhere(to: Audience) {
  const active = { status: "ACTIVE" as const };
  if (to.audience === "WARD") return { ...active, pollingUnit: { wardId: to.wardId ?? "-" } };
  if (to.audience === "UNIT") return { ...active, pollingUnitId: to.pollingUnitId ?? "-" };
  if (to.audience === "AGENT") return { ...active, id: to.agentId ?? "-" };
  return active;
}

/** Announcements addressed to an agent (everyone, their ward, their unit, or them). */
export function announcementsFor(agent: { id: string; pollingUnitId: string | null; pollingUnit?: { wardId: string } | null }) {
  const or: object[] = [{ audience: "ALL" as const }, { audience: "AGENT" as const, agentId: agent.id }];
  if (agent.pollingUnit) or.push({ audience: "WARD" as const, wardId: agent.pollingUnit.wardId });
  if (agent.pollingUnitId) or.push({ audience: "UNIT" as const, pollingUnitId: agent.pollingUnitId });
  return { OR: or };
}

export async function createAnnouncement(a: { title: string; body: string; priority: Priority; to: Audience; senderId?: string | null; isDemo?: boolean }) {
  const row = await prisma.announcement.create({
    data: {
      title: a.title,
      body: a.body,
      priority: a.priority,
      audience: a.to.audience,
      wardId: a.to.audience === "WARD" ? a.to.wardId : null,
      pollingUnitId: a.to.audience === "UNIT" ? a.to.pollingUnitId : null,
      agentId: a.to.audience === "AGENT" ? a.to.agentId : null,
      senderId: a.senderId ?? null,
      isDemo: !!a.isDemo,
    },
  });
  publish({ type: "announcement", id: row.id, title: row.title, body: row.body, priority: row.priority, to: a.to });
  const agents = await prisma.agent.findMany({ where: audienceWhere(a.to), select: { id: true } });
  await sendPush(
    { agentIds: agents.map((x) => x.id) },
    { app: "field", path: "/#inbox", title: `${row.priority === "URGENT" ? "URGENT · " : ""}${row.title}`, body: row.body, tag: `ann-${row.id}`, urgent: row.priority === "URGENT" },
  );
  return row;
}

const concernInclude = { pollingUnit: { include: { ward: true } }, agent: { select: { id: true, name: true, phone: true } } } as const;
type ConcernRow = NonNullable<Awaited<ReturnType<typeof loadConcern>>>;

function loadConcern(id: string) {
  return prisma.concern.findUnique({ where: { id }, include: concernInclude });
}

export const concernTitle = (c: Pick<ConcernRow, "category" | "pollingUnit">) => `${CATEGORY_LABEL[c.category]} · ${c.pollingUnit.ward.code}/${c.pollingUnit.code}`;

function announce(c: ConcernRow, action: "new" | "status" | "message", body: string, fromAgent: boolean) {
  publish({ type: "concern", id: c.id, action, status: c.status, severity: c.severity, title: concernTitle(c), body, agentId: c.agentId, fromAgent });
}

export async function raiseConcern(r: { agentId: string | null; pollingUnitId: string; category: ConcernCategory; severity: Severity; body: string; clientId?: string | null; createdAt?: Date }) {
  if (r.clientId) {
    const dup = await prisma.concern.findUnique({ where: { clientId: r.clientId }, include: concernInclude });
    if (dup) return dup;
  }
  const c = await prisma.concern.create({
    data: { agentId: r.agentId, pollingUnitId: r.pollingUnitId, category: r.category, severity: r.severity, body: r.body, clientId: r.clientId ?? null, ...(r.createdAt ? { createdAt: r.createdAt } : {}) },
    include: concernInclude,
  });
  announce(c, "new", c.body, true);
  await sendPush(
    { allAdmins: true },
    { app: "monitor", path: `/concerns/${c.id}`, title: `${c.severity === "CRITICAL" ? "🚨 " : ""}${concernTitle(c)}`, body: `${c.agent?.name ?? "Agent"}: ${c.body}`, tag: `concern-${c.id}`, urgent: c.severity === "CRITICAL" || c.severity === "HIGH" },
  );
  return c;
}

export async function replyToConcern(m: { concernId: string; body: string; fromAgentId?: string; fromAdminId?: string }) {
  await prisma.concernMessage.create({ data: { concernId: m.concernId, body: m.body, fromAgentId: m.fromAgentId ?? null, fromAdminId: m.fromAdminId ?? null } });
  const c = (await loadConcern(m.concernId))!;
  const fromAgent = !!m.fromAgentId;
  announce(c, "message", m.body, fromAgent);
  if (fromAgent)
    await sendPush({ allAdmins: true }, { app: "monitor", path: `/concerns/${c.id}`, title: `Reply · ${concernTitle(c)}`, body: m.body, tag: `concern-${c.id}` });
  else if (c.agentId)
    await sendPush({ agentIds: [c.agentId] }, { app: "field", path: "/#concern", title: "Situation room replied", body: m.body, tag: `concern-${c.id}` });
}

/** Moves a concern along and records the change in its thread. */
export async function setConcernStatus(s: { concernId: string; status: ConcernStatus; adminId: string; escalatedTo?: string; note?: string }) {
  const now = new Date();
  await prisma.concern.update({
    where: { id: s.concernId },
    data: {
      status: s.status,
      ...(s.status === "ACKNOWLEDGED" ? { ackAt: now } : {}),
      ...(s.status === "ESCALATED" ? { escalatedTo: s.escalatedTo ?? null, escalatedAt: now, ackAt: now } : {}),
      ...(s.status === "RESOLVED" ? { resolvedAt: now } : {}),
    },
  });
  const event =
    s.status === "ACKNOWLEDGED" ? "The situation room has seen this and is on it."
    : s.status === "ESCALATED" ? `Escalated to ${s.escalatedTo}.`
    : s.status === "RESOLVED" ? "Marked as resolved."
    : "Reopened.";
  const body = s.note ? `${event} ${s.note}` : event;
  await prisma.concernMessage.create({ data: { concernId: s.concernId, body, fromAdminId: s.adminId, isEvent: true } });
  const c = (await loadConcern(s.concernId))!;
  announce(c, "status", body, false);
  if (c.agentId) await sendPush({ agentIds: [c.agentId] }, { app: "field", path: "/#concern", title: `${CATEGORY_LABEL[c.category]}: ${STATUS_LABEL[c.status]}`, body, tag: `concern-${c.id}` });
}

/** The text an admin sends to an authority by WhatsApp or SMS. */
export function escalationText(c: ConcernRow) {
  return [
    `Election incident report · Ikeja Federal Constituency`,
    `${CATEGORY_LABEL[c.category]} (${SEVERITY_LABEL[c.severity]})`,
    `Polling unit ${c.pollingUnit.ward.code}/${c.pollingUnit.code}: ${c.pollingUnit.name}, ${c.pollingUnit.ward.name} ward`,
    `Reported ${c.createdAt.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" })}: ${c.body}`,
    c.agent ? `Agent on site: ${c.agent.name}, ${c.agent.phone}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}
