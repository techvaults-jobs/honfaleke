import { Ban, ClipboardList, UserPlus, Users, Vote } from "lucide-react";
import Link from "next/link";
import { KpiTile } from "@/components/dashboard";
import { Alert } from "@/components/ui/alert";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/auto-refresh";
import { ShareBar } from "@/components/share-bar";
import { StatusBadge } from "@/components/status-badge";
import { TallyChart } from "@/components/tally-chart";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { anomalies, FIGURE_KEYS, FIGURE_LABELS, fmt, pct, unitStatus } from "@/lib/figures";
import { getBase } from "@/lib/hosts";
import { CorrectionForm } from "./correction-form";

export const metadata = { title: "Polling unit" };

const at = (d: Date) => d.toLocaleString("en-NG", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short", timeZone: "Africa/Lagos" });

export default async function UnitDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [admin, base, unit] = await Promise.all([
    requireAdmin(),
    getBase("monitor"),
    prisma.pollingUnit.findUnique({
      where: { id },
      include: {
        ward: true,
        agents: { orderBy: { createdAt: "asc" } },
        reports: { orderBy: { capturedAt: "desc" }, include: { agent: { select: { name: true } }, admin: { select: { name: true } } } },
        photos: { orderBy: { createdAt: "desc" }, include: { agent: { select: { name: true } } } },
      },
    }),
  ]);
  if (!unit) notFound();
  const active = unit.agents.filter((a) => a.status === "ACTIVE");
  const status = unitStatus({ isFinal: unit.isFinal, lastReportAt: unit.lastReportAt, agentCount: active.length });
  const flags = anomalies(unit);

  return (
    <div className="space-y-6">
      <Link href={`${base}/units?ward=${unit.wardId}`} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">← {unit.ward.code} · {unit.ward.name}</Link>

      <section className="relative isolate overflow-hidden rounded-3xl bg-brand-900 p-5 text-white shadow-[0_24px_60px_-30px_rgb(0_56_36/0.8)] sm:p-7">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgb(227_167_47/0.2),transparent_50%)]" />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-gold-500 px-2 py-0.5 text-xs font-black text-brand-950">{unit.ward.code}/{unit.code}</span>
              <StatusBadge status={status} />
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{unit.name}</h1>
            <p className="mt-1 text-sm text-white/70">{unit.ward.name} ward · {active.length ? `Agent: ${active.map((a) => a.name).join(", ")}` : "No agent yet"}</p>
            <div className="mt-3 [&_span]:text-white/70"><AutoRefresh /></div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:min-w-80">
            <div className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-white/70 uppercase"><i className="size-2.5 rounded-sm bg-[#5cb8ec]" /> For</p>
              <p className="mt-1 text-3xl font-black tabular-nums">{fmt(unit.votesFor)}</p>
            </div>
            <div className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-white/70 uppercase"><i className="size-2.5 rounded-sm bg-against" /> Against</p>
              <p className="mt-1 text-3xl font-black tabular-nums">{fmt(unit.votesAgainst)}</p>
            </div>
            <p className="col-span-2 text-center text-xs text-white/70">
              {(unit.votesFor ?? 0) + (unit.votesAgainst ?? 0) ? `${pct(unit.votesFor ?? 0, (unit.votesFor ?? 0) + (unit.votesAgainst ?? 0))}% for us` : "No count yet"}
              {unit.lastReportAt && ` · last update ${unit.lastReportAt.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" })}`}
            </p>
          </div>
        </div>
      </section>

      {flags.length > 0 && <Alert tone="danger"><b>Figures don&apos;t add up:</b> {flags.join(" · ")}</Alert>}

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile icon={ClipboardList} label="Registered" value={fmt(unit.registered)} sub={unit.registered2023 != null ? `2023 register: ${fmt(unit.registered2023)}` : "INEC register at the unit"} />
        <KpiTile icon={Users} label="Accredited" value={fmt(unit.accredited)} sub={unit.registered && unit.accredited != null ? `${pct(unit.accredited, unit.registered)}% turnout` : undefined} progress={unit.registered && unit.accredited != null ? pct(unit.accredited, unit.registered) : undefined} tone="gold" />
        <KpiTile icon={Vote} label="Votes cast" value={fmt(unit.votesCast)} sub={unit.accredited && unit.votesCast != null ? `${pct(unit.votesCast, unit.accredited)}% of accredited` : undefined} />
        <KpiTile icon={Ban} label="Rejected" value={fmt(unit.rejected)} sub="void ballots" tone="warning" />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr] [&>*]:min-w-0">
        <section className="card p-5">
          <h2 className="font-semibold">Running count</h2>
          <p className="mb-3 text-sm text-muted-foreground">Each dot is a report from the agent. Hover for the time and number.</p>
          <TallyChart points={unit.reports.map((r) => ({ at: r.capturedAt, votesFor: r.votesFor, votesAgainst: r.votesAgainst }))} />
          <div className="mt-4"><ShareBar forV={unit.votesFor ?? 0} against={unit.votesAgainst ?? 0} /></div>
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-semibold">Agents</h2>
          {unit.agents.length ? (
            <ul className="space-y-2 text-sm">
              {unit.agents.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">{a.name} {a.status === "DISABLED" && <span className="text-xs text-danger">(disabled)</span>}</p>
                    <p className="text-xs text-muted-foreground">
                      <a href={`tel:${a.phone}`} className="hover:underline">{a.phone}</a> · last seen {a.lastSeenAt ? at(a.lastSeenAt) : "never"}
                    </p>
                  </div>
                  <a href={`https://wa.me/234${a.phone.slice(1)}`} target="_blank" rel="noreferrer" className="btn-ghost px-2.5 py-1.5 text-xs">WhatsApp</a>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-muted/40 px-4 py-8 text-center">
              <UserPlus className="size-8 text-muted-foreground/60" />
              <div>
                <p className="font-medium">No agent at this unit yet</p>
                <p className="text-xs text-muted-foreground">Add the agent for this unit on the Agents page.</p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <Link href={`${base}/agents`} className="btn-primary h-9 px-3 text-xs">Add agent</Link>
              </div>
            </div>
          )}
        </section>
      </div>

      {unit.photos.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-3 font-semibold">I-Reports ({unit.photos.length})</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {unit.photos.map((p) => (
              <a key={p.id} href={`/api/photos/${p.id}`} target="_blank" rel="noreferrer" className="block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/photos/${p.id}`} alt={p.comment ?? ""} loading="lazy" className="aspect-[4/3] w-full rounded-lg object-cover" />
                <p className="mt-1 text-xs text-muted-foreground">{at(p.createdAt)} · {p.kind === "RESULT_SHEET" ? "Result sheet" : p.kind === "INCIDENT" ? "⚠ Incident" : "Situation"}</p>
                {p.comment && <p className="text-sm">{p.comment}</p>}
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="card overflow-x-auto">
        <h2 className="border-b border-border px-5 py-3 font-semibold">Full history ({unit.reports.length})</h2>
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
            <tr>
              <th className="px-4 py-2">Time</th>
              <th className="px-3 py-2">By</th>
              {FIGURE_KEYS.map((k) => <th key={k} className="px-3 py-2 text-right">{FIGURE_LABELS[k].split(" (")[0].replace("Votes ", "").replace(" voters", "")}</th>)}
              <th className="px-3 py-2">Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {unit.reports.map((r) => (
              <tr key={r.id} className={r.adminId ? "bg-gold-100/50" : ""}>
                <td className="px-4 py-2 whitespace-nowrap tabular-nums">{at(r.capturedAt)}{r.isFinal && <span className="ml-1.5 rounded bg-brand-800 px-1 text-[10px] font-bold text-white">FINAL</span>}</td>
                <td className="px-3 py-2 text-xs">{r.admin ? `${r.admin.name} (office)` : r.agent?.name}</td>
                {FIGURE_KEYS.map((k) => <td key={k} className="px-3 py-2 text-right tabular-nums">{r[k] != null ? fmt(r[k]) : ""}</td>)}
                <td className="px-3 py-2 text-xs text-muted-foreground">{r.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!unit.reports.length && <p className="p-6 text-center text-muted-foreground">No reports yet.</p>}
      </section>

      {admin.role === "ADMIN" && (
        <section className="card p-5">
          <h2 className="font-semibold">Back-office entry</h2>
          <p className="mb-3 text-sm text-muted-foreground">For figures phoned in, or to correct a mistake. It is added to the history — nothing is overwritten.</p>
          <CorrectionForm pollingUnitId={unit.id} />
        </section>
      )}
    </div>
  );
}
