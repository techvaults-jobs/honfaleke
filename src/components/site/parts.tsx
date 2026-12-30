import { ArrowUpRight } from "lucide-react";
import type { Project, Source } from "@/content/record";
import { cn } from "@/lib/utils";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2021-11-03" -> "3 Nov 2021", "2023-07" -> "Jul 2023", "2026" stays. */
export function sourceDate(d: string) {
  const [y, m, day] = d.split("-");
  if (!y) return "";
  if (!m) return y;
  return `${day ? `${Number(day)} ` : ""}${MONTHS[Number(m) - 1]} ${y}`;
}

export function SourceLink({ source, className, tone = "dark" }: { source: Source; className?: string; tone?: "dark" | "light" }) {
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noreferrer"
      className={cn("group inline-flex items-center gap-1 text-xs font-semibold underline-offset-4 hover:underline", tone === "dark" ? "text-brand-700" : "text-gold-300", className)}
    >
      {source.outlet}
      {source.date && <span className="font-normal opacity-70">· {sourceDate(source.date)}</span>}
      <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </a>
  );
}

export function Eyebrow({ children, tone = "dark", className }: { children: React.ReactNode; tone?: "dark" | "light"; className?: string }) {
  return (
    <p className={cn("flex items-center gap-3 text-xs font-bold tracking-[0.24em] uppercase", tone === "dark" ? "text-sky-500" : "text-gold-300", className)}>
      <span className={cn("h-px w-8", tone === "dark" ? "bg-sky-500" : "bg-gold-300")} />
      {children}
    </p>
  );
}

export function SectionHead({ eyebrow, title, lead, tone = "dark", center, className }: { eyebrow: string; title: React.ReactNode; lead?: React.ReactNode; tone?: "dark" | "light"; center?: boolean; className?: string }) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center [&_p:first-child]:justify-center", className)}>
      <Eyebrow tone={tone}>{eyebrow}</Eyebrow>
      <h2 className={cn("mt-4 font-display text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl", tone === "dark" ? "text-brand-900" : "text-white")}>{title}</h2>
      {lead && <p className={cn("mt-4 text-lg text-pretty", tone === "dark" ? "text-muted-foreground" : "text-white/75")}>{lead}</p>}
    </div>
  );
}

/**
 * One line of the Ikeja Ledger: a project written up like an entry in the
 * Finance chairman's books, with its source as the receipt.
 */
export function LedgerEntry({ p, n }: { p: Project; n: number }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_44px_-24px_rgb(10_28_56/0.45)]">
      <div className="flex items-center justify-between gap-2 border-b border-dashed border-border pb-3 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
        <span>Entry {String(n).padStart(3, "0")}</span>
        <span>{p.year || "Undated"}</span>
      </div>
      <p className="mt-4 text-xs font-bold tracking-wider text-sky-500 uppercase">{p.category}</p>
      <h3 className="mt-1.5 font-display text-xl leading-snug font-semibold text-brand-900">{p.title}</h3>
      {p.figure && <p className="mt-3 font-display text-3xl font-black text-brand-800 tabular-nums">{p.figure}</p>}
      <p className="mt-3 text-sm text-pretty text-muted-foreground">{p.summary}</p>
      <dl className="mt-auto grid gap-1.5 pt-5 text-xs">
        <div className="flex gap-2">
          <dt className="w-16 shrink-0 font-semibold text-foreground">Where</dt>
          <dd className="text-muted-foreground">{p.where}</dd>
        </div>
        {p.partner && (
          <div className="flex gap-2">
            <dt className="w-16 shrink-0 font-semibold text-foreground">Partner</dt>
            <dd className="text-muted-foreground">{p.partner}</dd>
          </div>
        )}
        <div className="flex gap-2">
          <dt className="w-16 shrink-0 font-semibold text-foreground">Source</dt>
          <dd><SourceLink source={p.source} /></dd>
        </div>
      </dl>
      <span className="pointer-events-none absolute -top-10 -right-10 size-24 rounded-full bg-gold-500/0 transition-colors duration-500 group-hover:bg-gold-500/10" />
    </article>
  );
}

/** Dark page hero shared by the inner pages. */
export function PageHero({ eyebrow, title, lead, children, image }: { eyebrow: string; title: React.ReactNode; lead?: React.ReactNode; children?: React.ReactNode; image?: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-900 text-white">
      {image}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgb(47_155_214/0.28),transparent_55%),linear-gradient(180deg,rgb(10_28_56/0.6),#0a1c38_85%)]" />
      <Ribbon className="absolute -right-24 bottom-10 -z-10 w-[520px] opacity-60" />
      <div className="motion-rise mx-auto max-w-7xl px-4 pt-14 pb-16 sm:px-6 lg:pt-20 lg:pb-20">
        <Eyebrow tone="light">{eyebrow}</Eyebrow>
        <h1 className="mt-5 max-w-4xl font-display text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-6xl lg:text-7xl">{title}</h1>
        {lead && <p className="mt-5 max-w-2xl text-lg text-pretty text-white/75">{lead}</p>}
        {children}
      </div>
    </section>
  );
}

/** Three bands in the APC flag's colours, sweeping across dark sections. */
export function Ribbon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 160" className={cn("pointer-events-none", className)} aria-hidden>
      <path d="M0 120 C 150 40, 330 150, 600 40" fill="none" stroke="#39a453" strokeWidth="14" strokeLinecap="round" opacity="0.7" />
      <path d="M0 140 C 150 60, 330 170, 600 60" fill="none" stroke="#ffffff" strokeWidth="14" strokeLinecap="round" opacity="0.55" />
      <path d="M0 160 C 150 80, 330 190, 600 80" fill="none" stroke="#5cc3e7" strokeWidth="14" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}
