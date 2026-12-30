import { ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/site/motion";
import { PageHero, sourceDate } from "@/components/site/parts";
import { PRESS } from "@/content/record";

export const metadata = { title: "News", description: "Press coverage of Hon. Abiodun James Faleke and his work for Ikeja Federal Constituency." };

export default function News() {
  return (
    <>
      <PageHero eyebrow="In the news" title={<>On the record, <em className="font-normal text-gold-400">in the press.</em></>} lead="Reports from national newspapers, broadcasters and House records. Each story opens on the publisher's own site." />
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <ol className="divide-y divide-border border-y border-border">
          {PRESS.map((s, i) => (
            <Reveal as="li" key={s.url} delay={Math.min(i, 6) * 40}>
              <a href={s.url} target="_blank" rel="noreferrer" className="group grid gap-2 py-6 sm:grid-cols-[9rem_1fr_auto] sm:items-baseline sm:gap-6">
                <span className="text-sm text-muted-foreground tabular-nums">{sourceDate(s.date) || "Undated"}</span>
                <span>
                  <span className="block text-xs font-bold tracking-wider text-sky-500 uppercase">{s.outlet}</span>
                  <span className="mt-1 block font-display text-2xl leading-snug font-semibold text-brand-900 group-hover:underline">{s.title}</span>
                </span>
                <ArrowUpRight className="hidden size-5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 sm:block" />
              </a>
            </Reveal>
          ))}
        </ol>
      </section>
    </>
  );
}
