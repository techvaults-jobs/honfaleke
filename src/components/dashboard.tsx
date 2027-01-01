import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { fmt, pct } from "@/lib/figures";
import { cn } from "@/lib/utils";

/** KPI tile: icon, value, sub line and an optional progress bar toward a total. */
export function KpiTile({
  icon: Icon,
  label,
  value,
  sub,
  progress,
  tone = "primary",
  href,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  sub?: string;
  progress?: number;
  tone?: "primary" | "gold" | "warning" | "danger";
  href?: string;
}) {
  const tones = {
    primary: { chip: "bg-primary-soft text-primary", bar: "bg-primary" },
    gold: { chip: "bg-gold-100 text-brand-900", bar: "bg-gold-500" },
    warning: { chip: "bg-warning-soft text-warning", bar: "bg-warning" },
    danger: { chip: "bg-danger-soft text-danger", bar: "bg-danger" },
  }[tone];
  const body = (
    <div className="card group relative h-full overflow-hidden p-4 transition-shadow hover:shadow-[0_16px_36px_-18px_rgb(0_56_36/0.35)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl transition-transform group-hover:scale-105", tones.chip)}>
          <Icon className="size-[18px]" />
        </span>
      </div>
      <p className="mt-1 text-3xl font-extrabold tracking-tight text-foreground tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
      {progress != null && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
          <div className={cn("h-full rounded-full transition-[width] duration-700", tones.bar)} style={{ width: `${Math.min(100, progress)}%` }} />
        </div>
      )}
    </div>
  );
  return href ? <Link href={href} className="block rounded-2xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">{body}</Link> : body;
}

/** For vs against as a donut, with a 2px surface gap between the two parts. */
export function ShareDonut({ forV, against, forLabel = "APC", size = 168 }: { forV: number; against: number; forLabel?: string; size?: number }) {
  const total = forV + against;
  const r = 42, c = 2 * Math.PI * r, gap = total && forV && against ? 2.2 : 0;
  const forLen = total ? (forV / total) * c : 0;
  const share = pct(forV, total);
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`For ${share}%, against ${total ? Math.round((100 - share) * 10) / 10 : 0}%`} className="-rotate-90">
      <circle cx="50" cy="50" r={r} fill="none" strokeWidth="12" className="stroke-white/10" />
      {total > 0 && (
        <>
          <circle cx="50" cy="50" r={r} fill="none" strokeWidth="12" className="stroke-against" strokeDasharray={`${Math.max(0, c - forLen - gap)} ${c}`} strokeDashoffset={-(forLen + gap / 2)}>
            <title>{`Against: ${fmt(against)} (${Math.round((100 - share) * 10) / 10}%)`}</title>
          </circle>
          <circle cx="50" cy="50" r={r} fill="none" strokeWidth="12" className="stroke-[#5cb8ec]" strokeDasharray={`${Math.max(0, forLen - gap)} ${c}`} strokeDashoffset={-gap / 2} strokeLinecap="butt">
            <title>{`For ${forLabel}: ${fmt(forV)} (${share}%)`}</title>
          </circle>
        </>
      )}
      <g className="rotate-90" style={{ transformOrigin: "50px 50px" }}>
        <text x="50" y="49" textAnchor="middle" className="fill-white text-[17px] font-extrabold">{total ? `${share}%` : "—"}</text>
        <text x="50" y="62" textAnchor="middle" className="fill-white/70 text-[7px] font-semibold tracking-widest uppercase">for us</text>
      </g>
    </svg>
  );
}

