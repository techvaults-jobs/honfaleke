import { FileUp } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { UnitDatalist } from "@/components/unit-datalist";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { fieldUrl, getBase } from "@/lib/hosts";
import { readAgentPin } from "@/lib/agent-pin";
import { AgentActions, AgentPinCard, NewAgentsForm } from "./agent-forms";

export const metadata = { title: "Agents" };

export default async function Agents({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const [admin, base, url] = await Promise.all([requireAdmin(), getBase("monitor"), fieldUrl()]);
  const term = q?.trim();
  const agents = await prisma.agent.findMany({
    where: term ? { OR: [{ name: { contains: term, mode: "insensitive" } }, { phone: { contains: term.replace(/\D/g, "") || term } }] } : {},
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: { pollingUnit: { include: { ward: true } }, _count: { select: { reports: true, photos: true } } },
  });
  const canEdit = admin.role === "ADMIN";
  const shared = canEdit ? await readAgentPin() : null;
  const wards = canEdit
    ? await prisma.ward.findMany({
        orderBy: { code: "asc" },
        select: {
          code: true,
          name: true,
          pollingUnits: { orderBy: { code: "asc" }, select: { code: true, name: true, _count: { select: { agents: { where: { status: "ACTIVE" } } } } } },
        },
      })
    : [];

  return (
    <div className="space-y-5">
      {canEdit && <UnitDatalist />}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold text-brand-900">Agents <span className="text-base font-normal text-muted-foreground">({agents.length})</span></h1>
        <div className="flex flex-wrap gap-2">
          <form className="flex gap-2">
            <input name="q" defaultValue={q} placeholder="Name or phone" className="input" aria-label="Search agents" />
            <button className="btn-ghost">Search</button>
          </form>
          {canEdit && (
            <Link href={`${base}/agents/import`} className={buttonVariants({ variant: "brand" })}>
              <FileUp className="size-4" /> Import from spreadsheet
            </Link>
          )}
        </div>
      </div>
      {canEdit && <AgentPinCard pin={shared?.pin ?? null} setBy={shared?.setBy} setAt={shared?.setAt} />}
      {canEdit && (
        <section className="card p-5">
          <h2 className="mb-1 font-semibold">Add agents</h2>
          <p className="mb-4 text-sm text-muted-foreground">Only the campaign office creates agent accounts. Fill one row per agent (ward, polling unit, name, phone) and add them all at once. Phone numbers must be different; everyone uses the agent PIN. For a long list, use “Import from spreadsheet”.</p>
          <NewAgentsForm fieldUrl={url} hasPin={!!shared} wards={wards.map((w) => ({ code: w.code, name: w.name, units: w.pollingUnits.map((u) => ({ code: u.code, name: u.name, agents: u._count.agents })) }))} />
        </section>
      )}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
            <tr>
              <th className="px-4 py-2">Agent</th>
              <th className="px-3 py-2">Polling unit</th>
              <th className="px-3 py-2 text-right">Reports</th>
              <th className="px-3 py-2">Last seen</th>
              {canEdit && <th className="px-3 py-2">Manage</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {agents.map((a) => (
              <tr key={a.id} className={a.status === "DISABLED" ? "opacity-55" : ""}>
                <td className="px-4 py-2.5">
                  <p className="font-medium">{a.name}{a.status === "DISABLED" && " (disabled)"}</p>
                  <p className="text-xs text-muted-foreground">
                    {a.phone}{a.lockedUntil && a.lockedUntil > new Date() ? " · locked (wrong PINs)" : ""}
                    {canEdit && <> · <Link href={`${base}/security?agent=${a.id}`} className="text-primary hover:underline">Devices</Link></>}
                  </p>
                </td>
                <td className="px-3 py-2.5">
                  {a.pollingUnit ? (
                    <Link href={`${base}/units/${a.pollingUnit.id}`} className="text-brand-800 hover:underline">
                      {a.pollingUnit.ward.code}/{a.pollingUnit.code} <span className="text-xs text-muted-foreground">{a.pollingUnit.name}</span>
                    </Link>
                  ) : (
                    <span className="text-danger">Not assigned</span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">{a._count.reports} · {a._count.photos} 📷</td>
                <td className="px-3 py-2.5 text-xs text-muted-foreground">
                  {a.lastSeenAt?.toLocaleString("en-NG", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short", timeZone: "Africa/Lagos" }) ?? "Never"}
                </td>
                {canEdit && (
                  <td className="px-3 py-2.5">
                    <AgentActions agent={{ id: a.id, name: a.name, status: a.status, unit: a.pollingUnit ? `${a.pollingUnit.ward.code}/${a.pollingUnit.code}` : "" }} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {!agents.length && <p className="p-8 text-center text-muted-foreground">No agents yet.</p>}
      </div>
    </div>
  );
}
