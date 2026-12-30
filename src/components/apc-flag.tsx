import Image from "next/image";
import { cn } from "@/lib/utils";
import apcLogo from "../../public/images/apc-logo.webp";

/**
 * The APC flag on a pole, waving. The cloth is the party's own mark (green,
 * white and sky-blue bands, the broom, and the red APC band), taken from the
 * APC party logo.
 */
export function ApcFlag({ className, width = 180 }: { className?: string; width?: number }) {
  const h = Math.round(width * 0.9);
  return (
    <div className={cn("relative flex items-start", className)} style={{ width: width + 14 }} aria-label="APC flag" role="img">
      <div className="relative z-10 mt-[-10px] flex flex-col items-center" style={{ height: h * 2.1 }}>
        <span className="size-3.5 rounded-full bg-gradient-to-b from-gold-300 to-gold-500 shadow" />
        <span className="w-1.5 flex-1 rounded-b bg-gradient-to-r from-neutral-300 via-white to-neutral-400 shadow-[1px_0_2px_rgb(0_0_0/0.25)]" />
      </div>
      <div className="flag-wave relative -ml-0.5 overflow-hidden rounded-r-md shadow-[0_12px_30px_-8px_rgb(0_0_0/0.45)]" style={{ width, height: h }}>
        <Image src={apcLogo} alt="" fill sizes={`${width}px`} className="object-fill" priority />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/15 via-transparent to-black/10" />
        <span className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent [animation:flag-sheen_6s_ease-in-out_infinite]" />
      </div>
    </div>
  );
}

/** Small APC mark for headers and badges. */
export function ApcMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <span className={cn("relative inline-block shrink-0 overflow-hidden rounded-md ring-1 ring-white/30", className)} style={{ width: size, height: Math.round(size * 0.9) }}>
      <Image src={apcLogo} alt="APC" fill sizes={`${size}px`} className="object-cover" />
    </span>
  );
}
