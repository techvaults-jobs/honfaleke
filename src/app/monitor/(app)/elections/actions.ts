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
  const next = ELECTIONS.map((id) => ({
    id,
    enabled: form.get(`${id}.enabled`) === "on",
    candidate: String(form.get(`${id}.candidate`) ?? "").trim().replace(/\s+/g, " ").slice(0, 60) || null,
  }));
  if (!next.some((e) => e.enabled)) return { error: "Keep at least one election open for reporting." };
  // Closing an election hides it from agents; figures already sent are kept.
  const closed = next.filter((e) => !e.enabled && before.find((b) => b.id === e.id)?.enabled).map((e) => ELECTION_META[e.id].name);
  await writeElections(next, admin.name);
  revalidatePath("/monitor", "layout");
  return { ok: closed.length ? `Saved. ${closed.join(" and ")} no longer shown to agents; its figures are kept.` : "Saved." };
}
