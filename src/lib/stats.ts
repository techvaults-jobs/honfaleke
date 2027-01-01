import type { ElectionType } from "@prisma/client";
import { prisma } from "./db";
import type { Election } from "./elections";
import { anomalies, unitStatus, type UnitStatus } from "./figures";

type RawUnit = Awaited<ReturnType<typeof loadRaw>>[number];
export type UnitRow = ReturnType<typeof shape>;
/** Where each election stands at a unit, for the compact per-election markers. */
export type ElectionMark = { election: ElectionType; isFinal: boolean; reporting: boolean };

/** Every polling unit with the figures of all three elections. */
function loadRaw(where: { wardId?: string } = {}) {
  return prisma.pollingUnit.findMany({
    where,
    orderBy: [{ ward: { code: "asc" } }, { code: "asc" }],
    select: {
      id: true,
      wardId: true,
      code: true,
      name: true,
      registered: true,
      registered2023: true,
      lastReportAt: true,
      ward: { select: { code: true, name: true } },
      agents: { where: { status: "ACTIVE" }, select: { id: true, name: true, phone: true, lastSeenAt: true } },
      results: true,
      _count: { select: { photos: true } },
    },
  });
}

/** One unit as seen for one election: its figures, status and flags. */
function shape(u: RawUnit, election: Election, now: number) {
  const { results, ...unit } = u;
  const r = results.find((x) => x.election === election);
  const figures = {
    registered: u.registered,
    accredited: r?.accredited ?? null,
    votesCast: r?.votesCast ?? null,
    votesFor: r?.votesFor ?? null,
    votesAgainst: r?.votesAgainst ?? null,
    rejected: r?.rejected ?? null,
  };
  const isFinal = r?.isFinal ?? false;
  const resultAt = r?.lastReportAt ?? null;
  return {
    ...unit,
    ...figures,
    isFinal,
    resultAt,
    marks: results.map((x): ElectionMark => ({ election: x.election, isFinal: x.isFinal, reporting: !!x.lastReportAt })),
    status: unitStatus({ isFinal, resultAt, lastReportAt: u.lastReportAt, agentCount: u.agents.length }, now) as UnitStatus,
    flags: anomalies(figures),
  };
}

/** Every polling unit with its current figures, status and flags for one election. */
export async function loadUnits(election: Election, where: { wardId?: string } = {}) {
  const now = Date.now();
  return (await loadRaw(where)).map((u) => shape(u, election, now));
}

/** The same units seen for each election, from one query. */
export async function loadUnitsByElection(elections: Election[]) {
  const raw = await loadRaw();
  const now = Date.now();
  return new Map(elections.map((e) => [e, raw.map((u) => shape(u, e, now))]));
}

export function totals(units: UnitRow[]) {
  const t = {
    units: units.length,
    withAgent: 0,
    reporting: 0,
    final: 0,
    flagged: 0,
    registered: 0,
    accredited: 0,
    votesCast: 0,
    votesFor: 0,
    votesAgainst: 0,
    rejected: 0,
    // Turnout is only fair over units that reported both numbers.
    turnoutReg: 0,
    turnoutAcc: 0,
  };
  for (const u of units) {
    if (u.agents.length) t.withAgent++;
    if (u.resultAt) t.reporting++;
    if (u.isFinal) t.final++;
    if (u.flags.length) t.flagged++;
    t.registered += u.registered ?? 0;
    t.accredited += u.accredited ?? 0;
    t.votesCast += u.votesCast ?? 0;
    t.votesFor += u.votesFor ?? 0;
    t.votesAgainst += u.votesAgainst ?? 0;
    t.rejected += u.rejected ?? 0;
    if (u.registered && u.accredited != null) {
      t.turnoutReg += u.registered;
      t.turnoutAcc += u.accredited;
    }
  }
  return t;
}

export function byWard(units: UnitRow[]) {
  const map = new Map<string, { code: string; name: string; wardId: string; units: UnitRow[] }>();
  for (const u of units) {
    const w = map.get(u.wardId) ?? { code: u.ward.code, name: u.ward.name, wardId: u.wardId, units: [] };
    w.units.push(u);
    map.set(u.wardId, w);
  }
  return [...map.values()].map((w) => ({ ...w, t: totals(w.units) }));
}

const ELECTION = Date.parse("2027-01-16T08:30:00+01:00");
const BUCKET = 30 * 60_000;

/** Whole days until polls open (0 or less on and after election day). */
export function daysToElection(now = Date.now()) {
  return Math.ceil((ELECTION - now) / 86_400_000);
}

/** Reports received per 30 minutes over the last 12 hours, for one election or all. */
export async function activityBuckets(election?: Election, now = Date.now()) {
  const since = Math.floor((now - 12 * 3600_000) / BUCKET) * BUCKET;
  const recent = await prisma.report.findMany({ where: { createdAt: { gte: new Date(since) }, ...(election && { election }) }, select: { createdAt: true } });
  const buckets = Array.from({ length: 24 }, (_, i) => ({ start: new Date(since + i * BUCKET), count: 0 }));
  for (const r of recent) {
    const i = Math.floor((r.createdAt.getTime() - since) / BUCKET);
    if (buckets[i]) buckets[i].count++;
  }
  return buckets;
}
