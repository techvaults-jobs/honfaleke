import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import type { Election, ElectionInfo } from "@/lib/elections";
import { fmt, pct } from "@/lib/figures";
import { cn } from "@/lib/utils";

/** Compact tabs to switch a page between the day's elections. */
export function ElectionTabs({ elections, current, href }: { elections: ElectionInfo[]; current: Election; href: (e: Election) => string }) {
  if (elections.length < 2) return null;
  return (
    <nav aria-label="Election" className="inline-flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-border bg-card p-1 shadow-sm">
      {elections.map((e) => {
        const on = e.id === current;
        return (
          <Link
            key={e.id}
            href={href(e.id)}
            aria-current={on ? "page" : undefined}
            className={cn("shrink-0 rounded-xl px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors", on ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
          >
            {e.name}
          </Link>
        );
      })}
    </nav>
  );
}

export type ElectionCardData = { info: ElectionInfo; forV: number; against: number; reporting: number; final: number; units: number };

/**
 * One card per election, side by side: the APC share, the lead and how many
 * units are in. Each card opens that election, so the row doubles as tabs.
 */
export function ElectionCards({ cards, current, href, scope = "units" }: { cards: ElectionCardData[]; current: Election; href: (e: Election) => string; scope?: "units" | "unit" }) {
  return (
    <nav aria-label="Elections" className={cn("grid gap-3", cards.length === 3 ? "md:grid-cols-3" : cards.length === 2 ? "sm:grid-cols-2" : "")}>
      {cards.map(({ info, forV, against, reporting, final, units }) => {
        const on = info.id === current;
        const total = forV + against;
        const share = pct(forV, total);
        const lead = forV - against;
        return (
          <Link
            key={info.id}
            href={href(info.id)}
            aria-current={on ? "page" : undefined}
            className={cn(
              "card group relative block overflow-hidden p-4 transition-shadow hover:shadow-[0_16px_36px_-18px_rgb(0_56_36/0.35)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              on && "ring-2 ring-primary",
            )}
          >
            {on && <span className="absolute inset-x-0 top-0 h-1 bg-gold-500" />}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-bold text-brand-900">{info.name}</p>
                <p className="truncate text-xs text-muted-foreground" title={info.ticket ?? undefined}>APC: {info.ticket ?? "candidate not set"}</p>
              </div>
              <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-bold tabular-nums", total === 0 ? "bg-muted text-muted-foreground" : lead >= 0 ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
                {total ? `${lead >= 0 ? "+" : "−"}${fmt(Math.abs(lead))}` : "No count"}
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between text-xs text-muted-foreground">
              <span>APC <b className="text-base text-foreground tabular-nums">{fmt(forV)}</b></span>
              <span className="text-sm font-bold text-foreground tabular-nums">{total ? `${share}%` : "—"}</span>
              <span>Others <b className="text-base text-foreground tabular-nums">{fmt(against)}</b></span>
            </div>
            <div className="mt-1.5 flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-muted">
              {total > 0 && (
                <>
                  <div className="bg-for" style={{ width: `${share}%` }} />
                  <div className="flex-1 bg-against" />
                </>
              )}
            </div>
            <p className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              {scope === "unit" ? (
                final ? <><CheckCircle2 className="size-3.5 text-success" /> Final result in</> : reporting ? "Counting" : "No report yet"
              ) : (
                <>
                  <b className="text-foreground tabular-nums">{reporting}/{units}</b> reporting · <b className="text-foreground tabular-nums">{final}</b> final
                </>
              )}
            </p>
          </Link>
        );
      })}
    </nav>
  );
}

const LETTER: Record<Election, string> = { HOUSE: "R", SENATE: "S", PRESIDENTIAL: "P" };

/** Tiny R · S · P markers: grey not started, green counting, solid final. */
export function ElectionMarks({ elections, marks }: { elections: ElectionInfo[]; marks: { election: Election; isFinal: boolean; reporting: boolean }[] }) {
  return (
    <span className="inline-flex gap-1">
      {elections.map((e) => {
        const m = marks.find((x) => x.election === e.id);
        const state = m?.isFinal ? "Final" : m?.reporting ? "Counting" : "Not started";
        return (
          <span
            key={e.id}
            title={`${e.name}: ${state}`}
            className={cn("grid size-5 place-items-center rounded-md text-[10px] font-black", m?.isFinal ? "bg-brand-800 text-white" : m?.reporting ? "bg-success-soft text-success ring-1 ring-success/30" : "bg-muted text-muted-foreground/60")}
          >
            {LETTER[e.id]}
          </span>
        );
      })}
    </span>
  );
}
