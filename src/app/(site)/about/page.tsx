import { Award, Briefcase, GraduationCap, Landmark } from "lucide-react";
import Image from "next/image";
import { CREDITS, PhotoCredit } from "@/components/photo-credit";
import { Reveal } from "@/components/site/motion";
import { PageHero, SectionHead, SourceLink } from "@/components/site/parts";
import { PROFILE, SOURCES, TIMELINE } from "@/content/record";
import eyo from "../../../../public/images/ikeja-eyo-monument.webp";
import convocation from "../../../../public/images/faleke-convocation.webp";
import portrait from "../../../../public/images/faleke-cream.webp";
import thoughtful from "../../../../public/images/faleke-thoughtful.webp";

export const metadata = {
  title: "About",
  description: "Biography of Hon. Abiodun James Faleke: from Ekinrin-Adde and Kaduna Polytechnic to Ojodu LCDA and the House of Representatives.",
};

const FACTS = [
  ["Born", PROFILE.born],
  ["From", PROFILE.origin],
  ["Office", `${PROFILE.office}, ${PROFILE.constituency}`],
  ["Since", "June 2011"],
  ["Committee", PROFILE.role],
  ["Party", PROFILE.party],
];

const PILLARS = [
  { Icon: GraduationCap, title: "Education", items: ["HND, Purchasing & Supply Management, Kaduna Polytechnic (1986): best student, Upper Credit", "MBA, Business Administration, Imo State University (2003)", "Abdulazeez Atta Memorial College, Okene"] },
  { Icon: Award, title: "Professional", items: ["Fellow, Chartered Institute of Purchasing & Supply (CIPS), London", "Fellow, Institute of Public Administration"] },
  { Icon: Briefcase, title: "Industry", items: ["Kayo Foods: Materials Manager", "Tate Industries: Purchasing, Clearing, Distribution & Commercial Manager", "Air Liquide and ALUMCO: Purchasing Manager", "Crown Agents: Commercial Manager (2000–2003)"] },
  { Icon: Landmark, title: "Public office", items: ["Pioneer Executive Secretary, Ojodu LCDA (2003)", "Chairman, Ojodu LCDA, two terms (2004–2011)", "Chairman, Conference 57 of Lagos council chairmen (2006–2011)", "Member, House of Representatives (2011–date)"] },
];

export default function About() {
  return (
    <>
      <PageHero
        eyebrow="About Hon. Faleke"
        title={<>A purchasing man who learned to <em className="font-normal text-gold-400">deliver.</em></>}
        lead="Two decades managing supply chains for Nigeria's manufacturers, seven years building a new council from scratch, and fifteen years in the House of Representatives."
        image={
          <>
            <Image src={eyo} alt="" fill priority sizes="100vw" className="-z-20 object-cover object-top opacity-15" placeholder="blur" />
            <PhotoCredit {...CREDITS.eyo} className="absolute right-4 bottom-3 z-10" />
          </>
        }
      />

      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] [&>*]:min-w-0">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-border bg-brand-900">
            <Image src={portrait} alt="Hon. Abiodun James Faleke" fill sizes="(min-width:1024px) 420px, 100vw" className="object-cover object-[55%_top]" placeholder="blur" />
          </div>
          <dl className="mt-6 divide-y divide-border rounded-2xl border border-border bg-card">
            {FACTS.map(([k, v]) => (
              <div key={k} className="flex gap-4 px-5 py-3 text-sm">
                <dt className="w-24 shrink-0 font-semibold text-brand-900">{k}</dt>
                <dd className="text-muted-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <SectionHead eyebrow="His story" title="From Ekinrin-Adde to Ikeja" />
          <div className="mt-8 space-y-5 text-lg leading-relaxed text-pretty text-foreground/85">
            <p>
              Abiodun James Faleke was born on 25 December 1959 in Ekinrin-Adde, in today&apos;s Ijumu Local Government of Kogi State. He finished at Kaduna Polytechnic in 1986 as the best student of his class in Purchasing and Supply Management, then served his NYSC year at the National Orthopaedic Hospital in Lagos.
            </p>
            <p>
              Lagos became home. For close to twenty years he ran purchasing and commercial operations for manufacturers and multinationals, including Tate Industries, Air Liquide, ALUMCO and Crown Agents, and became a Fellow of the Chartered Institute of Purchasing & Supply, London.
            </p>
            <p>
              In 2003 he was appointed the pioneer Executive Secretary of the newly created Ojodu Local Council Development Area, and in 2004 the people elected him its chairman, a post he held for two terms. From 2006 his fellow council chairmen chose him to lead Conference 57, the forum of all Lagos council chairmen.
            </p>
            <p>
              Ikeja sent him to the House of Representatives in 2011 and has returned him at every election since. Since July 2019 he has chaired the House Committee on Finance, steering the nation&apos;s Finance Bills, the Medium-Term Expenditure Frameworks and, in 2025, the tax reform bills through the House. In 2015 he was also the APC running mate to the late Prince Abubakar Audu in the Kogi State governorship election.
            </p>
          </div>
          <SourceLink source={SOURCES.wikipedia} className="mt-4" />

          <div className="mt-10 grid grid-cols-5 gap-3">
            <figure className="relative col-span-3 aspect-[4/3] overflow-hidden rounded-2xl bg-brand-900">
              <Image src={thoughtful} alt="Hon. Faleke listening during a sitting" fill sizes="(min-width:1024px) 400px, 60vw" className="object-cover object-[35%_center]" placeholder="blur" />
            </figure>
            <figure className="relative col-span-2 overflow-hidden rounded-2xl bg-brand-900">
              <Image src={convocation} alt="Hon. Faleke in academic robes holding a plaque at a convocation" fill sizes="(min-width:1024px) 270px, 40vw" className="object-cover object-top" placeholder="blur" />
            </figure>
          </div>

          <div className="mt-14 grid gap-4 sm:grid-cols-2">
            {PILLARS.map(({ Icon, title, items }, i) => (
              <Reveal key={title} delay={i * 60} className="rounded-2xl border border-border bg-card p-5">
                <Icon className="size-6 text-sky-500" />
                <p className="mt-3 font-display text-xl font-semibold text-brand-900">{title}</p>
                <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                  {items.map((t) => (
                    <li key={t} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold-500" />{t}</li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-brand-900 py-20 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <SectionHead tone="light" eyebrow="Timeline" title="Milestones" />
          <ol className="relative mt-12 space-y-10 border-l-2 border-gold-500/40 pl-8">
            {TIMELINE.map((m, i) => (
              <Reveal as="li" key={m.year} delay={i * 40} className="relative">
                <span className={`absolute top-1.5 -left-[41px] size-4 rounded-full ring-4 ring-brand-900 ${m.current ? "bg-gold-400" : "bg-sky-500"}`} />
                <p className="font-display text-3xl font-semibold text-gold-400">{m.year}</p>
                <p className="mt-1 text-xl font-semibold">{m.title}</p>
                <p className="mt-1 text-white/75">{m.body}</p>
                {m.source && <SourceLink source={m.source} tone="light" className="mt-2" />}
              </Reveal>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
