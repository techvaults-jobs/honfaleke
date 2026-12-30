import { ArrowRight, Building2, Landmark, MapPin, Quote, Smartphone, Vote } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ApcMark } from "@/components/apc-flag";
import { Countdown } from "@/components/countdown";
import { CREDITS, PhotoCredit } from "@/components/photo-credit";
import { CountUp, Reveal } from "@/components/site/motion";
import { Eyebrow, LedgerEntry, Ribbon, SectionHead, SourceLink, sourceDate } from "@/components/site/parts";
import { FIGURES, LEGISLATION, PRESS, PROJECTS, SOURCES, TIMELINE } from "@/content/record";
import wards from "../../../prisma/data/polling-units.json";
import airport from "../../../public/images/ikeja-airport.webp";
import bridge from "../../../public/images/ikeja-bridge.webp";
import canoe from "../../../public/images/ikeja-canoe-monument.webp";
import cityMall from "../../../public/images/ikeja-city-mall.webp";
import banquet from "../../../public/images/faleke-banquet.webp";
import chamber from "../../../public/images/faleke-chamber.webp";
import committee from "../../../public/images/faleke-committee.webp";
import handshake from "../../../public/images/faleke-handshake.webp";
import meeting from "../../../public/images/faleke-meeting.webp";
import orderPaper from "../../../public/images/faleke-order-paper.webp";
import portrait from "../../../public/images/faleke-portrait.webp";
import publicEvent from "../../../public/images/faleke-public-event.webp";
import smiling from "../../../public/images/faleke-smiling.webp";

const FEATURED = ["light-up-ikeja", "ojodu-police-station", "ict-centres", "fish-farming", "medical-outreach-2021", "transformers"];
const UNITS = wards.reduce((n, w) => n + w.units.length, 0);

const GALLERY = [
  { img: committee, alt: "Hon. Faleke speaking at a committee sitting", label: "In committee", big: true, pos: "object-[center_30%]" },
  { img: smiling, alt: "Hon. Faleke smiling in the House chamber", label: "On the floor of the House", pos: "object-top" },
  { img: meeting, alt: "Hon. Faleke speaking at an official meeting", label: "At official meetings", pos: "object-[center_25%]" },
  { img: banquet, alt: "Hon. Faleke applauding at a dinner event", label: "Among colleagues", pos: "object-center" },
  { img: handshake, alt: "Hon. Faleke in a formal handshake", label: "Official engagements", pos: "object-[center_25%]" },
];

