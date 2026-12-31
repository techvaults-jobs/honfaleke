// One PIN for every agent account, set by the campaign office. Agents sign in
// with their own phone number (unique) and this shared PIN.
//
// The PIN is stored twice: as a hash, copied to every agent's pinHash so
// sign-in works exactly as before, and encrypted (AES-256-GCM, key derived
// from SESSION_SECRET) so an admin can look it up when onboarding agents.
// Changing it updates every agent and signs all agent devices out.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { prisma } from "./db";
import { hashPin } from "./pin";
import { endSessions, logEvent } from "./security";

const KEY = "agent_pin";

type Stored = { hash: string; enc: string; setAt: string; setBy: string };

function key() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set to at least 32 characters");
  return createHash("sha256").update(`agent-pin:${s}`).digest();
}

function encrypt(pin: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([c.update(pin, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString("base64")).join(".");
}

function decrypt(enc: string) {
  const [iv, tag, data] = enc.split(".").map((p) => Buffer.from(p, "base64"));
  const d = createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString("utf8");
}

async function stored(): Promise<Stored | null> {
  const row = await prisma.appSetting.findUnique({ where: { key: KEY } });
  return (row?.value as Stored | null) ?? null;
}

/** The shared PIN's hash for new accounts, or null if not set yet. */
export async function agentPinHash() {
  return (await stored())?.hash ?? null;
}

/** For admins only: the PIN itself and who set it. */
export async function readAgentPin(): Promise<{ pin: string; setAt: string; setBy: string } | null> {
  const s = await stored();
  if (!s) return null;
  try {
    return { pin: decrypt(s.enc), setAt: s.setAt, setBy: s.setBy };
  } catch {
    return null; // SESSION_SECRET changed: set the PIN again
  }
}

/** Sets or changes the shared PIN for every agent and signs all agent devices out. */
export async function setAgentPin(pin: string, admin: { id: string; name: string }) {
  const hash = await hashPin(pin);
  const value: Stored = { hash, enc: encrypt(pin), setAt: new Date().toISOString(), setBy: admin.name };
  await prisma.$transaction([
    prisma.appSetting.upsert({ where: { key: KEY }, create: { key: KEY, value, updatedBy: admin.name }, update: { value, updatedBy: admin.name } }),
    prisma.agent.updateMany({ data: { pinHash: hash, failedLogins: 0, lockedUntil: null } }),
  ]);
  const ended = await endSessions({ kind: "AGENT" }, "The agent PIN was changed by the situation room. Sign in with the new PIN.");
  await logEvent("AGENT_PIN_CHANGED", { adminId: admin.id, detail: `Set by ${admin.name}; ${ended} device${ended === 1 ? "" : "s"} signed out.` });
}
