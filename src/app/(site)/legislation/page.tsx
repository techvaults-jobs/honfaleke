import { FileText, Gavel, Landmark, Megaphone } from "lucide-react";
import Image from "next/image";
import { PORTRAIT_CREDITS } from "@/components/photo-credit";
import { Reveal } from "@/components/site/motion";
import { PageHero, SectionHead, SourceLink } from "@/components/site/parts";
import { LEGISLATION, SOURCES, type Work } from "@/content/record";
import chamber from "../../../../public/images/faleke-chamber.webp";

export const metadata = {
  title: "In the Chamber",
  description: "Hon. Abiodun Faleke's legislative record: Chairman of the House Committee on Finance, the 2025 tax reform bills, MTEF reports, bills and motions.",
};

const ICON: Record<Work["kind"], typeof FileText> = { Report: FileText, Committee: Landmark, Bill: Gavel, Motion: Megaphone };

export default function Legislation() {
  const tax = LEGISLATION[0];
  return (
    <>
      <PageHero
        eyebrow="In the chamber"
        title={<>The Finance chairman <em className="font-normal text-gold-400">from Ikeja.</em></>}
        lead="Since July 2019 Hon. Faleke has chaired the House Committee on Finance: the committee that weighs Nigeria's revenue, taxes and fiscal framework before the House votes."
      />

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid gap-10 overflow-hidden rounded-[2rem] border border-border bg-card lg:grid-cols-2">
          <div className="relative min-h-80">
            <Image src={chamber} alt="Hon. Faleke in the House of Representatives chamber" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" placeholder="blur" />
            <a href={PORTRAIT_CREDITS.chamber.url} target="_blank" rel="noreferrer" className="absolute right-3 bottom-2 text-[10px] text-white/80 underline">
              Photo: {PORTRAIT_CREDITS.chamber.outlet}
            </a>
          </div>
          <div className="p-8 lg:py-12 lg:pr-12">
            <p className="font-mono text-xs tracking-[0.2em] text-muted-foreground uppercase">Landmark · March 2025</p>
            <h2 className="mt-3 font-display text-4xl leading-tight font-semibold text-brand-900">{tax.title}</h2>
            <p className="mt-4 text-lg text-muted-foreground">{tax.body}</p>
            <ul className="mt-6 grid gap-2 text-sm font-semibold text-brand-900 sm:grid-cols-2">
              {["Nigeria Tax Bill", "Nigeria Tax Administration Bill", "Nigeria Revenue Service Bill", "Joint Revenue Board Bill"].map((b) => (
                <li key={b} className="flex items-center gap-2 rounded-xl bg-primary-soft px-3 py-2"><FileText className="size-4 text-sky-500" />{b}</li>
              ))}
            </ul>
            <SourceLink source={tax.source} className="mt-5" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <SectionHead eyebrow="The record" title="Reports, bills and motions" lead="Committee work and legislation reported in the press and House records." />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {LEGISLATION.slice(1).map((w, i) => {
            const Icon = ICON[w.kind];
            return (
              <Reveal key={w.title} delay={(i % 2) * 80} className="flex gap-5 rounded-2xl border border-border bg-card p-6">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-900 text-gold-400"><Icon className="size-5" /></span>
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-bold tracking-wider text-sky-500 uppercase">{w.kind}</p>
                  <h3 className="mt-1 font-display text-xl font-semibold text-brand-900">{w.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{w.body}</p>
                  <SourceLink source={w.source} className="mt-3" />
                </div>
              </Reveal>
            );
          })}
        </div>
        <p className="mt-10 text-sm text-muted-foreground">
          Committee appointments are published by the House. See the{" "}
          <a href={SOURCES.nass.url} target="_blank" rel="noreferrer" className="font-semibold text-brand-700 underline">National Assembly member profile</a>.
        </p>
      </section>
    </>
  );
}
