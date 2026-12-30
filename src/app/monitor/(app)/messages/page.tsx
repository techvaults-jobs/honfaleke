import { Megaphone, Trash2 } from "lucide-react";
import { AutoRefresh } from "@/components/auto-refresh";
import { Card, CardHeader } from "@/components/ui/card";
import { UnitDatalist } from "@/components/unit-datalist";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { pct } from "@/lib/figures";
import { audienceWhere } from "@/lib/messaging";
import { cn } from "@/lib/utils";
import { deleteAnnouncement } from "../../messaging-actions";
import { ComposeForm } from "./compose-form";

export const metadata = { title: "Messages" };

const when = (d: Date) => d.toLocaleString("en-NG", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short", timeZone: "Africa/Lagos" });

export default async function Messages() {
  const me = await requireAdmin();
  const [wards, sent] = await Promise.all([
    prisma.ward.findMany({ orderBy: { code: "asc" }, select: { id: true, code: true, name: true, pollingUnits: { select: { _count: { select: { agents: { where: { status: "ACTIVE" } } } } } } } }),
    prisma.announcement.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { sender: { select: { name: true } }, ward: { select: { code: true, name: true } }, pollingUnit: { select: { code: true, name: true, ward: { select: { code: true } } } }, _count: { select: { reads: true } } },
    }),
  ]);
  // Recipients are counted now, so agents added later are included.
  const reach = await Promise.all(sent.map((a) => prisma.agent.count({ where: audienceWhere({ audience: a.audience, wardId: a.wardId, pollingUnitId: a.pollingUnitId, agentId: a.agentId }) })));

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">Messages to agents</h1>
          <p className="text-sm text-muted-foreground">Agents get them instantly in the app, and as a phone notification if they turned alerts on. You can see who has read each one.</p>
        </div>
        <AutoRefresh seconds={20} />
      </div>

      {me.role === "ADMIN" && (
        <Card>
          <CardHeader title="New message" />
          <div className="p-5">
            <UnitDatalist />
            <ComposeForm wards={wards.map((w) => ({ id: w.id, code: w.code, name: w.name, agents: w.pollingUnits.reduce((n, u) => n + u._count.agents, 0) }))} />
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title={`Sent (${sent.length})`} description="Newest first. Read receipts update live." />
        {!sent.length ? (
          <div className="p-10 text-center text-muted-foreground">
            <Megaphone className="mx-auto size-8 opacity-40" />
            <p className="mt-2 text-sm">Nothing sent yet.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {sent.map((a, i) => {
              const read = pct(a._count.reads, reach[i]);
              const to = a.audience === "ALL" ? "All agents" : a.audience === "WARD" ? `${a.ward?.code} · ${a.ward?.name}` : a.audience === "UNIT" ? `${a.pollingUnit?.ward.code}/${a.pollingUnit?.code} · ${a.pollingUnit?.name}` : "One agent";
              return (
                <li key={a.id} className="grid gap-3 px-5 py-4 md:grid-cols-[1fr_220px] md:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {a.priority === "URGENT" && <span className="rounded-full bg-danger px-2 py-0.5 text-[10px] font-bold text-white uppercase">Urgent</span>}
                      <span className="rounded-md bg-primary-soft px-1.5 py-0.5 font-semibold text-primary">{to}</span>
                      <span>{when(a.createdAt)} · {a.sender?.name ?? "Situation room"}</span>
                    </div>
                    <p className="mt-1.5 font-semibold">{a.title}</p>
                    <p className="line-clamp-2 text-sm whitespace-pre-line text-muted-foreground">{a.body}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between text-xs"><span className="text-muted-foreground">Read</span><b className="tabular-nums">{a._count.reads}/{reach[i]}</b></div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={read} aria-valuemin={0} aria-valuemax={100} aria-label="Read by">
                        <div className={cn("h-full rounded-full", read >= 80 ? "bg-for" : read >= 40 ? "bg-gold-500" : "bg-warning")} style={{ width: `${read}%` }} />
                      </div>
                    </div>
                    {me.role === "ADMIN" && (
                      <form action={deleteAnnouncement}>
                        <input type="hidden" name="id" value={a.id} />
                        <button className="rounded-lg p-2 text-muted-foreground hover:bg-danger-soft hover:text-danger" aria-label="Delete message" title="Delete"><Trash2 className="size-4" /></button>
                      </form>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
