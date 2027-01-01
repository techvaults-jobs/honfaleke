"use client";

import { Camera, Download, Fingerprint, FileUp, FlaskConical, LayoutDashboard, Megaphone, ShieldAlert, MapPin, Menu, ShieldCheck, UserCircle2, Users, Vote, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Brand } from "@/components/brand";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; icon: LucideIcon; exact?: boolean; badge?: number; alert?: boolean };
export type Badges = { concerns: number };

function items(base: string, badges: Badges): { group: string; items: Item[] }[] {
  return [
    {
      group: "Election day",
      items: [
        { href: base || "/", label: "Overview", icon: LayoutDashboard, exact: true },
        { href: `${base}/units`, label: "Polling units", icon: MapPin },
        { href: `${base}/photos`, label: "I-Reports", icon: Camera },
        { href: `${base}/concerns`, label: "Concerns", icon: ShieldAlert, badge: badges.concerns, alert: true },
        { href: `${base}/messages`, label: "Messages", icon: Megaphone },
      ],
    },
    {
      group: "People",
      items: [
        { href: `${base}/agents`, label: "Agents", icon: Users, exact: true },
        { href: `${base}/agents/import`, label: "Import agents", icon: FileUp },
        { href: `${base}/team`, label: "Team", icon: ShieldCheck },
        { href: `${base}/security`, label: "Security", icon: Fingerprint },
      ],
    },
    {
      group: "Setup",
      items: [
        { href: `${base}/elections`, label: "Elections", icon: Vote },
        { href: `${base}/demo`, label: "Demo data", icon: FlaskConical },
      ],
    },
  ];
}

function isActive(path: string, item: Item) {
  return item.exact ? path === item.href : path === item.href || path.startsWith(item.href + "/");
}

function NavList({ base, badges, onNavigate }: { base: string; badges: Badges; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav className="space-y-6">
      {items(base, badges).map((g) => (
        <div key={g.group}>
          <p className="mb-2 px-3 text-[11px] font-semibold tracking-[0.16em] text-white/45 uppercase">{g.group}</p>
          <div className="space-y-0.5">
            {g.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(path, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                    active ? "bg-white/12 text-white shadow-[inset_2px_0_0_#f1c40f]" : "text-white/70 hover:bg-white/8 hover:text-white",
                  )}
                >
                  <Icon className="size-4" />
                  {item.label}
                  {!!item.badge && <span className={cn("ml-auto rounded-full px-1.5 text-xs font-bold", item.alert ? "bg-danger text-white" : "bg-gold-500 text-brand-950")}>{item.badge}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
      <div>
        <p className="mb-2 px-3 text-[11px] font-semibold tracking-[0.16em] text-white/45 uppercase">Export</p>
        <a href="/api/export" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-white/70 hover:bg-white/8 hover:text-white">
          <Download className="size-4" /> Units (CSV)
        </a>
        <a href="/api/export?type=history" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-white/70 hover:bg-white/8 hover:text-white">
          <Download className="size-4" /> Full history (CSV)
        </a>
      </div>
    </nav>
  );
}

export function Sidebar({ base, badges }: { base: string; badges: Badges }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-brand-900 px-3 py-5 lg:flex">
      <Link href={base || "/"} className="mb-8 px-2"><Brand sub="Monitoring" className="[&_div:first-child]:text-lg" /></Link>
      <div className="flex-1 overflow-y-auto"><NavList base={base} badges={badges} /></div>
      <p className="px-3 pt-4 text-[11px] text-white/40">Ikeja Federal Constituency</p>
    </aside>
  );
}

/** The four screens used most, under the thumb on a phone, plus Menu. */
export function MobileTabBar({ base, badges }: { base: string; badges: Badges }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const tabs: Item[] = [
    { href: base || "/", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: `${base}/units`, label: "Units", icon: MapPin },
    { href: `${base}/concerns`, label: "Concerns", icon: ShieldAlert, badge: badges.concerns, alert: true },
    { href: `${base}/agents`, label: "Agents", icon: Users },
  ];
  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = isActive(path, t);
          return (
            <Link key={t.href} href={t.href} className={cn("flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold", active ? "text-primary" : "text-muted-foreground")}>
              <span className="relative">
                <Icon className="size-5" />
                {!!t.badge && <span className="absolute -top-1.5 -right-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">{t.badge}</span>}
              </span>
              {t.label}
            </Link>
          );
        })}
        <button onClick={() => setOpen(true)} className="relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold text-muted-foreground">
          <Menu className="size-5" /> Menu
        </button>
      </nav>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} aria-label="Close menu" />
          <div className="absolute inset-y-0 left-0 w-72 overflow-y-auto bg-brand-900 p-4 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <Brand sub="Monitoring" />
              <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-white/70 hover:bg-white/10" aria-label="Close menu"><X className="size-5" /></button>
            </div>
            <NavList base={base} badges={badges} onNavigate={() => setOpen(false)} />
            <Link href={`${base}/account`} onClick={() => setOpen(false)} className="mt-6 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-white/70 hover:bg-white/8 hover:text-white">
              <UserCircle2 className="size-4" /> My account
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
