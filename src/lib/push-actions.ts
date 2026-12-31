"use server";

import { z } from "zod";
import { currentAdmin, currentAgent } from "@/lib/auth";
import { prisma } from "@/lib/db";

// The server posts to this address when it sends a notification, so only the
// browsers' real push services are accepted (never an internal address).
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^web\.push\.apple\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/];
const pushEndpoint = z
  .string()
  .url()
  .max(1000)
  .refine((u) => {
    const url = new URL(u);
    return url.protocol === "https:" && !url.port && PUSH_HOSTS.some((h) => h.test(url.hostname));
  });
const subSchema = z.object({ endpoint: pushEndpoint, keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) });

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