export default function Home() {
  const featured = FEATURED.map((s) => PROJECTS.find((p) => p.slug === s)!);
  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-brand-900 text-white">
        <Image src={bridge} alt="" fill priority sizes="100vw" className="ken-burns -z-20 object-cover opacity-25" placeholder="blur" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_20%,rgb(47_155_214/0.35),transparent_55%),linear-gradient(100deg,#0a1c38_30%,rgb(10_28_56/0.75)_60%,rgb(10_28_56/0.9))]" />
        <Ribbon className="absolute -bottom-6 left-1/3 -z-10 w-[900px] opacity-40" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-12 pb-20 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:pt-20 lg:pb-28">
          <div className="motion-rise">
            <Eyebrow tone="light">Ikeja Federal Constituency · since 2011</Eyebrow>
            <h1 className="mt-6 font-display text-[clamp(3.4rem,9vw,7.5rem)] leading-[0.92] font-semibold tracking-tight">
              Ikeja <em className="font-normal text-gold-400">first.</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-pretty text-white/80 sm:text-xl">
              Hon. Abiodun James Faleke has represented Ikeja, Ojodu and Onigbongbo in the House of Representatives for fifteen years, and chairs the House Committee on Finance. On 16 January 2027 he asks Ikeja for its vote again.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/record" className="inline-flex h-14 items-center gap-2 rounded-2xl bg-gold-500 px-7 font-bold text-brand-950 shadow-[0_14px_30px_-12px_rgb(227_167_47/0.8)] transition-colors hover:bg-gold-400">
                See the record <ArrowRight className="size-5" />
              </Link>
              <Link href="/about" className="inline-flex h-14 items-center gap-2 rounded-2xl border border-white/30 bg-white/5 px-7 font-semibold backdrop-blur-sm transition-colors hover:bg-white/15">
                Meet Hon. Faleke
              </Link>
            </div>
            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-white/15 pt-6">
              {[
                ["4", "terms won"],
                ["2019", "Finance chair since"],
                ["10", "wards served"],
              ].map(([v, l]) => (
                <div key={l}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="font-display text-3xl font-semibold text-white">{v}</dd>
                  <dd className="mt-1 text-xs tracking-wide text-white/60 uppercase">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[12rem] rounded-b-3xl border-[6px] border-gold-500/90 bg-brand-800 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.7)]">
              <Image src={chamber} alt="Hon. Abiodun James Faleke in the House of Representatives chamber" fill priority sizes="(min-width:1024px) 440px, 90vw" className="object-cover object-[45%_center]" placeholder="blur" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-950 via-brand-950/70 to-transparent p-6 pt-20 pb-14">
                <ApcMark size={34} className="mb-3" />
                <p className="font-display text-2xl font-semibold">Abiodun James Faleke</p>
                <p className="text-sm text-white/75">Member, House of Representatives</p>
              </div>
            </div>
            <div className="absolute -right-2 -bottom-6 z-10 flex max-w-[15rem] items-center gap-3 rounded-2xl bg-white p-3.5 pr-4 text-brand-900 shadow-2xl sm:-right-8">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-900 text-gold-400"><Landmark className="size-5" /></span>
              <span className="text-sm leading-tight">
                <b className="block">Chairman</b>House Committee on Finance
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* The ledger, in numbers */}
      <section className="relative z-10 mx-auto -mt-10 max-w-7xl px-4 sm:px-6">
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[0_30px_60px_-35px_rgb(10_28_56/0.5)]">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-6 py-5">
            <div>
              <p className="font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase">The Ikeja Ledger</p>
              <p className="font-display text-2xl font-semibold text-brand-900">The record, in numbers</p>
            </div>
            <Link href="/record" className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline">
              Every entry, with its source <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="grid divide-border sm:grid-cols-2 sm:divide-x lg:grid-cols-3 [&>*]:border-b [&>*]:border-border">
            {FIGURES.map((f) => (
              <div key={f.label} className="p-6">
                <p className="font-display text-5xl font-semibold tracking-tight text-brand-900 tabular-nums">
                  <CountUp value={f.value} suffix={f.suffix} />
                </p>
                <p className="mt-1 font-semibold text-foreground">{f.label}</p>
                <p className="text-sm text-muted-foreground">{f.note}</p>
                <SourceLink source={f.source} className="mt-3" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Two arenas */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <SectionHead eyebrow="One mandate, two arenas" title={<>At home in Ikeja. <span className="text-sky-500">Trusted with the nation&apos;s purse.</span></>} />
        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <Reveal className="group relative isolate flex min-h-[30rem] flex-col justify-end overflow-hidden rounded-3xl bg-brand-900 p-8 text-white">
            <Image src={publicEvent} alt="Hon. Faleke at a public address in Lagos" fill sizes="(min-width:1024px) 50vw, 100vw" className="-z-20 object-cover object-[88%_top] opacity-80 transition-transform duration-700 group-hover:scale-105" placeholder="blur" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-950 via-brand-950/60 to-transparent" />
            <MapPin className="absolute top-8 left-8 size-8 text-gold-400" />
            <h3 className="font-display text-4xl font-semibold">In Ikeja</h3>
            <p className="mt-3 max-w-md text-white/80">Street lights on thousands of poles, transformers, classrooms and ICT centres, a rebuilt Ojodu police station, free medical outreaches and skills with start-up grants.</p>
            <Link href="/record" className="mt-6 inline-flex items-center gap-2 font-bold text-gold-300 hover:text-gold-400">Open the ledger <ArrowRight className="size-4" /></Link>
          </Reveal>
          <Reveal delay={120} className="relative overflow-hidden rounded-3xl border border-border bg-card p-8">
            <div className="relative -mx-8 -mt-8 mb-8 aspect-[16/8] overflow-hidden">
              <Image src={orderPaper} alt="Hon. Faleke reading the Order Paper in the House of Representatives" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover object-[center_30%]" placeholder="blur" />
              <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />
            </div>
            <Building2 className="size-8 text-sky-500" />
            <h3 className="mt-4 font-display text-4xl font-semibold text-brand-900">In the chamber</h3>
            <p className="mt-3 text-muted-foreground">Chairman of the House Committee on Finance since July 2019, the committee that handles revenue, tax and the country&apos;s fiscal framework.</p>
            <ul className="mt-6 divide-y divide-border border-y border-border">
              {LEGISLATION.slice(0, 3).map((w) => (
                <li key={w.title} className="flex items-start gap-4 py-4">
                  <span className="mt-0.5 rounded-md bg-primary-soft px-2 py-0.5 font-mono text-[10px] font-bold text-brand-700 uppercase">{w.kind}</span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-brand-900">{w.title}</span>
                    <SourceLink source={w.source} className="mt-1" />
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/legislation" className="mt-6 inline-flex items-center gap-2 font-bold text-brand-700 hover:underline">All legislative work <ArrowRight className="size-4" /></Link>
          </Reveal>
        </div>
      </section>

      {/* Featured entries */}
      <section className="border-y border-border bg-[linear-gradient(transparent_31px,rgb(10_28_56/0.05)_32px)] bg-[length:100%_32px] py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHead eyebrow="From the ledger" title="Work you can walk past" lead="A few entries from the record. Each one links to the report it came from." />
            <Link href="/record" className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand-900 px-5 font-semibold text-white hover:bg-brand-800">
              All {PROJECTS.length} entries <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p, i) => (
              <Reveal key={p.slug} delay={i * 70}>
                <LedgerEntry p={p} n={PROJECTS.indexOf(p) + 1} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <SectionHead eyebrow="In the room" title={<>Where the work <span className="text-sky-500">gets done.</span></>} lead="In committee, on the floor of the House and at the table with the people Ikeja needs on its side." />
        <div className="mt-12 grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[14rem] lg:grid-cols-4">
          {GALLERY.map((g, i) => (
            <Reveal key={g.label} delay={i * 60} className={`group relative overflow-hidden rounded-2xl bg-brand-900 ${g.big ? "col-span-2 row-span-2" : ""}`}>
              <Image src={g.img} alt={g.alt} fill sizes={g.big ? "(min-width:1024px) 50vw, 100vw" : "(min-width:1024px) 25vw, 50vw"} className={`object-cover ${g.pos} transition-transform duration-700 group-hover:scale-105`} placeholder="blur" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-950/90 to-transparent p-4 pt-12">
                <p className={`font-semibold text-white ${g.big ? "font-display text-2xl" : "text-sm"}`}>{g.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Quote */}
      <section className="relative isolate overflow-hidden bg-brand-900 py-24 text-white">
        <Ribbon className="absolute top-8 -left-40 -z-10 w-[700px] opacity-30" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[0.7fr_1.3fr]">
          <Reveal className="relative mx-auto aspect-square w-64 overflow-hidden rounded-full border-4 border-gold-500 sm:w-72">
            <Image src={portrait} alt="Hon. Abiodun James Faleke" fill sizes="288px" className="object-cover object-[center_20%]" placeholder="blur" />
          </Reveal>
          <Reveal delay={120}>
            <Quote className="size-12 text-gold-500" />
            <blockquote className="mt-4 font-display text-3xl leading-snug font-medium text-balance sm:text-5xl">
              I assure you that we will always give you maximum and optimum representation.
            </blockquote>
            <p className="mt-6 text-white/70">Hon. Faleke, commissioning ICT centres and classrooms in Ojodu, Ogba and Oke-Ira.</p>
            <SourceLink source={SOURCES.schools2021} tone="light" className="mt-2" />
          </Reveal>
        </div>
      </section>

      {/* Journey */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead eyebrow="The journey" title="From Ekinrin-Adde to the chamber" lead="Industry, local government, then the National Assembly: four decades of public and professional service." />
          <Link href="/about" className="inline-flex items-center gap-2 font-bold text-brand-700 hover:underline">Full biography <ArrowRight className="size-4" /></Link>
        </div>
        <ol className="mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 [scrollbar-width:thin]">
          {TIMELINE.map((m) => (
            <li key={m.year} className={`w-72 shrink-0 snap-start rounded-2xl border p-5 ${m.current ? "border-gold-500 bg-gold-100/60" : "border-border bg-card"}`}>
              <p className="font-display text-3xl font-semibold text-sky-500">{m.year}</p>
              <p className="mt-2 font-semibold text-brand-900">{m.title}</p>
              <p className="mt-1.5 text-sm text-muted-foreground">{m.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Constituency */}
      <section className="relative overflow-hidden bg-brand-950 py-24 text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div>
            <SectionHead tone="light" eyebrow="The constituency" title="The capital of Lagos, and its heartbeat" lead="Ikeja Federal Constituency is Ikeja Local Government with the Ojodu and Onigbongbo council areas: the state secretariat at Alausa, the international airport, Computer Village and the homes of hundreds of thousands of Lagosians." />
            <dl className="mt-10 grid grid-cols-3 gap-4">
              {[
                ["3", "council areas"],
                [String(wards.length), "INEC wards"],
                [String(UNITS), "polling units"],
              ].map(([v, l]) => (
                <div key={l} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <dd className="font-display text-4xl font-semibold text-gold-400">{v}</dd>
                  <dt className="mt-1 text-xs tracking-wide text-white/60 uppercase">{l}</dt>
                </div>
              ))}
            </dl>
            <Link href="/constituency" className="mt-8 inline-flex items-center gap-2 font-bold text-gold-300 hover:text-gold-400">Explore the wards <ArrowRight className="size-4" /></Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { img: canoe, alt: "The Canoe monument, Ikeja", label: "Canoe monument", credit: CREDITS.canoe, tall: true },
              { img: airport, alt: "Murtala Muhammed International Airport terminal, Ikeja", label: "MMIA, Ikeja", credit: CREDITS.airport },
              { img: cityMall, alt: "Ikeja City Mall, Alausa", label: "Ikeja City Mall", credit: CREDITS.cityMall },
            ].map((t) => (
              <figure key={t.label} className={`group relative overflow-hidden rounded-2xl ${t.tall ? "row-span-2 min-h-[26rem]" : "min-h-[12.5rem]"}`}>
                <Image src={t.img} alt={t.alt} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-105" placeholder="blur" />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-10">
                  <p className="text-sm font-semibold">{t.label}</p>
                  <PhotoCredit {...t.credit} />
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
        <div className="mt-16 overflow-hidden border-y border-white/10 py-4" aria-hidden>
          <div className="marquee flex w-max gap-10 font-display text-2xl text-white/35 italic">
            {[...wards, ...wards].map((w, i) => (
              <span key={i} className="whitespace-nowrap">
                {w.name} <span className="text-gold-500/60">✦</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Election 2027 */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-800 via-brand-900 to-brand-950 p-8 text-white sm:p-12">
          <Ribbon className="absolute -right-20 -bottom-4 -z-10 w-[640px] opacity-50" />
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <Eyebrow tone="light">Election 2027</Eyebrow>
              <h2 className="mt-4 font-display text-4xl leading-tight font-semibold sm:text-5xl">Saturday, 16 January 2027</h2>
              <p className="mt-4 max-w-lg text-white/80">
                The National Assembly election. APC members in Ikeja endorsed Hon. Faleke by consensus to return to the House. Bring your PVC, vote at your polling unit, and stay for the count.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/election-2027" className="inline-flex h-12 items-center gap-2 rounded-xl bg-gold-500 px-5 font-bold text-brand-950 hover:bg-gold-400">
                  <Vote className="size-5" /> Voter guide
                </Link>
                <Link href="/field/login" className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/30 px-5 font-semibold hover:bg-white/10">
                  <Smartphone className="size-5" /> Agent sign in
                </Link>
              </div>
            </div>
            <Countdown />
          </div>
        </div>
      </section>

      {/* Press */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead eyebrow="In the news" title="On the record, in the press" />
          <Link href="/news" className="inline-flex items-center gap-2 font-bold text-brand-700 hover:underline">All coverage <ArrowRight className="size-4" /></Link>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {PRESS.slice(0, 3).map((s, i) => (
            <Reveal key={s.url} delay={i * 80}>
              <a href={s.url} target="_blank" rel="noreferrer" className="group flex h-full flex-col rounded-2xl border border-border bg-card p-6 transition-shadow hover:shadow-[0_22px_44px_-24px_rgb(10_28_56/0.45)]">
                <p className="text-xs font-bold tracking-wider text-sky-500 uppercase">{s.outlet}</p>
                <p className="mt-3 font-display text-xl leading-snug font-semibold text-brand-900 group-hover:underline">{s.title}</p>
                <p className="mt-auto pt-6 text-sm text-muted-foreground">{sourceDate(s.date)}</p>
              </a>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
