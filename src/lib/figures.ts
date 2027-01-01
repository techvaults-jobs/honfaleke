// Shared rules for polling unit figures, applied to one election at a time.
// `registered` is the unit's INEC register, shared by all three elections;
// the rest belong to one election. The field app and its server action both
// enforce reportProblem() so an agent cannot send impossible numbers;
// anomalies() flags what reaches the back office some other way (admin
// corrections, figures sent before these rules existed).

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
  votesFor: "Votes for APC",
  votesAgainst: "Votes against (all others)",
  rejected: "Rejected / void",
};

export const FIGURE_KEYS = Object.keys(FIGURE_LABELS) as (keyof Figures)[];

/** Column headings and chips where space is tight. */
export const FIGURE_SHORT: Record<keyof Figures, string> = {
  registered: "Registered",
  accredited: "Accredited",
  votesCast: "Cast",
  votesFor: "APC",
  votesAgainst: "Others",
  rejected: "Rejected",
};

/** The figures that belong to one election (everything but the register). */
export type ResultFigures = Omit<Figures, "registered">;
export const RESULT_KEYS = FIGURE_KEYS.filter((k) => k !== "registered") as (keyof ResultFigures)[];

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

/** The largest figure the app takes: six digits. Agents copy known numbers from the register and BVAS. */
export const REGISTER_MAX = 999_999;

/**
 * Why a report from the field cannot be accepted, or null. `sent` is what the
 * agent is sending now; `merged` is the unit's figures for that election with
 * it applied; `otherAccredited` is the highest accredited figure already sent
 * for the unit's other elections (the register must cover those too).
 */
export function reportProblem(sent: Partial<Figures>, merged: Figures, isFinal = false, otherAccredited = 0): string | null {
  if (sent.registered != null && sent.registered > REGISTER_MAX) return `Registered voters cannot be more than ${fmt(REGISTER_MAX)} at one polling unit. Check the number on the INEC register.`;
  if (sent.registered != null && sent.registered < otherAccredited)
    return `Registered voters (${fmt(sent.registered)}) cannot be less than the accredited voters already sent for another election (${fmt(otherAccredited)}).`;
  if (sent.accredited != null && sent.accredited > REGISTER_MAX) return `Accredited voters cannot be more than ${fmt(REGISTER_MAX)} at one polling unit.`;
  if ((sent.votesFor ?? 0) + (sent.votesAgainst ?? 0) > REGISTER_MAX) return `Votes cannot be more than ${fmt(REGISTER_MAX)} at one polling unit.`;
  if (merged.registered != null && merged.accredited != null && merged.accredited > merged.registered)
    return `Accredited voters (${fmt(merged.accredited)}) cannot be more than registered voters (${fmt(merged.registered)}).`;
  const tally = (merged.votesFor ?? 0) + (merged.votesAgainst ?? 0);
  if ((sent.votesFor != null || sent.votesAgainst != null || sent.accredited != null) && merged.accredited != null && tally > merged.accredited)
    return `Votes for + against (${fmt(tally)}) cannot be more than accredited voters (${fmt(merged.accredited)}). Update accredited voters first.`;
  if (isFinal && (merged.registered == null || merged.accredited == null)) return "Enter registered and accredited voters before sending the final count.";
  if (isFinal && (merged.votesFor == null || merged.votesAgainst == null)) return "Enter the votes for and against before sending the final count.";
  return null;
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

/**
 * Where one election stands at a unit. `resultAt` is that election's last
 * report; `lastReportAt` is the unit's last activity of any kind, so a unit
 * counts as quiet only when its agent has gone silent, not while they are
 * busy with another election.
 */
export function unitStatus(u: { isFinal: boolean; resultAt: Date | null; lastReportAt: Date | null; agentCount: number }, now = Date.now()): UnitStatus {
  if (u.isFinal) return "FINAL";
  if (u.resultAt) return now - (u.lastReportAt ?? u.resultAt).getTime() > STALE_MS ? "STALE" : "REPORTING";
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
  return Number.isInteger(n) && n >= 0 && n <= REGISTER_MAX ? n : "invalid";
}
