import { redirect } from "next/navigation";
import { prisma } from "./db";
import { getBase } from "./hosts";
import { readSession, readSessionClaims } from "./session";

/** The signed-in, active agent with their unit, or null. */
export async function currentAgent() {
  const id = await readSession("agent");
  if (!id) return null;
  const agent = await prisma.agent.findUnique({
    where: { id },
    include: { pollingUnit: { include: { ward: true } } },
  });
  return agent?.status === "ACTIVE" ? agent : null;
}

export async function requireAgent() {
  const agent = await currentAgent();
  if (!agent) redirect(`${await getBase("field")}/login`);
  return agent;
}

export async function currentAdmin() {
  const claims = await readSessionClaims("admin");
  if (!claims) return null;
  const user = await prisma.adminUser.findUnique({
    where: { id: claims.sub },
    select: { id: true, name: true, email: true, role: true, passwordChangedAt: true },
  });
  if (!user) return null;
  // A session from before the last password change or reset is no longer valid.
  if (user.passwordChangedAt && claims.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) return null;
  const { passwordChangedAt: _, ...admin } = user;
  return admin;
}

export async function requireAdmin(opts: { write?: boolean } = {}) {
  const admin = await currentAdmin();
  const base = await getBase("monitor");
  if (!admin) redirect(`${base}/login`);
  if (opts.write && admin.role !== "ADMIN") redirect(`${base}?denied=1`);
  return admin;
}
