import { ChevronRight, MessageSquare, Phone, ShieldAlert, Trash2 } from "lucide-react";
import Link from "next/link";
import { AutoRefresh } from "@/components/auto-refresh";
import { ConcernStatusBadge, SeverityBadge } from "@/components/concern-badges";
import { Card, CardHeader } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getBase } from "@/lib/hosts";
import { AUTHORITY_LABEL, CATEGORY_LABEL, SEVERITY_RANK } from "@/lib/messaging";
import { cn } from "@/lib/utils";
import type { ConcernStatus } from "@prisma/client";
import { removeAuthority } from "../../messaging-actions";
import { AuthorityForm } from "./authority-form";

export const metadata = { title: "Concerns" };

const FILTERS = [
  { id: "active", label: "Needs action", statuses: ["OPEN", "ACKNOWLEDGED", "ESCALATED"] },
  { id: "OPEN", label: "New", statuses: ["OPEN"] },
  { id: "ESCALATED", label: "Escalated", statuses: ["ESCALATED"] },
  { id: "RESOLVED", label: "Resolved", statuses: ["RESOLVED"] },
  { id: "all", label: "All", statuses: ["OPEN", "ACKNOWLEDGED", "ESCALATED", "RESOLVED"] },
] as const;

const when = (d: Date) => d.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" });

export default async function Concerns({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const me = await requireAdmin();
  const { status } = await searchParams;
  const filter = FILTERS.find((f) => f.id === status) ?? FILTERS[0];
  const [base, rows, counts, authorities, wards] = await Promise.all([
    getBase("monitor"),
    prisma.concern.findMany({
      where: { status: { in: [...filter.statuses] as ConcernStatus[] } },
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        pollingUnit: { include: { ward: true } },
        agent: { select: { name: true } },
        messages: { orderBy: { createdAt: "desc" }, take: 1, select: { body: true } },
        _count: { select: { messages: true } },
      },
    }),
    prisma.concern.groupBy({ by: ["status"], _count: true }),
    prisma.authority.findMany({ orderBy: [{ kind: "asc" }, { name: "asc" }], include: { ward: { select: { code: true } } } }),
    prisma.ward.findMany({ orderBy: { code: "asc" }, select: { id: true, code: true, name: true } }),
  ]);
  const n = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
  // Most dangerous first, then newest; resolved ones simply by time.
  const sorted = [...rows].sort((a, b) =>
    a.status === "RESOLVED" || b.status === "RESOLVED" ? b.createdAt.getTime() - a.createdAt.getTime() : SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || b.createdAt.getTime() - a.createdAt.getTime(),
  );
  const critical = rows.filter((r) => r.severity === "CRITICAL" && r.status !== "RESOLVED").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">Concerns from the field</h1>
          <p className="text-sm text-muted-foreground">Raised by agents, live. Acknowledge so the agent knows you have seen it, escalate to an authority, then resolve.</p>
        </div>
        <AutoRefresh seconds={20} />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["New", n("OPEN"), "text-danger"],
          ["Acknowledged", n("ACKNOWLEDGED"), "text-primary"],
          ["Escalated", n("ESCALATED"), "text-brand-900"],
          ["Resolved", n("RESOLVED"), "text-success"],
        ].map(([k, v, c]) => (
          <div key={k as string} className="card p-4">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{k}</p>
            <p className={cn("mt-1 text-3xl font-extrabold tabular-nums", c as string)}>{v}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px] [&>*]:min-w-0">
        <Card>
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
            <nav className="flex flex-wrap gap-1.5" aria-label="Filter concerns">
              {FILTERS.map((f) => (
                <Link key={f.id} href={`${base}/concerns${f.id === "active" ? "" : `?status=${f.id}`}`} aria-current={f.id === filter.id ? "page" : undefined} className={cn("rounded-full px-3 py-1 text-sm font-medium", f.id === filter.id ? "bg-primary text-white" : "bg-muted text-foreground hover:bg-muted/70")}>
                  {f.label}
                </Link>
              ))}
            </nav>
            {critical > 0 && <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-danger px-2.5 py-1 text-xs font-bold text-white"><ShieldAlert className="size-3.5" /> {critical} danger now</span>}
          </div>
          {!sorted.length ? (
            <div className="p-12 text-center text-muted-foreground">
              <ShieldAlert className="mx-auto size-8 opacity-40" />
              <p className="mt-2 text-sm">{filter.id === "active" ? "Nothing needs action. New concerns appear here instantly." : "No concerns here."}</p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {sorted.map((c) => (
                <li key={c.id}>
                  <Link href={`${base}/concerns/${c.id}`} className={cn("flex items-start gap-3 px-5 py-4 hover:bg-muted/50", c.severity === "CRITICAL" && c.status !== "RESOLVED" && "bg-danger-soft/50")}>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <SeverityBadge severity={c.severity} />
                        <ConcernStatusBadge status={c.status} />
                        <span className="text-xs text-muted-foreground">{when(c.createdAt)}</span>
                      </div>
                      <p className="mt-1.5 font-semibold">
                        {CATEGORY_LABEL[c.category]} <span className="font-normal text-muted-foreground">· {c.pollingUnit.ward.code}/{c.pollingUnit.code} {c.pollingUnit.name}</span>
                      </p>
                      <p className="line-clamp-1 text-sm text-muted-foreground">{c.messages[0]?.body ?? c.body}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                        <span>{c.agent?.name ?? "Agent"}</span>
                        {c._count.messages > 0 && <span className="inline-flex items-center gap-1"><MessageSquare className="size-3" /> {c._count.messages}</span>}
                        {c.escalatedTo && <span className="font-semibold text-brand-900">→ {c.escalatedTo}</span>}
                      </p>
                    </div>
                    <ChevronRight className="mt-1 size-5 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="h-fit">
          <CardHeader title="Authorities & emergency contacts" description="Who concerns are escalated to. Agents also see these as tap-to-call numbers." />
          <ul className="divide-y divide-border">
            {authorities.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", a.kind === "POLICE" ? "bg-danger-soft text-danger" : "bg-primary-soft text-primary")}><Phone className="size-4" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{a.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{AUTHORITY_LABEL[a.kind]} · {a.phone} · {a.ward ? a.ward.code : "All wards"}</p>
                </div>
                {me.role === "ADMIN" && (
                  <form action={removeAuthority}>
                    <input type="hidden" name="id" value={a.id} />
                    <button className="rounded-lg p-1.5 text-muted-foreground hover:bg-danger-soft hover:text-danger" aria-label={`Remove ${a.name}`}><Trash2 className="size-4" /></button>
                  </form>
                )}
              </li>
            ))}
            {!authorities.length && <li className="px-5 py-4 text-sm text-muted-foreground">No contacts yet. Add the police divisions, INEC office and party lawyers for the constituency.</li>}
          </ul>
          {me.role === "ADMIN" && <div className="border-t border-border p-5"><AuthorityForm wards={wards} /></div>}
        </Card>
      </div>
    </div>
  );
}
