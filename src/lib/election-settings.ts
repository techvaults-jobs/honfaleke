// Which elections agents report and who the APC candidate is in each. Kept
// in AppSetting so the back office can change them without a deploy.
import { prisma } from "./db";
import { describe, ELECTIONS, parseElection, type Election, type ElectionConfig, type ElectionInfo } from "./elections";

const KEY = "elections";
// The APC candidates on the ballot on 16 January 2027. House: INEC's final
// list for Lagos (printed "FALEKE JAMES ABIODUN", Ikeja). Senate: the
// Lagos West replacement primary of 10 December 2026, after the death of
// Sen. Idiat Adebule. Presidential: the party's Tinubu-Shettima ticket.
const DEFAULTS: ElectionConfig[] = [
  { id: "HOUSE", enabled: true, candidate: "Faleke", fullName: "Hon. James Abiodun Faleke", runningMate: null },
  { id: "SENATE", enabled: true, candidate: "Salu-Hundeyin", fullName: "Abimbola Salu-Hundeyin", runningMate: null },
  { id: "PRESIDENTIAL", enabled: true, candidate: "Tinubu", fullName: "Bola Ahmed Tinubu", runningMate: "Kashim Shettima" },
];

const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const g = globalThis as unknown as { electionSettings?: { value: ElectionConfig[]; at: number } };

/** All three elections in ballot order, with the stored settings (cached for a few seconds). */
export async function readElections(): Promise<ElectionConfig[]> {
  if (g.electionSettings && Date.now() - g.electionSettings.at < 5000) return g.electionSettings.value;
  const row = await prisma.appSetting.findUnique({ where: { key: KEY } });
  const stored = Array.isArray(row?.value) ? (row.value as Partial<ElectionConfig>[]) : [];
  // A field the back office has saved (even blank) wins; one never saved keeps the default.
  const value = DEFAULTS.map((d) => {
    const s = stored.find((x) => x.id === d.id);
    if (!s) return d;
    const pick = (k: "candidate" | "fullName" | "runningMate") => (k in s ? text(s[k]) : d[k]);
    return { id: d.id, enabled: s.enabled !== false, candidate: pick("candidate"), fullName: pick("fullName"), runningMate: d.id === "PRESIDENTIAL" ? pick("runningMate") : null };
  });
  g.electionSettings = { value, at: Date.now() };
  return value;
}

/** The elections agents report today, described for display. Never empty. */
export async function activeElections(): Promise<ElectionInfo[]> {
  const all = await readElections();
  const on = all.filter((e) => e.enabled);
  return (on.length ? on : all.slice(0, 1)).map(describe);
}

/** `?e=` from the URL if it names an open election, else the first open one. */
export async function pickElection(v: unknown) {
  const elections = await activeElections();
  const e = parseElection(v);
  return { elections, current: elections.find((x) => x.id === e) ?? elections[0] };
}

export async function writeElections(next: ElectionConfig[], by: string) {
  const value = ELECTIONS.map((id: Election) => next.find((x) => x.id === id) ?? DEFAULTS.find((d) => d.id === id)!);
  await prisma.appSetting.upsert({ where: { key: KEY }, create: { key: KEY, value, updatedBy: by }, update: { value, updatedBy: by } });
  g.electionSettings = undefined;
}
