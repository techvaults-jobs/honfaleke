import { CheckCircle2, Clock, CreditCard, MapPin, ShieldCheck, Smartphone, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Countdown } from "@/components/countdown";
import { CREDITS, PhotoCredit } from "@/components/photo-credit";
import { Reveal } from "@/components/site/motion";
import { PageHero, SectionHead, SourceLink } from "@/components/site/parts";
import { SOURCES } from "@/content/record";
import pollingUnit from "../../../../public/images/polling-unit-2023.webp";

export const metadata = { title: "Election 2027", description: "The 16 January 2027 National Assembly election in Ikeja Federal Constituency: voter guide, countdown and polling unit agents." };

const STEPS = [
  { Icon: CreditCard, title: "Bring your PVC", body: "Your Permanent Voter's Card is your ticket. No PVC, no vote." },
  { Icon: MapPin, title: "Go to your own unit", body: "You can only vote at the polling unit where you registered. Check it on INEC's CVR portal before the day." },
  { Icon: Clock, title: "Come early", body: "Accreditation and voting start at 8:30am. Join the queue early and stay in it." },
  { Icon: ShieldCheck, title: "Vote in secret", body: "Thumbprint inside the box of your choice, fold the ballot, drop it in the box. Never show anyone your ballot." },
  { Icon: Users, title: "Stay for the count", body: "Counting happens at the unit, in public. Watch it, and watch the result sheet get signed and pasted." },
];

export default function Election() {
  return (
    <>
      <PageHero
        eyebrow="Election 2027"
        title={<>Saturday, <em className="font-normal text-gold-400">16 January 2027.</em></>}
        lead="The Presidential and National Assembly elections. APC members in Ikeja Federal Constituency have endorsed Hon. Faleke by consensus to return to the House of Representatives."
        image={
          <>
            <Image src={pollingUnit} alt="" fill priority sizes="100vw" className="-z-20 object-cover opacity-20" placeholder="blur" />
            <PhotoCredit {...CREDITS.pollingUnit} className="absolute right-4 bottom-3 z-10" />
          </>
        }
      >
        <SourceLink source={SOURCES.ticket2026} tone="light" className="mt-4" />
        <Countdown className="mt-10 max-w-lg" />
      </PageHero>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <SectionHead eyebrow="Voter guide" title="Five things to know before you vote" />
        <ol className="mt-12 grid gap-4 md:grid-cols-5">
          {STEPS.map(({ Icon, title, body }, i) => (
            <Reveal as="li" key={title} delay={i * 60} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-xl bg-brand-900 text-gold-400"><Icon className="size-5" /></span>
                <span className="font-display text-3xl font-semibold text-muted-foreground/40">{i + 1}</span>
              </div>
              <p className="mt-4 font-semibold text-brand-900">{title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </Reveal>
          ))}
        </ol>
        <a href="https://cvr.inecnigeria.org/" target="_blank" rel="noreferrer" className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-brand-900 px-5 font-semibold text-white hover:bg-brand-800">
          <MapPin className="size-4" /> Find your polling unit on INEC CVR
        </a>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <div className="grid gap-8 overflow-hidden rounded-[2rem] bg-brand-900 p-8 text-white sm:p-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <p className="text-xs font-bold tracking-[0.24em] text-gold-300 uppercase">For appointed polling unit agents</p>
            <h2 className="mt-3 font-display text-4xl font-semibold">The election-day app</h2>
            <p className="mt-4 max-w-xl text-white/80">
              Every Faleke 2027 polling unit agent reports all three elections of the day (House of Representatives, Senate and Presidential) from their phone: the live count, the final result, pictures of the signed result sheets, and alerts to the situation room if anything goes wrong. Accounts are created by the campaign office only.
            </p>
            <ul className="mt-6 grid gap-2 text-sm text-white/85 sm:grid-cols-2">
              {["Live count for all three elections", "Works on weak network", "Raise a concern in three taps", "Instant messages from the situation room"].map((t) => (
                <li key={t} className="flex items-center gap-2"><CheckCircle2 className="size-4 text-gold-400" />{t}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
            <Smartphone className="size-8 text-gold-400" />
            <p className="mt-3 font-semibold">Already an agent?</p>
            <p className="mt-1 text-sm text-white/70">Sign in with the phone number and PIN your ward coordinator sent you.</p>
            <Link href="/field/login" className="mt-5 flex h-12 items-center justify-center rounded-xl bg-gold-500 font-bold text-brand-950 hover:bg-gold-400">Agent sign in</Link>
          </div>
        </div>
      </section>
    </>
  );
}
