import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import type { Election } from "./elections";
import { RESULT_KEYS, type Figures, type ResultFigures } from "./figures";
import { publish } from "./realtime";

type Submit = Partial<Figures> & {
  pollingUnitId: string;
  election: Election;
  agentId?: string;
  adminId?: string;
  isFinal?: boolean;
  note?: string | null;
  clientId?: string | null;
  capturedAt?: Date;
};

/** Reports that carried at least one of the election's own figures. */
const carriesResult: Prisma.ReportWhereInput = { OR: RESULT_KEYS.map((k) => ({ [k]: { not: null } })) };

/**
 * Records one submission and moves the current figures to it: the register
 * on the unit, everything else on that election's result. The latest value
 * of each figure wins; a figure left blank keeps its previous value.
 * Replaying the same clientId (offline resend) is a no-op.
 */
export async function recordReport(s: Submit) {
  if (s.clientId) {
    const dup = await prisma.report.findUnique({ where: { clientId: s.clientId } });
    if (dup) return dup;
  }
  const result: Partial<ResultFigures> = {};
  for (const k of RESULT_KEYS) if (s[k] != null) result[k] = s[k];
  const hasResult = Object.keys(result).length > 0 || !!s.isFinal;

  // A phone that was offline may send an older reading after a newer one.
  // Keep it in history, but don't let it overwrite fresher current figures.
  const capturedAt = s.capturedAt ?? new Date();
  const saved = await prisma.$transaction(async (tx) => {
    const newer = (where: Prisma.ReportWhereInput) =>
      tx.report.findFirst({ where: { pollingUnitId: s.pollingUnitId, capturedAt: { gt: capturedAt }, ...where }, select: { id: true } });
    const [newerResult, newerRegister] = await Promise.all([
      hasResult ? newer({ election: s.election, ...carriesResult }) : null,
      s.registered != null ? newer({ registered: { not: null } }) : null,
    ]);
    const report = await tx.report.create({
      data: {
        ...result,
        registered: s.registered ?? null,
        election: s.election,
        pollingUnitId: s.pollingUnitId,
        agentId: s.agentId,
        adminId: s.adminId,
        isFinal: !!s.isFinal,
        note: s.note || null,
        clientId: s.clientId || null,
        capturedAt,
      },
    });
    const now = new Date();
    await tx.pollingUnit.update({
      where: { id: s.pollingUnitId },
      data: { ...(s.registered != null && !newerRegister ? { registered: s.registered } : {}), lastReportAt: now },
    });
    if (hasResult) {
      const apply = newerResult ? {} : result;
      await tx.unitResult.upsert({
        where: { pollingUnitId_election: { pollingUnitId: s.pollingUnitId, election: s.election } },
        create: { pollingUnitId: s.pollingUnitId, election: s.election, ...result, isFinal: !!s.isFinal, lastReportAt: now },
        update: { ...apply, ...(s.isFinal ? { isFinal: true } : {}), lastReportAt: now },
      });
    }
    return report;
  });
  publish({ type: "report", pollingUnitId: s.pollingUnitId });
  return saved;
}
