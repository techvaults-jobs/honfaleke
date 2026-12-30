"use server";

import { z } from "zod";
import { currentAdmin, currentAgent } from "@/lib/auth";
import { prisma } from "@/lib/db";

const subSchema = z.object({ endpoint: z.string().url().max(1000), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) });

/** Saves this phone or browser for push notifications, for whoever is signed in. */
export async function savePushSubscription(app: "field" | "monitor", raw: unknown): Promise<{ ok: boolean }> {
  const sub = subSchema.safeParse(raw);
  if (!sub.success) return { ok: false };
  const owner = app === "field" ? { agentId: (await currentAgent())?.id } : { adminId: (await currentAdmin())?.id };
  if (!owner.agentId && !owner.adminId) return { ok: false };
  const data = { p256dh: sub.data.keys.p256dh, auth: sub.data.keys.auth, agentId: owner.agentId ?? null, adminId: owner.adminId ?? null };
  await prisma.pushSubscription.upsert({ where: { endpoint: sub.data.endpoint }, update: data, create: { endpoint: sub.data.endpoint, ...data } });
  return { ok: true };
}
