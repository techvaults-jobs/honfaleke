import { LineChart } from "lucide-react";
import { fmt } from "@/lib/figures";

type Point = { at: Date; votesFor: number | null; votesAgainst: number | null };

const W = 640, H = 220, L = 44, R = 64, T = 12, B = 28;

function niceMax(v: number) {
  if (v <= 10) return 10;
  const p = 10 ** Math.floor(Math.log10(v));
  return Math.ceil(v / p) * p;
}

/**
 * Running count for vs against over the day. Each report carries the latest
 * total, so the lines step: a value holds until the next report replaces it.
 */
export function TallyChart({ points }: { points: Point[] }) {
  // Carry each series forward through reports that only sent the other one.
  const rows: { t: number; f: number | null; a: number | null }[] = [];
  for (const p of points.slice().sort((x, y) => x.at.getTime() - y.at.getTime())) {
    const prev = rows[rows.length - 1];
    const f = p.votesFor ?? prev?.f ?? null;
    const a = p.votesAgainst ?? prev?.a ?? null;
    if (f != null || a != null) rows.push({ t: p.at.getTime(), f, a });
  }
  if (rows.length < 1) return <p className="py-10 text-center text-sm text-neutral-500">No running counts yet.</p>;

  const t0 = rows[0].t, t1 = Math.max(rows[rows.length - 1].t, t0 + 15 * 60_000);
  const max = niceMax(Math.max(...rows.map((r) => Math.max(r.f ?? 0, r.a ?? 0))));
  const x = (t: number) => L + ((t - t0) / (t1 - t0)) * (W - L - R);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const path = (key: "f" | "a") => {
    let d = "", prev: number | null = null;
    for (const r of rows) {
      const v = r[key];
      if (v == null) continue;
      d += prev == null ? `M${x(r.t)},${y(v)}` : `H${x(r.t)}V${y(v)}`;
      prev = v;
    }
    return d ? d + `H${x(t1)}` : "";
  };
  const last = rows[rows.length - 1];
  const hhmm = (t: number) => new Date(t).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" });
  const ticks = [0, 0.5, 1].map((k) => Math.round(max * k));
  const series = [
    { key: "f" as const, label: "For", cls: "stroke-for", fill: "fill-for" },
    { key: "a" as const, label: "Against", cls: "stroke-against", fill: "fill-against" },
  ];

  return (
    <figure>
      <div className="mb-2 flex gap-4 text-xs text-neutral-600">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5"><svg width="16" height="4"><line x1="0" y1="2" x2="16" y2="2" strokeWidth="2" className={s.cls} /></svg>{s.label}</span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Running count for and against over time">
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="stroke-neutral-200" strokeWidth="1" />
            <text x={L - 6} y={y(v) + 4} textAnchor="end" className="fill-neutral-500 text-[11px]">{fmt(v)}</text>
          </g>
        ))}
        <text x={L} y={H - 8} className="fill-neutral-500 text-[11px]">{hhmm(t0)}</text>
        <text x={W - R} y={H - 8} textAnchor="end" className="fill-neutral-500 text-[11px]">{hhmm(t1)}</text>
        {series.map((s) => (
          <g key={s.key}>
            <path d={path(s.key)} fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className={s.cls} />
            {rows.map((r, i) =>
              r[s.key] == null ? null : (
                <circle key={i} cx={x(r.t)} cy={y(r[s.key]!)} r="4.5" className={`${s.fill} stroke-white`} strokeWidth="2">
                  <title>{`${hhmm(r.t)} · ${s.label}: ${fmt(r[s.key])}`}</title>
                </circle>
              ),
            )}
            {last[s.key] != null && (
              <text x={W - R + 6} y={y(last[s.key]!) + 4} className="fill-neutral-800 text-[12px] font-semibold">{`${s.label} ${fmt(last[s.key])}`}</text>
            )}
          </g>
        ))}
      </svg>
    </figure>
  );
}
