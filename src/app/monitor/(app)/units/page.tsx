import Link from "next/link";
import { AutoRefresh } from "@/components/auto-refresh";
import { ElectionMarks, ElectionTabs } from "@/components/election-tabs";
import { StatusBadge } from "@/components/status-badge";
import { prisma } from "@/lib/db";
import { pickElection } from "@/lib/election-settings";
import type { Election } from "@/lib/elections";
import { fmt, STATUS_LABEL } from "@/lib/figures";
import { getBase } from "@/lib/hosts";
import { loadUnits } from "@/lib/stats";

export const metadata = { title: "Polling units" };

export default async function Units({ searchParams }: { searchParams: Promise<{ ward?: string; status?: string; q?: string; e?: string }> }) {
  const sp = await searchParams;
  const { elections, current } = await pickElection(sp.e);
  const [base, wards, all] = await Promise.all([
    getBase("monitor"),
    prisma.ward.findMany({ orderBy: { code: "asc" } }),
    loadUnits(current.id, sp.ward ? { wardId: sp.ward } : {}),
  ]);
  const multi = elections.length > 1;
  const q = sp.q?.trim().toLowerCase();
  const units = all.filter(
    (u) =>
      (!sp.status || (sp.status === "FLAGGED" ? u.flags.length > 0 : u.status === sp.status)) &&
      (!q || `${u.code} ${u.name} ${u.agents.map((a) => `${a.name} ${a.phone}`).join(" ")}`.toLowerCase().includes(q)),
  );

  const counts: Record<string, number> = { ALL: all.length, FLAGGED: all.filter((u) => u.flags.length).length };
  for (const u of all) counts[u.status] = (counts[u.status] ?? 0) + 1;
  const link = (status: string | undefined, election: Election = current.id) => {
    const qs = new URLSearchParams();
    if (multi) qs.set("e", election);
    if (sp.ward) qs.set("ward", sp.ward);
    if (status) qs.set("status", status);
    if (sp.q) qs.set("q", sp.q);
    return `${base}/units${qs.size ? `?${qs}` : ""}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">Polling units</h1>
          <p className="text-sm text-muted-foreground">
            {multi && <><b className="text-foreground">{current.name}</b> · </>}Showing {units.length} of {all.length}{sp.ward ? " in this ward" : ""}. Tap a unit for its history, chart and pictures.
          </p>
        </div>
        <AutoRefresh seconds={20} />
      </div>
      <ElectionTabs elections={elections} current={current.id} href={(e) => link(sp.status, e)} />
      <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Filter by status">
        {[
          [undefined, "All", counts.ALL, "bg-primary text-primary-foreground"],
          ["REPORTING", STATUS_LABEL.REPORTING, counts.REPORTING ?? 0, "bg-success text-white"],
          ["FINAL", STATUS_LABEL.FINAL, counts.FINAL ?? 0, "bg-brand-800 text-white"],
          ["STALE", STATUS_LABEL.STALE, counts.STALE ?? 0, "bg-warning text-white"],
          ["AWAITING", STATUS_LABEL.AWAITING, counts.AWAITING ?? 0, "bg-foreground text-background"],
          ["NO_AGENT", STATUS_LABEL.NO_AGENT, counts.NO_AGENT ?? 0, "bg-danger text-white"],
          ["FLAGGED", "Flagged", counts.FLAGGED, "bg-danger text-white"],
        ].map(([status, label, n, activeCls]) => {
          const active = (sp.status ?? undefined) === status;
          return (
            <Link
              key={String(label)}
              href={link(status as string | undefined)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${active ? `${activeCls} border-transparent shadow-sm` : "border-border bg-card text-foreground hover:bg-muted"}`}
            >
              {label as string}
              <span className={`rounded-full px-1.5 text-xs font-bold tabular-nums ${active ? "bg-white/20" : "bg-muted text-muted-foreground"}`}>{n as number}</span>
            </Link>
          );
        })}
      </nav>
      <form className="card flex flex-wrap items-end gap-3 p-4">
        <div>
          <label className="label text-xs" htmlFor="ward">Ward</label>
          <select id="ward" name="ward" defaultValue={sp.ward ?? ""} className="input">
            <option value="">All wards</option>
            {wards.map((w) => <option key={w.id} value={w.id}>{w.code} · {w.name}</option>)}
          </select>
        </div>
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        {multi && <input type="hidden" name="e" value={current.id} />}
        <div className="min-w-48 flex-1">
          <label className="label text-xs" htmlFor="q">Search</label>
          <input id="q" name="q" defaultValue={sp.q} placeholder="Unit name, code, agent or phone" className="input" />
        </div>
        <button className="btn-primary">Apply</button>
        {(sp.ward || sp.status || sp.q) && <Link href={multi ? `${base}/units?e=${current.id}` : `${base}/units`} className="btn-ghost">Clear</Link>}
      </form>
      <div className="card overflow-x-auto">
        <div className="h-1 bg-gradient-to-r from-apc-green via-white to-apc-blue" aria-hidden />
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-left text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            <tr>
              <th className="px-4 py-2">Unit</th>
              <th className="px-3 py-2">Status</th>
              {multi && <th className="px-3 py-2" title="House of Reps · Senate · Presidential">Elections</th>}
              <th className="px-3 py-2">Agent</th>
              <th className="px-3 py-2 text-right">Reg.</th>
              <th className="px-3 py-2 text-right">Accr.</th>
              <th className="px-3 py-2 text-right">Cast</th>
              <th className="px-3 py-2 text-right">APC</th>
              <th className="px-3 py-2 text-right">Others</th>
              <th className="px-3 py-2 text-right">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {units.map((u) => (
              <tr key={u.id} className={u.flags.length ? "bg-danger-soft/60" : "hover:bg-muted/60"}>
                <td className="px-4 py-2">
                  <Link href={`${base}/units/${u.id}${multi ? `?e=${current.id}` : ""}`} className="font-medium text-primary hover:underline">{u.ward.code}/{u.code}</Link>
                  <p className="max-w-64 truncate text-xs text-muted-foreground" title={u.name}>{u.name}</p>
                  {u.flags.length > 0 && <p className="text-xs text-danger">⚠ {u.flags[0]}</p>}
                </td>
                <td className="px-3 py-2"><StatusBadge status={u.status} /></td>
                {multi && <td className="px-3 py-2"><ElectionMarks elections={elections} marks={u.marks} /></td>}
                <td className="px-3 py-2 text-xs">{u.agents.map((a) => <div key={a.id}>{a.name}<br /><span className="text-muted-foreground">{a.phone}</span></div>)}{!u.agents.length && "—"}</td>
                <td className="px-3 py-2 text-right tabular-nums">{u.registered != null ? fmt(u.registered) : <span className="text-muted-foreground" title="2023 register">{fmt(u.registered2023)}</span>}</td>
                <td className="px-3 py-2 text-right tabular-nums">{fmt(u.accredited)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{fmt(u.votesCast)}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">{fmt(u.votesFor)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{fmt(u.votesAgainst)}</td>
                <td className="px-3 py-2 text-right text-xs text-muted-foreground tabular-nums">
                  {u.resultAt?.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" }) ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!units.length && <p className="p-8 text-center text-muted-foreground">No polling units match.</p>}
      </div>
      <p className="text-xs text-muted-foreground">
        Grey registered figures are from the 2023 register, shown until the agent reports the INEC figure for 2027. The register is the same for every election.
        {multi && " R · S · P show the House of Reps, Senate and Presidential counts: grey not started, green counting, dark final."}
      </p>
    </div>
  );
}
