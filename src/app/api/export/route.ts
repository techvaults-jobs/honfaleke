import { currentAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { loadUnits } from "@/lib/stats";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  const s = v == null ? "" : v instanceof Date ? v.toISOString() : String(v);
  // Quote everything and defuse spreadsheet formulas.
  return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
};
const csv = (rows: unknown[][]) => rows.map((r) => r.map(cell).join(",")).join("\r\n");

/** ?type=units (current figures, default) or ?type=history (every report). */
export async function GET(req: Request) {
  if (!(await currentAdmin())) return new Response("Sign in first", { status: 401 });
  const type = new URL(req.url).searchParams.get("type") === "history" ? "history" : "units";
  let body: string;
  if (type === "units") {
    const units = await loadUnits();
    body = csv([
      ["Ward", "Ward name", "PU", "Polling unit", "Status", "Agent", "Agent phone", "Registered", "Accredited", "Votes cast", "For", "Against", "Rejected", "Final", "Last report", "Flags", "Registered 2023"],
      ...units.map((u) => [u.ward.code, u.ward.name, u.code, u.name, u.status, u.agents.map((a) => a.name).join("; "), u.agents.map((a) => a.phone).join("; "), u.registered, u.accredited, u.votesCast, u.votesFor, u.votesAgainst, u.rejected, u.isFinal ? "yes" : "", u.lastReportAt, u.flags.join("; "), u.registered2023]),
    ]);
  } else {
    const reports = await prisma.report.findMany({
      orderBy: { capturedAt: "asc" },
      include: { pollingUnit: { include: { ward: true } }, agent: { select: { name: true, phone: true } }, admin: { select: { name: true } } },
    });
    body = csv([
      ["Captured at", "Received at", "Ward", "PU", "Polling unit", "By", "Registered", "Accredited", "Votes cast", "For", "Against", "Rejected", "Final", "Note"],
      ...reports.map((r) => [r.capturedAt, r.createdAt, r.pollingUnit.ward.code, r.pollingUnit.code, r.pollingUnit.name, r.admin ? `${r.admin.name} (office)` : `${r.agent?.name} ${r.agent?.phone}`, r.registered, r.accredited, r.votesCast, r.votesFor, r.votesAgainst, r.rejected, r.isFinal ? "yes" : "", r.note]),
    ]);
  }
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  return new Response("﻿" + body, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="faleke-${type}-${stamp}.csv"` },
  });
}
