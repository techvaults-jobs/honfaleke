import { AlertTriangle, Ban, Camera, CheckCircle2, ClipboardList, MapPin, Radio, ShieldAlert, ShieldCheck, UserCheck, Users, Vote } from "lucide-react";
import Link from "next/link";
import { ApcMark } from "@/components/apc-flag";
import { AutoRefresh } from "@/components/auto-refresh";
import { CandidatePhoto } from "@/components/candidate-photo";
import { ActivityChart, Avatar, KpiTile, ShareDonut, WardBoard } from "@/components/dashboard";
import { ElectionCards } from "@/components/election-tabs";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardHeader } from "@/components/ui/card";
import { prisma } from "@/lib/db";
import { pickElection } from "@/lib/election-settings";
import type { Election } from "@/lib/elections";
import { FIGURE_KEYS, FIGURE_SHORT, fmt, pct } from "@/lib/figures";
import { getBase } from "@/lib/hosts";
import { activityBuckets, byWard, daysToElection, loadUnitsByElection, totals } from "@/lib/stats";

export const metadata = { title: "Overview" };

const time = (d: Date) => d.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" });

export default async function Overview({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { elections, current } = await pickElection((await searchParams).e);
  const ids = elections.map((e) => e.id);
  const [base, byElection, feed, photos, buckets, openConcerns] = await Promise.all([
    getBase("monitor"),
    loadUnitsByElection(ids),
    prisma.report.findMany({
      where: { election: { in: ids } },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { pollingUnit: { include: { ward: true } }, agent: { select: { name: true } }, admin: { select: { name: true } } },
    }),
    prisma.photo.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { pollingUnit: { include: { ward: true } } } }),
    activityBuckets(current.id),
    prisma.concern.findMany({ where: { status: { not: "RESOLVED" } }, select: { severity: true, status: true } }),
  ]);
  const dangerNow = openConcerns.filter((c) => c.severity === "CRITICAL").length;
  const newConcerns = openConcerns.filter((c) => c.status === "OPEN").length;
  const units = byElection.get(current.id)!;
  const t = totals(units);
  const wards = byWard(units);
  const cards = elections.map((info) => {
    const et = totals(byElection.get(info.id)!);
    return { info, forV: et.votesFor, against: et.votesAgainst, reporting: et.reporting, final: et.final, units: et.units };
  });
  // Figures that don't add up in any election need attention, not just this one.
  const flagged = elections.flatMap((info) => byElection.get(info.id)!.filter((u) => u.flags.length).map((u) => ({ u, info })));
  const stale = units.filter((u) => u.status === "STALE");
  const multi = elections.length > 1;
  const short = (e: Election) => elections.find((x) => x.id === e)?.short ?? e;
  const home = base || "/";
  const q = `e=${current.id}`;
  const tally = t.votesFor + t.votesAgainst;
  const lead = t.votesFor - t.votesAgainst;
  const days = daysToElection();

  return (
    <div className="space-y-6">
      {multi && (
        <section aria-label="All elections today" className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-bold tracking-wide text-brand-900 uppercase">Today&apos;s elections</h2>
            <p className="text-xs text-muted-foreground">Choose an election to see its wards, flags and turnout below.</p>
          </div>
          <ElectionCards cards={cards} current={current.id} href={(e) => `${home}?e=${e}`} />
        </section>
      )}

      {/* Situation-room banner */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-brand-900 text-white shadow-[0_24px_60px_-30px_rgb(0_56_36/0.8)]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgb(227_167_47/0.22),transparent_50%),radial-gradient(ellipse_at_bottom_left,rgb(57_164_83/0.25),transparent_55%)]" />
        {/* Phone: photo across the top, then everything stacked. Tablet and laptop:
            photo beside the title, donut under it, numbers beside the donut.
            Wide screens: one row. The photo box never changes shape. */}
        <div className="grid gap-5 p-5 sm:grid-cols-[12.5rem_minmax(0,1fr)] sm:gap-x-7 sm:gap-y-6 sm:p-7 2xl:grid-cols-[13.5rem_minmax(0,1.15fr)_auto_minmax(0,1fr)] 2xl:items-center">
          <CandidatePhoto
            election={current.id}
            name={current.ticket}
            className="-mx-5 -mt-5 aspect-[4/3] sm:m-0 sm:self-center sm:rounded-2xl sm:shadow-[0_18px_40px_-20px_rgb(0_0_0/0.8)] sm:ring-1 sm:ring-white/15"
          />
          <div className="min-w-0 self-center">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold backdrop-blur">
                <ApcMark size={18} className="rounded-sm" /> Situation room
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-500/15 px-2.5 py-1 text-xs font-semibold text-gold-300">
                <Radio className="size-3.5" /> {days > 0 ? `${days} day${days === 1 ? "" : "s"} to election day` : "Election day"}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">{current.name}</h1>
            <p className="mt-1.5 text-base leading-snug font-bold text-balance text-white">{current.ticket ?? "APC candidate not set"}</p>
            <p className="mt-0.5 text-sm text-white/70">APC · {current.area}</p>
            <p className="mt-1 text-xs text-white/55">Latest figure from each of the {t.units} polling units in Ikeja Federal Constituency.</p>
            <div className="mt-4 [&_span]:text-white/70"><AutoRefresh /></div>
          </div>
          <div className="mx-auto self-center"><ShareDonut forV={t.votesFor} against={t.votesAgainst} forLabel={current.forLabel} /></div>
          <div className="grid min-w-0 grid-cols-2 gap-3 self-center">
            <div className="min-w-0 rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10">
              <p className="flex min-w-0 items-start gap-1.5 text-[11px] leading-tight font-semibold tracking-wider text-white/70 uppercase max-sm:min-h-[2.5em]">
                <i className="mt-px size-2.5 shrink-0 rounded-sm bg-[#5cb8ec]" /> <span className="min-w-0 break-words">For {current.candidate ?? "APC"}</span>
              </p>
              <p className="mt-1 truncate text-3xl font-black tabular-nums sm:text-4xl">{fmt(t.votesFor)}</p>
            </div>
            <div className="min-w-0 rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10">
              <p className="flex items-start gap-1.5 text-[11px] leading-tight font-semibold tracking-wider text-white/70 uppercase max-sm:min-h-[2.5em]"><i className="mt-px size-2.5 shrink-0 rounded-sm bg-against" /> Against</p>
              <p className="mt-1 truncate text-3xl font-black tabular-nums sm:text-4xl">{fmt(t.votesAgainst)}</p>
            </div>
            <div className="col-span-2 flex items-center justify-between gap-3 rounded-2xl bg-gold-500 px-4 py-3 text-brand-950">
              <span className="text-xs font-bold tracking-wider uppercase">{tally ? (lead >= 0 ? "Our lead" : "Behind by") : "Lead"}</span>
              <span className="text-2xl font-black tabular-nums">{tally ? `${lead >= 0 ? "+" : "−"}${fmt(Math.abs(lead))}` : "—"}</span>
              <span className="text-xs font-semibold whitespace-nowrap">{t.reporting} units in</span>
            </div>
          </div>
        </div>
      </section>

      {openConcerns.length > 0 && (
        <Link href={`${base}/concerns`} className={`flex flex-wrap items-center gap-3 rounded-2xl px-5 py-3.5 font-semibold ${dangerNow ? "bg-danger text-white" : "bg-danger-soft text-danger"}`}>
          <ShieldAlert className="size-5 shrink-0" />
          <span>
            {openConcerns.length} concern{openConcerns.length === 1 ? "" : "s"} need action
            {newConcerns > 0 && ` · ${newConcerns} not yet acknowledged`}
            {dangerNow > 0 && ` · ${dangerNow} danger now`}
          </span>
          <span className="ml-auto text-sm underline underline-offset-4">Open concerns</span>
        </Link>
      )}

      {/* Coverage */}
      <section className="motion-rise grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTile icon={MapPin} label="Units reporting" value={`${t.reporting}/${t.units}`} sub={`${pct(t.reporting, t.units)}% of polling units`} progress={pct(t.reporting, t.units)} href={`${base}/units?status=REPORTING&${q}`} />
        <KpiTile icon={UserCheck} label="Units with agent" value={fmt(t.withAgent)} sub={`${t.units - t.withAgent} still need one`} progress={pct(t.withAgent, t.units)} tone="gold" href={`${base}/units?status=NO_AGENT&${q}`} />
        <KpiTile icon={CheckCircle2} label="Final results" value={fmt(t.final)} sub="from signed EC8A sheets" progress={pct(t.final, t.units)} href={`${base}/units?status=FINAL&${q}`} />
        <KpiTile icon={AlertTriangle} label="Flags" value={fmt(t.flagged)} sub="figures that don't add up" tone={t.flagged ? "danger" : "warning"} href={`${base}/units?status=FLAGGED&${q}`} />
      </section>

      {/* Turnout */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTile icon={ClipboardList} label="Registered" value={fmt(t.registered)} sub="INEC register, reporting units" />
        <KpiTile icon={Users} label="Accredited" value={fmt(t.accredited)} sub={t.turnoutReg ? `${pct(t.turnoutAcc, t.turnoutReg)}% turnout` : "turnout shows once units report"} progress={t.turnoutReg ? pct(t.turnoutAcc, t.turnoutReg) : undefined} tone="gold" />
        <KpiTile icon={Vote} label="Votes cast" value={fmt(t.votesCast)} sub={t.accredited ? `${pct(t.votesCast, t.accredited)}% of accredited` : undefined} />
        <KpiTile icon={Ban} label="Rejected" value={fmt(t.rejected)} sub="void ballots" tone="warning" />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr] [&>*]:min-w-0">
        <Card className="overflow-hidden">
          <CardHeader title="Wards" description={`${current.name}: ranked by votes counted. Bars show the split for and against.`} action={<Link href={`${base}/units?${q}`} className="text-sm font-medium text-primary hover:underline">All units</Link>} />
          <WardBoard wards={wards} base={base} />
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Reports coming in" description={`${multi ? `${current.name} · ` : ""}per 30 minutes, last 12 hours`} />
            <div className="p-4"><ActivityChart buckets={buckets} /></div>
          </Card>
          <Card>
            <CardHeader title={<span className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-warning" /> Needs attention</span>} description={flagged.length + stale.length ? `${flagged.length} flagged · ${stale.length} quiet for 30+ min` : undefined} />
            <ul className="max-h-72 divide-y divide-border overflow-y-auto text-sm">
              {flagged.map(({ u, info }) => (
                <li key={`${info.id}-${u.id}`} className="flex gap-3 px-5 py-3">
                  <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-danger-soft text-danger"><AlertTriangle className="size-4" /></span>
                  <div className="min-w-0">
                    <Link href={`${base}/units/${u.id}?e=${info.id}`} className="font-medium text-foreground hover:text-primary">{u.ward.code}/{u.code} {u.name}</Link>
                    <p className="text-xs text-danger">{multi && <b>{info.short}: </b>}{u.flags.join(" · ")}</p>
                  </div>
                </li>
              ))}
              {stale.slice(0, 15).map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-2 px-5 py-3">
                  <Link href={`${base}/units/${u.id}?${q}`} className="truncate text-foreground hover:text-primary">{u.ward.code}/{u.code} {u.name}</Link>
                  <StatusBadge status="STALE" />
                </li>
              ))}
              {!flagged.length && !stale.length && (
                <li className="flex flex-col items-center gap-2 px-5 py-8 text-center text-muted-foreground">
                  <CheckCircle2 className="size-8 text-success" /> Nothing needs attention right now.
                </li>
              )}
            </ul>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr] [&>*]:min-w-0">
        <Card>
          <CardHeader title="Latest updates" description={multi ? "Every election, newest first" : "Newest first"} />
          <ol className="divide-y divide-border">
            {feed.map((r) => {
              const who = r.admin ? `${r.admin.name} (office)` : (r.agent?.name ?? "Agent");
              return (
                <li key={r.id} className="flex gap-3 px-5 py-3">
                  <Avatar name={r.admin?.name ?? r.agent?.name ?? "?"} className={r.admin ? "bg-gold-500 text-brand-950" : undefined} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <Link href={`${base}/units/${r.pollingUnitId}?e=${r.election}`} className="truncate font-semibold text-foreground hover:text-primary">
                        {r.pollingUnit.ward.code}/{r.pollingUnit.code} {r.pollingUnit.name}
                      </Link>
                      <span className="text-xs text-muted-foreground tabular-nums">{time(r.createdAt)}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {multi && <span className="rounded-md bg-gold-100 px-1.5 py-0.5 text-[10px] font-bold text-brand-900 uppercase">{short(r.election)}</span>}
                      {r.isFinal && <span className="rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">FINAL</span>}
                      {FIGURE_KEYS.filter((k) => r[k] != null).map((k) => (
                        <span key={k} className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                          {FIGURE_SHORT[k]}{" "}
                          <b className="text-foreground tabular-nums">{fmt(r[k])}</b>
                        </span>
                      ))}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{who}</p>
                  </div>
                </li>
              );
            })}
            {!feed.length && <li className="px-5 py-10 text-center text-muted-foreground">No reports yet. They appear here the moment agents send them.</li>}
          </ol>
        </Card>
        <Card>
          <CardHeader
            title={<span className="inline-flex items-center gap-2"><Camera className="size-4 text-primary" /> I-Reports</span>}
            action={<Link href={`${base}/photos`} className="text-sm font-medium text-primary hover:underline">View all</Link>}
          />
          <div className="grid grid-cols-2 gap-2.5 p-4 sm:grid-cols-3">
            {photos.map((p) => (
              <Link key={p.id} href={`${base}/units/${p.pollingUnitId}`} className="group relative block overflow-hidden rounded-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/photos/${p.id}`} alt={p.comment ?? ""} loading="lazy" className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 pt-6 pb-1.5 text-[11px] font-semibold text-white">
                  {p.kind === "INCIDENT" ? "⚠ " : p.kind === "RESULT_SHEET" && multi ? `${short(p.election ?? "HOUSE")} sheet · ` : ""}{p.pollingUnit.ward.code}/{p.pollingUnit.code} · {time(p.createdAt)}
                </span>
              </Link>
            ))}
            {!photos.length && (
              <div className="col-span-full flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
                <Camera className="size-8 opacity-40" /> Pictures from agents appear here.
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
