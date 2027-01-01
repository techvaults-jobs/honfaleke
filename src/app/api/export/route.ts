import { currentAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { activeElections } from "@/lib/election-settings";
import { ELECTION_META } from "@/lib/elections";
import { loadUnitsByElection } from "@/lib/stats";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  const s = v == null ? "" : v instanceof Date ? v.toISOString() : String(v);
  // Quote everything and defuse spreadsheet formulas.
  return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
};
const csv = (rows: unknown[][]) => rows.map((r) => r.map(cell).join(",")).join("\r\n");

/**
 * ?type=units (current figures, default): one row per unit, with a block of
 * columns for each election. ?type=history: every report, with its election.
 */
export async function GET(req: Request) {
  if (!(await currentAdmin())) return new Response("Sign in first", { status: 401 });
  const type = new URL(req.url).searchParams.get("type") === "history" ? "history" : "units";
  let body: string;
  if (type === "units") {
    const elections = await activeElections();
    const byElection = await loadUnitsByElection(elections.map((e) => e.id));
    const first = byElection.get(elections[0].id)!;
    const cols = ["Status", "Accredited", "Votes cast", "APC", "Others", "Rejected", "Final", "Last report", "Flags"];
    body = csv([
      ["Ward", "Ward name", "PU", "Polling unit", "Agent", "Agent phone", "Registered", "Registered 2023", ...elections.flatMap((e) => cols.map((c) => `${e.short}: ${c}`))],
      ...first.map((u, i) => [
        u.ward.code,
        u.ward.name,
        u.code,
        u.name,
        u.agents.map((a) => a.name).join("; "),
        u.agents.map((a) => a.phone).join("; "),
        u.registered,
        u.registered2023,
        ...elections.flatMap((e) => {
          const x = byElection.get(e.id)![i];
          return [x.status, x.accredited, x.votesCast, x.votesFor, x.votesAgainst, x.rejected, x.isFinal ? "yes" : "", x.resultAt, x.flags.join("; ")];
        }),
      ]),
    ]);
  } else {
    const reports = await prisma.report.findMany({
      orderBy: { capturedAt: "asc" },
      include: { pollingUnit: { include: { ward: true } }, agent: { select: { name: true, phone: true } }, admin: { select: { name: true } } },
    });
    body = csv([
      ["Captured at", "Received at", "Election", "Ward", "PU", "Polling unit", "By", "Registered", "Accredited", "Votes cast", "APC", "Others", "Rejected", "Final", "Note"],
      ...reports.map((r) => [r.capturedAt, r.createdAt, ELECTION_META[r.election].name, r.pollingUnit.ward.code, r.pollingUnit.code, r.pollingUnit.name, r.admin ? `${r.admin.name} (office)` : `${r.agent?.name} ${r.agent?.phone}`, r.registered, r.accredited, r.votesCast, r.votesFor, r.votesAgainst, r.rejected, r.isFinal ? "yes" : "", r.note]),
    ]);
  }
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  return new Response("﻿" + body, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="faleke-${type}-${stamp}.csv"` },
  });
}
