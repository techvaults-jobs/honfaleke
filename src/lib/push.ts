// Web Push: reaches phones even when the app is closed or the screen is off.
// Needs VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY (generate once with
// `npx web-push generate-vapid-keys`). Without them push is simply off and
// the live stream still works while the app is open.
import webpush from "web-push";
import { prisma } from "./db";

let ready: boolean | undefined;
function configured() {
  if (ready !== undefined) return ready;
  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  ready = !!(pub && priv);
  if (ready) webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@honfaleke.com", pub!, priv!);
  return ready;
}

export const pushPublicKey = () => process.env.VAPID_PUBLIC_KEY ?? null;

// path is inside the app ("/concerns/abc"); the service worker adds "/field"
// or "/monitor" when the app is reached by prefix rather than its subdomain.
export type PushMessage = { title: string; body: string; app: "field" | "monitor"; path: string; tag?: string; urgent?: boolean };

type Who = { agentIds?: string[]; allAdmins?: boolean };

export async function sendPush(who: Who, msg: PushMessage) {
  if (!configured()) return;
  const or = [];
  if (who.agentIds?.length) or.push({ agentId: { in: who.agentIds } });
  if (who.allAdmins) or.push({ adminId: { not: null } });
  if (!or.length) return;
  const subs = await prisma.pushSubscription.findMany({ where: { OR: or } });
  const payload = JSON.stringify(msg);
  const gone: string[] = [];
  await Promise.all(
    subs.map((s) =>
      webpush
        .sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 6 * 3600, urgency: msg.urgent ? "high" : "normal" })
        .catch((e: { statusCode?: number }) => {
          // 404/410: the phone unsubscribed or the app was removed.
          if (e.statusCode === 404 || e.statusCode === 410) gone.push(s.id);
          else console.error("push failed", e.statusCode ?? e);
        }),
    ),
  );
  if (gone.length) await prisma.pushSubscription.deleteMany({ where: { id: { in: gone } } });
}
