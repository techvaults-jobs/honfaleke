import Image from "next/image";
import { CREDITS, PhotoCredit } from "@/components/photo-credit";
import { Reveal } from "@/components/site/motion";
import { PageHero, SectionHead } from "@/components/site/parts";
import { AREAS } from "@/content/record";
import wards from "../../../../prisma/data/polling-units.json";
import airport from "../../../../public/images/ikeja-airport.webp";
import busStop from "../../../../public/images/ikeja-along-bus-stop.webp";
import canoe from "../../../../public/images/ikeja-canoe-monument.webp";
import cityMall from "../../../../public/images/ikeja-city-mall.webp";
import computerStreet from "../../../../public/images/ikeja-computer-village-street.webp";
import junction from "../../../../public/images/ikeja-junction.webp";
import patrol from "../../../../public/images/ikeja-police-patrol.webp";

export const metadata = {
  title: "Constituency",
  description: "Ikeja Federal Constituency: Ikeja Local Government with the Ojodu and Onigbongbo council areas, 10 INEC wards and their polling units.",
};

const UNITS = wards.reduce((n, w) => n + w.units.length, 0);
const MAX = Math.max(...wards.map((w) => w.units.length));

const GALLERY = [
  { img: canoe, label: "Canoe monument", credit: CREDITS.canoe },
  { img: computerStreet, label: "Computer Village", credit: CREDITS.computerVillageStreet },
  { img: airport, label: "Murtala Muhammed International Airport", credit: CREDITS.airport },
  { img: cityMall, label: "Ikeja City Mall, Alausa", credit: CREDITS.cityMall },
  { img: patrol, label: "Police patrol, Ikeja", credit: CREDITS.patrol },
  { img: busStop, label: "Ikeja Along bus stop", credit: CREDITS.busStop },
];

export default function Constituency() {
  return (
    <>
      <PageHero
        eyebrow="Ikeja Federal Constituency"
        title={<>The capital, <em className="font-normal text-gold-400">and its people.</em></>}
        lead={`Ikeja Local Government with the Ojodu and Onigbongbo council development areas: ${wards.length} INEC wards and ${UNITS} polling units at the heart of Lagos State.`}
        image={
          <>
            <Image src={junction} alt="" fill priority sizes="100vw" className="-z-20 object-cover opacity-20" placeholder="blur" />
            <PhotoCredit {...CREDITS.junction} className="absolute right-4 bottom-3 z-10" />
          </>
        }
      />

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid gap-5 md:grid-cols-3">
          {AREAS.map((a, i) => (
            <Reveal key={a.name} delay={i * 80} className="rounded-3xl border border-border bg-card p-7">
              <p className="font-mono text-xs text-muted-foreground">0{i + 1}</p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-brand-900">{a.name}</h2>
              <p className="mt-3 text-muted-foreground">{a.body}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-card py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHead eyebrow="INEC wards" title="Ten wards, every polling unit" lead="Registration areas of Ikeja LGA (INEC code 11) with their polling units, from INEC's Directory of Polling Units." />
          <ol className="mt-12 grid gap-3 md:grid-cols-2">
            {wards.map((w) => (
              <li key={w.code} className="rounded-2xl border border-border bg-paper p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-semibold text-brand-900"><span className="mr-2 font-mono text-xs text-sky-500">{w.code}</span>{w.name}</p>
                  <p className="shrink-0 text-sm text-muted-foreground"><b className="font-display text-xl text-brand-900">{w.units.length}</b> units</p>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-brand-700" style={{ width: `${(w.units.length / MAX) * 100}%` }} />
                </div>
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer font-semibold text-brand-700">See polling units</summary>
                  <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto pr-2 text-muted-foreground">
                    {w.units.map((u) => (
                      <li key={u.code}><span className="font-mono text-xs text-foreground">{u.code}</span> · {u.name}</li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-xs text-muted-foreground">
            Source:{" "}
            <a href="https://inecnigeria.org/wp-content/uploads/2019/02/PU_Directory_Revised_January_2015_Lagos.pdf" target="_blank" rel="noreferrer" className="underline">INEC Directory of Polling Units, Lagos (revised January 2015)</a>. INEC added polling units in 2021; check your unit on the{" "}
            <a href="https://cvr.inecnigeria.org/" target="_blank" rel="noreferrer" className="underline">INEC CVR portal</a>.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <SectionHead eyebrow="Around Ikeja" title="Landmarks of the constituency" />
        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3">
          {GALLERY.map((g, i) => (
            <Reveal key={g.label} delay={(i % 3) * 60}>
              <figure className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-brand-900">
                <Image src={g.img} alt={g.label} fill sizes="(min-width:768px) 33vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-105" placeholder="blur" />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-10 text-white">
                  <p className="text-sm font-semibold">{g.label}</p>
                  <PhotoCredit {...g.credit} />
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