/** Reports received per 30 minutes: one series, so no legend; hover for values. */
export function ActivityChart({ buckets }: { buckets: { start: Date; count: number }[] }) {
  const max = Math.max(1, ...buckets.map((b) => b.count));
  const total = buckets.reduce((n, b) => n + b.count, 0);
  const W = 600, H = 150, L = 28, B = 22, T = 8;
  const bw = (W - L) / buckets.length;
  const barW = Math.min(18, bw - 4);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const hhmm = (d: Date) => d.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" });
  if (!total) return <p className="grid h-[150px] place-items-center text-sm text-muted-foreground">No reports in the last 12 hours yet.</p>;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${total} reports in the last 12 hours`}>
      {[0, max].map((v) => (
        <g key={v}>
          <line x1={L} x2={W} y1={y(v)} y2={y(v)} className="stroke-border" strokeWidth="1" />
          <text x={L - 6} y={y(v) + 4} textAnchor="end" className="fill-muted-foreground text-[10px]">{v}</text>
        </g>
      ))}
      {buckets.map((b, i) => {
        const h = Math.max(b.count ? 3 : 0, H - B - y(b.count));
        const x = L + i * bw + (bw - barW) / 2;
        return (
          <g key={i}>
            <rect x={L + i * bw} y={T} width={bw} height={H - T - B} fill="transparent">
              <title>{`${hhmm(b.start)}: ${b.count} report${b.count === 1 ? "" : "s"}`}</title>
            </rect>
            {h > 0 && <path d={`M${x},${H - B} v${-(h - 4)} q0,-4 4,-4 h${barW - 8} q4,0 4,4 v${h - 4} z`} className="pointer-events-none fill-brand-600" />}
            {i % 4 === 0 && <text x={L + i * bw + bw / 2} y={H - 6} textAnchor="middle" className="fill-muted-foreground text-[10px]">{hhmm(b.start)}</text>}
          </g>
        );
      })}
    </svg>
  );
}

type WardRow = { wardId: string; code: string; name: string; t: { units: number; reporting: number; withAgent: number; flagged: number; votesFor: number; votesAgainst: number; accredited: number } };

/** Wards ranked by votes counted, each with its for/against split and coverage. */
export function WardBoard({ wards, base }: { wards: WardRow[]; base: string }) {
  const rows = [...wards].sort((a, b) => b.t.votesFor + b.t.votesAgainst - (a.t.votesFor + a.t.votesAgainst));
  return (
    <ul className="divide-y divide-border">
      {rows.map((w) => {
        const total = w.t.votesFor + w.t.votesAgainst;
        const f = pct(w.t.votesFor, total);
        const lead = w.t.votesFor - w.t.votesAgainst;
        return (
          <li key={w.wardId} className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] sm:items-center">
            <div className="min-w-0">
              <Link href={`${base}/units?ward=${w.wardId}`} className="font-semibold text-foreground hover:text-primary">
                <span className="mr-1.5 rounded-md bg-primary-soft px-1.5 py-0.5 text-[11px] font-bold text-primary">{w.code}</span>
                {w.name}
              </Link>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <div className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-muted" title={`${w.t.reporting} of ${w.t.units} units reporting`}>
                  <div className="h-full rounded-full bg-primary" style={{ width: `${pct(w.t.reporting, w.t.units)}%` }} />
                </div>
                <span className="whitespace-nowrap">{w.t.reporting}/{w.t.units} reporting</span>
                <span className="whitespace-nowrap">· {w.t.withAgent} agents</span>
                {w.t.flagged > 0 && <span className="rounded-full bg-danger-soft px-1.5 font-semibold whitespace-nowrap text-danger">{w.t.flagged} flagged</span>}
              </div>
            </div>
            <div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-muted-foreground">For <b className="text-foreground tabular-nums">{fmt(w.t.votesFor)}</b></span>
                <span className={cn("font-semibold tabular-nums", total === 0 ? "text-muted-foreground" : lead >= 0 ? "text-success" : "text-danger")}>
                  {total ? `${lead >= 0 ? "+" : "−"}${fmt(Math.abs(lead))}` : "No counts"}
                </span>
                <span className="text-muted-foreground">Against <b className="text-foreground tabular-nums">{fmt(w.t.votesAgainst)}</b></span>
              </div>
              <div className="mt-1.5 flex h-3 gap-[2px] overflow-hidden rounded-full bg-muted" title={total ? `For ${f}% · Against ${Math.round((100 - f) * 10) / 10}%` : "No counts yet"}>
                {total > 0 && (
                  <>
                    <div className="bg-for" style={{ width: `${f}%` }} />
                    <div className="flex-1 bg-against" />
                  </>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return <span className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-gold-500", className)}>{initials || "?"}</span>;
}
