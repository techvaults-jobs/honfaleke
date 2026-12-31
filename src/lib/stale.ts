"use client";

import { unstable_isUnrecognizedActionError } from "next/navigation";

const KEY = "fm_reloaded_at";

/**
 * After a new version goes live, a phone still running the old one gets
 * "action not found" or missing-file errors. That is not a network problem:
 * reload once to pick up the new version (anything saved on the phone sends
 * by itself after the reload). Returns true when it is reloading.
 */
export function reloadIfOutdated(err: unknown): boolean {
  const outdated = unstable_isUnrecognizedActionError(err) || /ChunkLoadError|Loading chunk|dynamically imported module|Failed to find Server Action/i.test(String((err as Error)?.message ?? err));
  if (!outdated) return false;
  try {
    // Never loop: at most one automatic reload every 30 seconds.
    if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 30_000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {}
  window.location.reload();
  return true;
}
