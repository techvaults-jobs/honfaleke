import { prisma } from "./db";
import { FIGURE_KEYS, type Figures } from "./figures";
import { publish } from "./realtime";

type Submit = Partial<Figures> & {
  pollingUnitId: string;
  agentId?: string;
  adminId?: string;
  isFinal?: boolean;
  note?: string | null;
  clientId?: string | null;
  capturedAt?: Date;
};

/**
 * Records one submission and moves the unit's current figures to it. The
 * latest value of each figure wins; a figure left blank keeps its previous
 * value. Replaying the same clientId (offline resend) is a no-op.
 */
export async function recordReport(s: Submit) {
  if (s.clientId) {
    const dup = await prisma.report.findUnique({ where: { clientId: s.clientId } });
    if (dup) return dup;
  }
  const figures: Partial<Figures> = {};
  for (const k of FIGURE_KEYS) if (s[k] != null) figures[k] = s[k];

  // A phone that was offline may send an older reading after a newer one.
  // Keep it in history, but don't let it overwrite fresher current figures.
  const capturedAt = s.capturedAt ?? new Date();
  const saved = await prisma.$transaction(async (tx) => {
    const latest = await tx.report.findFirst({
      where: { pollingUnitId: s.pollingUnitId },
      orderBy: { capturedAt: "desc" },
      select: { capturedAt: true },
    });
    const report = await tx.report.create({
      data: {
        ...figures,
        pollingUnitId: s.pollingUnitId,
        agentId: s.agentId,
        adminId: s.adminId,
        isFinal: !!s.isFinal,
        note: s.note || null,
        clientId: s.clientId || null,
        capturedAt,
      },
    });
    const isNewest = !latest || capturedAt >= latest.capturedAt;
    await tx.pollingUnit.update({
      where: { id: s.pollingUnitId },
      data: {
        ...(isNewest ? figures : {}),
        ...(s.isFinal ? { isFinal: true } : {}),
        lastReportAt: new Date(),
      },
    });
    return report;
  });
  publish({ type: "report", pollingUnitId: s.pollingUnitId });
  return saved;
}
