import { prisma } from "./db";
import { anomalies, unitStatus, type UnitStatus } from "./figures";

export type UnitRow = Awaited<ReturnType<typeof loadUnits>>[number];

/** Every polling unit with its current figures, status and flags. */
export async function loadUnits(where: { wardId?: string } = {}) {
  const units = await prisma.pollingUnit.findMany({
    where,
    orderBy: [{ ward: { code: "asc" } }, { code: "asc" }],
    include: {
      ward: { select: { code: true, name: true } },
      agents: { where: { status: "ACTIVE" }, select: { id: true, name: true, phone: true, lastSeenAt: true } },
      _count: { select: { photos: true } },
    },
  });
  const now = Date.now();
  return units.map((u) => ({
    ...u,
    status: unitStatus({ isFinal: u.isFinal, lastReportAt: u.lastReportAt, agentCount: u.agents.length }, now) as UnitStatus,
    flags: anomalies(u),
  }));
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
    if (u.lastReportAt) t.reporting++;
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

/** Reports received per 30 minutes over the last 12 hours. */
export async function activityBuckets(now = Date.now()) {
  const since = Math.floor((now - 12 * 3600_000) / BUCKET) * BUCKET;
  const recent = await prisma.report.findMany({ where: { createdAt: { gte: new Date(since) } }, select: { createdAt: true } });
  const buckets = Array.from({ length: 24 }, (_, i) => ({ start: new Date(since + i * BUCKET), count: 0 }));
  for (const r of recent) {
    const i = Math.floor((r.createdAt.getTime() - since) / BUCKET);
    if (buckets[i]) buckets[i].count++;
  }
  return buckets;
}
