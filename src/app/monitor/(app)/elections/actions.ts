"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { readElections, writeElections } from "@/lib/election-settings";
import { ELECTION_META, ELECTIONS } from "@/lib/elections";

export type ElectionsState = { error?: string; ok?: string } | undefined;

/** Saves candidate names and which elections agents report. */
export async function saveElectionsAction(_: ElectionsState, form: FormData): Promise<ElectionsState> {
  const admin = await requireAdmin({ write: true });
  const before = await readElections();
  const field = (id: string, k: string, max: number) => String(form.get(`${id}.${k}`) ?? "").trim().replace(/\s+/g, " ").slice(0, max) || null;
  const next = ELECTIONS.map((id) => ({
    id,
    enabled: form.get(`${id}.enabled`) === "on",
    candidate: field(id, "candidate", 40),
    fullName: field(id, "fullName", 100),
    runningMate: id === "PRESIDENTIAL" ? field(id, "runningMate", 100) : null,
  }));
  if (!next.some((e) => e.enabled)) return { error: "Keep at least one election open for reporting." };
  // Closing an election hides it from agents; figures already sent are kept.
  const closed = next.filter((e) => !e.enabled && before.find((b) => b.id === e.id)?.enabled).map((e) => ELECTION_META[e.id].name);
  await writeElections(next, admin.name);
  revalidatePath("/monitor", "layout");
  return { ok: closed.length ? `Saved. ${closed.join(" and ")} no longer shown to agents; its figures are kept.` : "Saved." };
}
