"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { loadDemo, removeDemo, restartDemoDay } from "@/lib/demo";

export type DemoState = { error?: string; ok?: string; pin?: string } | undefined;

async function run(fn: () => Promise<DemoState>): Promise<DemoState> {
  await requireAdmin({ write: true });
  try {
    const out = await fn();
    revalidatePath("/monitor", "layout");
    return out;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Something went wrong." };
  }
}

export async function loadDemoData(): Promise<DemoState> {
  return run(async () => ({ ok: "Demo data loaded.", ...(await loadDemo()) }));
}

export async function restartDemo(): Promise<DemoState> {
  return run(async () => (await restartDemoDay(), { ok: "Demo day restarted." }));
}

export async function removeDemoData(): Promise<DemoState> {
  return run(async () => (await removeDemo(), { ok: "All demo data removed." }));
}
