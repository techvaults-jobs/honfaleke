import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "./db";
import { getBase } from "./hosts";
import { fieldIsOpen, touchSession } from "./security";
import { readSessionClaims } from "./session";

/**
 * The signed-in agent's open session, or null. One query per request: the
 * session row (ended = signed out), the agent (disabled = refused) and the
 * unit. Refused while the agent app is closed.
 */
export const currentAgentSession = cache(async () => {
  const claims = await readSessionClaims("agent");
  if (!claims) return null;
  const session = await prisma.session.findUnique({
    where: { id: claims.sid },
    include: { agent: { include: { pollingUnit: { include: { ward: true } } } } },
  });
  if (!session || session.endedAt || session.kind !== "AGENT" || session.agentId !== claims.sub || session.agent?.status !== "ACTIVE") return null;
  if (!(await fieldIsOpen())) return null;
  touchSession(session);
  return { sessionId: session.id, agent: session.agent };
});

/** The signed-in, active agent with their unit, or null. */
export async function currentAgent() {
  return (await currentAgentSession())?.agent ?? null;
}

export async function requireAgent() {
  const agent = await currentAgent();
  if (!agent) redirect(`${await getBase("field")}/login`);
  return agent;
}

export const currentAdminSession = cache(async () => {
  const claims = await readSessionClaims("admin");
  if (!claims) return null;
  const session = await prisma.session.findUnique({
    where: { id: claims.sid },
    include: { admin: { select: { id: true, name: true, email: true, role: true, passwordChangedAt: true } } },
  });
  const user = session?.admin;
  if (!session || session.endedAt || session.kind !== "ADMIN" || !user || user.id !== claims.sub) return null;
  // A session from before the last password change or reset is no longer valid.
  if (user.passwordChangedAt && claims.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) return null;
  touchSession(session);
  const { passwordChangedAt: _, ...admin } = user;
  return { sessionId: session.id, admin };
});

export async function currentAdmin() {
  return (await currentAdminSession())?.admin ?? null;
}

export async function requireAdmin(opts: { write?: boolean } = {}) {
  const admin = await currentAdmin();
  const base = await getBase("monitor");
  if (!admin) redirect(`${base}/login`);
  if (opts.write && admin.role !== "ADMIN") redirect(`${base}?denied=1`);
  return admin;
}
