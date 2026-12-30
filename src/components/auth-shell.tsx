import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { ApcFlag } from "@/components/apc-flag";
import { Brand } from "@/components/brand";

/**
 * Split sign-in layout used across Techvaults apps, dressed for the campaign:
 * photo + APC flag on the left (a photo band on phones), form on the right.
 */
export function AuthShell({
  photo,
  photoAlt,
  eyebrow,
  title,
  lead,
  homeHref,
  brandSub,
  children,
  footer,
  credit,
  photoPosition = "object-top",
}: {
  photo: StaticImageData;
  photoAlt: string;
  eyebrow: string;
  title: React.ReactNode;
  lead: React.ReactNode;
  homeHref?: string;
  brandSub?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Shown over the photo, for openly licensed images. */
  credit?: React.ReactNode;
  photoPosition?: string;
}) {
  const brand = <Brand sub={brandSub} />;
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative isolate overflow-hidden bg-brand-900 text-white">
        <Image src={photo} alt={photoAlt} fill priority sizes="(min-width:1024px) 52vw, 100vw" className={`-z-20 object-cover ${photoPosition}`} placeholder="blur" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-950/80 via-brand-900/70 to-brand-900 lg:bg-gradient-to-t lg:from-brand-950 lg:via-brand-950/55 lg:to-brand-950/30" />
        {/* Keeps the wordmark and flag readable over busy photos. */}
        <div className="absolute inset-x-0 top-0 -z-10 hidden h-64 bg-gradient-to-b from-brand-950/85 to-transparent lg:block" />
        <div className="flex h-full flex-col px-5 pt-6 pb-10 sm:px-8 lg:min-h-dvh lg:px-12 lg:py-10">
          {homeHref ? <Link href={homeHref} className="w-fit">{brand}</Link> : brand}
          <ApcFlag width={120} className="mt-10 hidden lg:flex" />
          <div className="mt-8 max-w-lg lg:mt-auto">
            <p className="text-xs font-bold tracking-[0.22em] text-gold-300 uppercase">{eyebrow}</p>
            <h1 className="mt-2 text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl lg:text-5xl">{title}</h1>
            <div className="mt-3 text-white/80 lg:text-lg">{lead}</div>
            <p className="mt-6 hidden font-display text-3xl text-gold-300 italic lg:block">Ikeja first. Always.</p>
            {credit && <div className="mt-4 lg:mt-8">{credit}</div>}
          </div>
        </div>
      </aside>
      <main className="motion-page relative -mt-6 rounded-t-3xl bg-background px-4 pt-8 pb-12 sm:px-8 lg:mt-0 lg:flex lg:items-center lg:justify-center lg:rounded-none lg:px-12">
        <div className="mx-auto w-full max-w-md">
          {children}
          {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
