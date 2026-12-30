// Shared rules for polling unit figures, used by the field form (warnings)
// and the back office (flags). Nothing here blocks a submission: an agent
// reporting over-voting is exactly what the back office needs to see.

export type Figures = {
  registered: number | null;
  accredited: number | null;
  votesCast: number | null;
  votesFor: number | null;
  votesAgainst: number | null;
  rejected: number | null;
};

export const FIGURE_LABELS: Record<keyof Figures, string> = {
  registered: "Registered voters",
  accredited: "Accredited voters",
  votesCast: "Total votes cast",
  votesFor: "Votes for Faleke (APC)",
  votesAgainst: "Votes against (all others)",
  rejected: "Rejected / void",
};

export const FIGURE_KEYS = Object.keys(FIGURE_LABELS) as (keyof Figures)[];

export function anomalies(f: Figures): string[] {
  const out: string[] = [];
  const tally = (f.votesFor ?? 0) + (f.votesAgainst ?? 0);
  if (f.registered != null && f.accredited != null && f.accredited > f.registered)
    out.push("More accredited than registered");
  if (f.accredited != null && f.votesCast != null && f.votesCast > f.accredited)
    out.push("More votes cast than accredited");
  if (f.votesCast != null && tally + (f.rejected ?? 0) > f.votesCast)
    out.push("For + against + rejected is more than votes cast");
  else if (f.votesCast == null && f.accredited != null && tally > f.accredited)
    out.push("For + against is more than accredited");
  return out;
}

export type UnitStatus = "NO_AGENT" | "AWAITING" | "REPORTING" | "STALE" | "FINAL";

export const STATUS_LABEL: Record<UnitStatus, string> = {
  NO_AGENT: "No agent",
  AWAITING: "Awaiting first report",
  REPORTING: "Reporting",
  STALE: "Quiet 30+ min",
  FINAL: "Final result in",
};

const STALE_MS = 30 * 60 * 1000;

export function unitStatus(u: { isFinal: boolean; lastReportAt: Date | null; agentCount: number }, now = Date.now()): UnitStatus {
  if (u.isFinal) return "FINAL";
  if (u.lastReportAt) return now - u.lastReportAt.getTime() > STALE_MS ? "STALE" : "REPORTING";
  return u.agentCount > 0 ? "AWAITING" : "NO_AGENT";
}

export function pct(part: number, whole: number) {
  return whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0;
}

export const fmt = (n: number | null | undefined) => (n == null ? "—" : n.toLocaleString("en-NG"));

/** Parses an optional non-negative whole number form field. */
export function parseCount(v: FormDataEntryValue | null): number | null | "invalid" {
  if (v == null || String(v).trim() === "") return null;
  const n = Number(String(v).trim());
  return Number.isInteger(n) && n >= 0 && n <= 100_000 ? n : "invalid";
}
