import { ApcMark } from "@/components/apc-flag";
import { ServiceWorker } from "@/components/install-app";
import { MonitorLive } from "@/components/monitor-live";
import { MobileTabBar, Sidebar } from "@/components/monitor-nav";
import { UserMenu } from "@/components/user-menu";
import { requireAdmin } from "@/lib/auth";
import { DEMO_PHONE_PREFIX } from "@/lib/demo";
import { prisma } from "@/lib/db";
import { activeElections } from "@/lib/election-settings";
import { getBase } from "@/lib/hosts";
import { pushPublicKey } from "@/lib/push";
import { FlaskConical } from "lucide-react";
import Link from "next/link";
import { logoutAdmin } from "../actions";

export const dynamic = "force-dynamic";

export default async function MonitorShell({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [base, elections, demo, concerns] = await Promise.all([
    getBase("monitor"),
    activeElections(),
    prisma.agent.count({ where: { phone: { startsWith: DEMO_PHONE_PREFIX } } }),
    prisma.concern.count({ where: { status: "OPEN" } }),
  ]);
  const badges = { concerns };
  return (
    <div className="min-h-dvh lg:flex">
      <ServiceWorker />
      <Sidebar base={base} badges={badges} />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-background/85 px-4 py-2.5 backdrop-blur lg:px-8">
          <div className="flex items-center gap-2.5 lg:hidden">
            <ApcMark size={30} />
            <span className="font-extrabold tracking-wider text-brand-900">FALEKE <span className="text-gold-500">2027</span></span>
          </div>
          <p className="hidden text-sm text-muted-foreground lg:block">{elections.length > 1 ? elections.map((e) => e.short).join(" · ") : elections[0].name} · Ikeja Federal Constituency · 16 January 2027</p>
          <div className="flex items-center gap-3">
            <MonitorLive base={base} pushKey={pushPublicKey()} />
            <UserMenu name={admin.name} email={admin.email} role={admin.role} accountHref={`${base}/account`} logout={logoutAdmin} />
          </div>
        </header>
        {demo > 0 && (
          <Link href={`${base}/demo`} className="flex items-center justify-center gap-2 bg-gold-500 px-4 py-1.5 text-center text-xs font-semibold text-brand-950 hover:bg-gold-400">
            <FlaskConical className="size-3.5 shrink-0" /> Demo data is loaded. These figures are made up, not real results.
          </Link>
        )}
        <main className="motion-page p-4 pb-24 lg:p-8">{children}</main>
      </div>
      <MobileTabBar base={base} badges={badges} />
    </div>
  );
}
