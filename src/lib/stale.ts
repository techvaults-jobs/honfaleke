"use client";

import { unstable_isUnrecognizedActionError } from "next/navigation";

const KEY = "fm_reloaded_at";

/** True when the server is running a newer version than this page. */
export async function isOutdated(): Promise<boolean> {
  try {
    const res = await fetch("/api/version", { cache: "no-store", signal: AbortSignal.timeout(4000) });
    if (!res.ok) return false;
    const { version } = (await res.json()) as { version?: string };
    return !!version && version !== process.env.APP_VERSION;
  } catch {
    return false; // offline: nothing to compare with
  }
}

/**
 * After a new version goes live, a page still running the old one can fail
 * to load its files or find its server actions. That is not a network
 * problem: reload once to pick up the new version (anything saved on the
 * phone sends by itself after the reload). Returns true when it is reloading.
 */
export async function reloadIfOutdated(err?: unknown): Promise<boolean> {
  const looksOutdated =
    unstable_isUnrecognizedActionError(err) ||
    /ChunkLoadError|Loading chunk|Failed to load chunk|dynamically imported module|Failed to find Server Action/i.test(String((err as Error)?.message ?? err ?? ""));
  if (!looksOutdated && !(await isOutdated())) return false;
  try {
    // Never loop: at most one automatic reload every 30 seconds.
    if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 30_000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {}
  window.location.reload();
  return true;
}
