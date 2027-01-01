import Image, { type StaticImageData } from "next/image";
import { ApcMark } from "@/components/apc-flag";
import type { Election } from "@/lib/elections";
import { cn } from "@/lib/utils";
import house from "../../public/images/faleke-portrait.webp";
import senate from "../../public/images/salu-hundeyin-portrait.webp";
import presidential from "../../public/images/tinubu-shettima.webp";

// The box keeps one shape whichever election is shown, so switching never
// moves the layout; `focus` keeps the faces in frame in that shape (both
// faces of the presidential ticket).
const PHOTOS: Record<Election, { src: StaticImageData; focus: string }> = {
  HOUSE: { src: house, focus: "object-[55%_10%]" },
  SENATE: { src: senate, focus: "object-[50%_20%]" },
  PRESIDENTIAL: { src: presidential, focus: "object-[50%_30%]" },
};

/** The APC candidate (or ticket) for an election, filling the box it is given. */
export function CandidatePhoto({ election, name, className }: { election: Election; name: string | null; className?: string }) {
  const p = PHOTOS[election];
  return (
    <figure className={cn("relative isolate overflow-hidden bg-brand-950", className)}>
      <Image key={election} src={p.src} alt={name ? `APC: ${name}` : "APC candidate"} fill placeholder="blur" sizes="(min-width: 640px) 240px, 100vw" className={cn("object-cover", p.focus)} />
      <div className="absolute inset-0 bg-gradient-to-t from-brand-950/75 via-brand-950/5 to-transparent" aria-hidden />
      <figcaption className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-black/45 py-0.5 pr-2.5 pl-1 text-[10px] font-bold tracking-wider text-white uppercase backdrop-blur-sm">
        <ApcMark size={16} className="rounded-sm" /> APC candidate
      </figcaption>
    </figure>
  );
}
