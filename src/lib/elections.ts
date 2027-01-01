// The three elections held on the day and how each is named. Safe to import
// from client components; the editable settings (candidate names, which
// elections are open) are read on the server in election-settings.ts.

export const ELECTIONS = ["HOUSE", "SENATE", "PRESIDENTIAL"] as const;
export type Election = (typeof ELECTIONS)[number];

export const ELECTION_META: Record<Election, { name: string; short: string; area: string }> = {
  HOUSE: { name: "House of Representatives", short: "Reps", area: "Ikeja Federal Constituency" },
  SENATE: { name: "Senate", short: "Senate", area: "Lagos West Senatorial District" },
  PRESIDENTIAL: { name: "Presidential", short: "President", area: "Federal Republic of Nigeria" },
};

/**
 * What the back office can change for each election: `candidate` is the
 * short name agents tap ("For Tinubu (APC)"); `fullName` and `runningMate`
 * (presidential only) are shown wherever there is room.
 */
export type ElectionConfig = { id: Election; enabled: boolean; candidate: string | null; fullName: string | null; runningMate: string | null };

/** Everything a page needs to show one election. */
export type ElectionInfo = ElectionConfig & (typeof ELECTION_META)[Election] & { forLabel: string; ticket: string | null };

export function describe(c: ElectionConfig): ElectionInfo {
  const name = c.fullName ?? c.candidate;
  return {
    ...c,
    ...ELECTION_META[c.id],
    forLabel: c.candidate ? `${c.candidate} (APC)` : "APC",
    ticket: name ? (c.runningMate ? `${name} & ${c.runningMate}` : name) : null,
  };
}

export function parseElection(v: unknown): Election | null {
  return typeof v === "string" && (ELECTIONS as readonly string[]).includes(v) ? (v as Election) : null;
}
