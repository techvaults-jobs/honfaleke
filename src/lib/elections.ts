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

/** What the back office can change for each election. */
export type ElectionConfig = { id: Election; enabled: boolean; candidate: string | null };

/** Everything a page needs to show one election. */
export type ElectionInfo = ElectionConfig & (typeof ELECTION_META)[Election] & { forLabel: string };

export function describe(c: ElectionConfig): ElectionInfo {
  return { ...c, ...ELECTION_META[c.id], forLabel: c.candidate ? `${c.candidate} (APC)` : "APC" };
}

export function parseElection(v: unknown): Election | null {
  return typeof v === "string" && (ELECTIONS as readonly string[]).includes(v) ? (v as Election) : null;
}
