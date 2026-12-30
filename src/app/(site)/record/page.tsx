import Image from "next/image";
import { CREDITS, PhotoCredit } from "@/components/photo-credit";
import { LedgerFilter } from "@/components/site/ledger-filter";
import { CountUp } from "@/components/site/motion";
import { PageHero, SourceLink } from "@/components/site/parts";
import { FIGURES, PROJECTS } from "@/content/record";
import substation from "../../../../public/images/ikeja-power-substation.webp";

export const metadata = {
  title: "The Record",
  description: "The Ikeja Ledger: constituency projects and programmes by Hon. Abiodun Faleke across Ikeja, Ojodu and Onigbongbo, each linked to its public source.",
};

export default function Record() {
  return (
    <>
      <PageHero
        eyebrow="The Ikeja Ledger"
        title={<>Every entry, <em className="font-normal text-gold-400">with its receipt.</em></>}
        lead={`${PROJECTS.length} projects and programmes across power, schools, health, security and jobs. A Finance chairman keeps books; each entry here links to the public report it came from.`}
        image={
          <>
            <Image src={substation} alt="" fill priority sizes="100vw" className="-z-20 object-cover opacity-20" placeholder="blur" />
            <PhotoCredit {...CREDITS.substation} className="absolute right-4 bottom-3 z-10" />
          </>
        }
      />
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {FIGURES.map((f) => (
            <div key={f.label} className="rounded-2xl border border-border bg-card p-4">
              <p className="font-display text-3xl font-semibold text-brand-900 tabular-nums"><CountUp value={f.value} suffix={f.suffix} /></p>
              <p className="mt-1 text-sm font-medium">{f.label}</p>
              <SourceLink source={f.source} className="mt-2" />
            </div>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <LedgerFilter />
        <p className="mt-12 rounded-2xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
          This ledger lists projects reported in the press and public records. The constituency office is compiling its full project register, with photographs, and entries will be added as they are confirmed.
        </p>
      </section>
    </>
  );
}
