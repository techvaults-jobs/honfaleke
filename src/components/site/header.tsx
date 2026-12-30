"use client";

import { Menu, Smartphone, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Brand } from "@/components/brand";
import { cn } from "@/lib/utils";
import { NAV } from "./nav";


const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    const first = setTimeout(on, 0);
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      clearTimeout(first);
      window.removeEventListener("scroll", on);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <div className="hidden bg-brand-950 text-[12px] text-white/70 md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-2">
          <span className="tracking-wide">House of Representatives · Ikeja Federal Constituency · Lagos State</span>
          <span className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-gold-500" /> National Assembly election · Saturday 16 January 2027
          </span>
        </div>
      </div>
      <header className={cn("sticky top-0 z-40 transition-[background-color,box-shadow] duration-300", scrolled ? "bg-brand-900/95 shadow-[0_10px_30px_-15px_rgb(0_0_0/0.6)] backdrop-blur" : "bg-brand-900")}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" aria-label="Home" onClick={() => setOpen(false)}>
            <Brand />
          </Link>
          <nav className="hidden items-center gap-1 xl:flex" aria-label="Main">
            {NAV.slice(1).map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={isActive(path, n.href) ? "page" : undefined}
                className={cn("relative rounded-lg px-3 py-2 text-sm font-medium transition-colors", isActive(path, n.href) ? "text-white" : "text-white/70 hover:text-white")}
              >
                {n.label}
                {isActive(path, n.href) && <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-gold-500" />}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/field/login" className="hidden h-10 items-center gap-2 rounded-xl bg-gold-500 px-4 text-sm font-bold text-brand-950 transition-colors hover:bg-gold-400 sm:inline-flex">
              <Smartphone className="size-4" /> Agent sign in
            </Link>
            <button onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-xl border border-white/20 text-white xl:hidden" aria-label="Open menu" aria-expanded={open}>
              <Menu className="size-5" />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 xl:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-brand-950/60 backdrop-blur-sm" onClick={() => setOpen(false)} aria-label="Close menu" />
          <div className="motion-page absolute inset-y-0 right-0 flex w-[min(22rem,88vw)] flex-col bg-brand-900 p-5 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <Brand />
              <button onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-xl bg-white/10" aria-label="Close menu">
                <X className="size-5" />
              </button>
            </div>
            <nav className="mt-8 flex flex-col gap-1" aria-label="Mobile">
              {NAV.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className={cn("rounded-xl px-4 py-3 font-display text-xl", isActive(path, n.href) ? "bg-white/10 text-gold-300" : "text-white/85")}
                >
                  {n.label}
                </Link>
              ))}
            </nav>
            <Link href="/field/login" onClick={() => setOpen(false)} className="mt-auto flex h-12 items-center justify-center gap-2 rounded-xl bg-gold-500 font-bold text-brand-950">
              <Smartphone className="size-4" /> Agent sign in
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
