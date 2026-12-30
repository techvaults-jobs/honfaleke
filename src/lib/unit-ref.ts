import { unitKey } from "./agent-import";
import { prisma } from "./db";

/** "RA01/011", "RA1/11" or "RA01/011 — Oremeji St…" -> polling unit id. */
export async function resolveUnitRef(ref: string): Promise<string | null | "invalid"> {
  if (!ref.trim()) return null;
  const key = unitKey(ref);
  if (!key) return "invalid";
  const [ward, code] = key.split("/");
  const unit = await prisma.pollingUnit.findFirst({ where: { ward: { code: ward }, code }, select: { id: true } });
  return unit?.id ?? "invalid";
}
