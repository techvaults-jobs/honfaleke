import Image from "next/image";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { PROFILE, SOURCES } from "@/content/record";
import mace from "../../../public/images/house-of-reps-mace.webp";
import seal from "../../../public/images/house-of-reps-seal.webp";
import { NAV } from "./nav";

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-brand-950 text-white/70">
      <div className="pointer-events-none absolute inset-x-0 top-0 flex h-1.5">
        <span className="flex-1 bg-apc-green" />
        <span className="flex-1 bg-white" />
        <span className="flex-1 bg-apc-blue" />
        <span className="w-24 bg-apc-red" />
      </div>
      <div className="mx-auto grid max-w-7xl gap-12 px-4 pt-16 pb-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Brand />
          <p className="mt-5 max-w-sm font-display text-2xl leading-snug text-white">Ikeja first. In the chamber, in the community, and on the record.</p>
          <div className="mt-8 flex items-center gap-4">
            <Image src={seal} alt="House of Representatives seal" width={60} height={60} />
            <Image src={mace} alt="" width={30} height={40} />
            <div className="text-xs leading-tight">
              <p className="font-bold tracking-wider text-white">HOUSE OF REPRESENTATIVES</p>
              <p>Federal Republic of Nigeria</p>
            </div>
          </div>
        </div>
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-gold-300 uppercase">Explore</p>
          <ul className="mt-4 grid gap-2 text-sm">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="hover:text-white">{n.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-gold-300 uppercase">The office</p>
          <ul className="mt-4 grid gap-2 text-sm">
            <li>{PROFILE.office}</li>
            <li>{PROFILE.constituency}, {PROFILE.state}</li>
            <li>{PROFILE.role}</li>
            <li>
              <a href={SOURCES.nass.url} target="_blank" rel="noreferrer" className="underline-offset-4 hover:text-white hover:underline">National Assembly profile ↗</a>
            </li>
          </ul>
          <p className="mt-8 text-xs font-bold tracking-[0.2em] text-gold-300 uppercase">Campaign team</p>
          <ul className="mt-4 grid gap-2 text-sm">
            <li><Link href="/field/login" className="hover:text-white">Polling unit agents: sign in</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs sm:px-6">
          <p>© 2026 Office of Hon. Abiodun James Faleke. Every figure on this site links to its public source.</p>
          <p>Digital partner: <span className="text-white">Techvaults</span></p>
        </div>
      </div>
    </footer>
  );
}
