import { AlertTriangle, Ban, KeyRound, MonitorSmartphone, Radio, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { Prisma, SecurityEventKind } from "@prisma/client";
import { KpiTile } from "@/components/dashboard";
import { AutoRefresh } from "@/components/auto-refresh";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { fmt } from "@/lib/figures";
import { getBase } from "@/lib/hosts";
import { onlineSessions } from "@/lib/realtime";
import { fieldIsOpen, readFieldAccess } from "@/lib/security";
import { unblockDeviceAction } from "./actions";
import { AccessControls, SessionActions } from "./controls";

export const metadata = { title: "Security" };
export const dynamic = "force-dynamic";

const KIND_LABEL: Record<SecurityEventKind, string> = {
  SIGN_IN: "Signed in",
  SIGN_IN_FAILED: "Failed sign-in",
  LOCKED_OUT: "Locked out",
  NEW_DEVICE: "New device",
  SIGNED_OUT: "Signed out",
  SESSION_ENDED: "Device signed out",
  DEVICE_BLOCKED: "Device blocked",
  DEVICE_UNBLOCKED: "Device unblocked",
  BLOCKED_DEVICE_TRIED: "Blocked device tried",
  ACCESS_CLOSED: "Agent app closed",
  ACCESS_OPENED: "Agent app opened",
  ACCESS_REFUSED: "Refused",
  AGENT_PIN_CHANGED: "Agent PIN changed",
};
const ALERT_KINDS: SecurityEventKind[] = ["NEW_DEVICE", "BLOCKED_DEVICE_TRIED", "LOCKED_OUT"];
const TONE: Partial<Record<SecurityEventKind, "danger" | "warning" | "success" | "neutral">> = {
  NEW_DEVICE: "warning",
  LOCKED_OUT: "danger",
  BLOCKED_DEVICE_TRIED: "danger",
  DEVICE_BLOCKED: "danger",
  ACCESS_CLOSED: "danger",
  SIGN_IN_FAILED: "warning",
  SIGN_IN: "success",
  ACCESS_OPENED: "success",
};

const time = (d: Date) => d.toLocaleString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000);

type Search = { q?: string; who?: string; kind?: string; agent?: string };

export default async function Security({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireAdmin({ write: true });
  const base = await getBase("monitor");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const who = sp.who === "admin" ? "ADMIN" : sp.who === "all" ? undefined : "AGENT";
  const kind = Object.keys(KIND_LABEL).includes(sp.kind ?? "") ? (sp.kind as SecurityEventKind) : undefined;
  const agentId = sp.agent?.slice(0, 64);
  const since = hoursAgo(24);
  const online = onlineSessions();

  const personFilter: Prisma.SessionWhereInput = q
    ? { OR: [{ agent: { name: { contains: q, mode: "insensitive" } } }, { agent: { phone: { contains: q.replace(/\D/g, "") || q } } }, { admin: { name: { contains: q, mode: "insensitive" } } }, { ip: { startsWith: q } }] }
    : {};

  const [access, open, signedIn, newDevices, failed, blocked, sessions, events, blockedList, agentFocus] = await Promise.all([
    readFieldAccess(),
    fieldIsOpen(),
    prisma.session.groupBy({ by: ["kind"], where: { endedAt: null, lastSeenAt: { gt: hoursAgo(48) } }, _count: true }),
    prisma.securityEvent.count({ where: { kind: "NEW_DEVICE", at: { gt: since } } }),
    prisma.securityEvent.count({ where: { kind: { in: ["SIGN_IN_FAILED", "LOCKED_OUT", "BLOCKED_DEVICE_TRIED"] }, at: { gt: since } } }),
    prisma.blockedDevice.count(),
    prisma.session.findMany({
      where: { endedAt: agentId ? undefined : null, ...(agentId ? { agentId } : { kind: who }), ...personFilter },
      orderBy: { lastSeenAt: "desc" },
      take: 150,
      include: { agent: { select: { id: true, name: true, phone: true, pollingUnit: { select: { code: true, ward: { select: { code: true } } } } } }, admin: { select: { name: true, email: true } } },
    }),
    prisma.securityEvent.findMany({
      where: { ...(kind ? { kind } : {}), ...(agentId ? { agentId } : {}) },
      orderBy: { at: "desc" },
      take: 120,
      include: { agent: { select: { id: true, name: true } }, admin: { select: { name: true } } },
    }),
    prisma.blockedDevice.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    agentId ? prisma.agent.findUnique({ where: { id: agentId }, select: { name: true, phone: true } }) : null,
  ]);
  const count = (k: "AGENT" | "ADMIN") => signedIn.find((s) => s.kind === k)?._count ?? 0;
  const onlineNow = sessions.filter((s) => online.has(s.id)).length;
  const alerts = events.filter((e) => ALERT_KINDS.includes(e.kind) && e.at > since);
  const href = (p: Partial<Search>) => {
    const u = new URLSearchParams(Object.entries({ q, who: sp.who, kind: sp.kind, agent: agentId, ...p }).filter(([, v]) => v) as [string, string][]);
    return `${base}/security${u.size ? `?${u}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">Security</h1>
          <p className="text-sm text-muted-foreground">Who is signed in, on which device, and everything that happened to an account. One agent account works on one phone at a time.</p>
        </div>
        <AutoRefresh seconds={20} />
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiTile icon={MonitorSmartphone} label="Agents signed in" value={fmt(count("AGENT"))} sub={`${fmt(count("ADMIN"))} back-office`} />
        <KpiTile icon={Radio} label="Connected now" value={fmt(online.size)} sub="live connection open" tone="gold" />
        <KpiTile icon={AlertTriangle} label="Device changes" value={fmt(newDevices)} sub="last 24 hours" tone={newDevices ? "warning" : "primary"} href={href({ kind: "NEW_DEVICE" })} />
        <KpiTile icon={KeyRound} label="Failed sign-ins" value={fmt(failed)} sub="incl. lockouts, last 24 h" tone={failed ? "danger" : "primary"} href={href({ kind: "SIGN_IN_FAILED" })} />
        <KpiTile icon={Ban} label="Blocked devices" value={fmt(blocked)} tone={blocked ? "danger" : "primary"} />
      </section>

      <Card>
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              Agent app access {open ? <Badge tone="success">Open</Badge> : <Badge tone="danger">Closed</Badge>}
              {access.forced && <Badge tone="danger">Locked by server</Badge>}
            </span>
          }
          description={
            access.changedAt
              ? `Last changed by ${access.changedBy} on ${time(new Date(access.changedAt))}.${access.closeAt && open ? ` Closes by itself on ${time(new Date(access.closeAt))}.` : ""}`
              : "Close the agent app after the election, or at once if accounts are misused. Back-office access is not affected."
          }
        />
        <div className="p-5">
          <AccessControls open={open} forced={access.forced} closeAt={access.closeAt} />
        </div>
      </Card>

      {alerts.length > 0 && !agentId && (
        <Card className="border-warning/40">
          <CardHeader title={`Needs a look (${alerts.length})`} description="Last 24 hours. A device change can be an agent's new phone, or someone else using their PIN: call the agent." />
          <ul className="divide-y divide-border">
            {alerts.slice(0, 8).map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-sm">
                <Badge tone={TONE[e.kind] ?? "neutral"}>{KIND_LABEL[e.kind]}</Badge>
                {e.agent ? <Link href={href({ agent: e.agent.id, kind: undefined })} className="font-medium hover:underline">{e.agent.name}</Link> : <span className="font-medium">{e.admin?.name ?? "Unknown"}</span>}
                <span className="text-muted-foreground">{e.device ?? ""}{e.ip ? ` · ${e.ip}` : ""}</span>
                <span className="ml-auto text-xs text-muted-foreground">{time(e.at)}</span>
                {e.detail && <p className="w-full text-xs text-muted-foreground">{e.detail}</p>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <CardHeader
          title={agentFocus ? `Devices used by ${agentFocus.name} (${agentFocus.phone})` : `Signed-in devices (${fmt(sessions.length)}${sessions.length === 150 ? "+" : ""})`}
          description={agentFocus ? <Link href={href({ agent: undefined })} className="text-primary hover:underline">← All devices</Link> : `${onlineNow} of these are connected right now. Newest activity first.`}
          action={
            !agentId && (
              <form className="flex flex-wrap gap-2" action={`${base}/security`}>
                <select name="who" defaultValue={sp.who ?? "agent"} className="input h-9 w-auto py-0 text-sm" aria-label="Show">
                  <option value="agent">Agents</option>
                  <option value="admin">Back office</option>
                  <option value="all">Everyone</option>
                </select>
                <input name="q" defaultValue={q} placeholder="Name, phone or IP" className="input h-9 w-44 text-sm" aria-label="Search" />
                <button className="btn-primary h-9 rounded-xl px-3 text-sm">Search</button>
              </form>
            )
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
              <tr>
                <th className="px-5 py-2.5 font-semibold">Person</th>
                <th className="px-3 py-2.5 font-semibold">Device</th>
                <th className="px-3 py-2.5 font-semibold">IP address</th>
                <th className="px-3 py-2.5 font-semibold">Signed in</th>
                <th className="px-3 py-2.5 font-semibold">Last active</th>
                <th className="px-5 py-2.5 text-right font-semibold"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sessions.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">No devices match.</td></tr>
              )}
              {sessions.map((s) => {
                const live = online.has(s.id);
                return (
                  <tr key={s.id} className={s.endedAt ? "opacity-60" : ""}>
                    <td className="px-5 py-3">
                      {s.agent ? (
                        <Link href={href({ agent: s.agent.id })} className="font-medium hover:underline">{s.agent.name}</Link>
                      ) : (
                        <span className="font-medium">{s.admin?.name}</span>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {s.agent ? `${s.agent.phone}${s.agent.pollingUnit ? ` · ${s.agent.pollingUnit.ward.code}/${s.agent.pollingUnit.code}` : ""}` : `Back office · ${s.admin?.email}`}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <p>{s.device}</p>
                      <p className="font-mono text-[11px] text-muted-foreground" title={s.userAgent}>ID {s.deviceId.slice(0, 8)}</p>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs">{s.ip}</td>
                    <td className="px-3 py-3 text-xs whitespace-nowrap">{time(s.createdAt)}</td>
                    <td className="px-3 py-3 text-xs whitespace-nowrap">
                      {s.endedAt ? (
                        <span title={s.endReason ?? undefined}>Ended {time(s.endedAt)}<br /><span className="text-muted-foreground">{s.endReason}</span></span>
                      ) : live ? (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-success"><span className="size-2 rounded-full bg-success" /> Connected</span>
                      ) : (
                        time(s.lastSeenAt)
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">{!s.endedAt && <SessionActions sessionId={s.id} canBlock={s.kind === "AGENT"} self={s.adminId === me.id} />}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr] [&>*]:min-w-0">
        <Card>
          <CardHeader
            title="Activity log"
            description={kind ? <>Showing “{KIND_LABEL[kind]}”. <Link href={href({ kind: undefined })} className="text-primary hover:underline">Show all</Link></> : "Every sign-in, device change and security action, newest first."}
            action={
              <form className="flex gap-2" action={`${base}/security`}>
                {agentId && <input type="hidden" name="agent" value={agentId} />}
                <select name="kind" defaultValue={kind ?? ""} className="input h-9 w-auto py-0 text-sm" aria-label="Filter">
                  <option value="">All events</option>
                  {Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <button className="btn-primary h-9 rounded-xl px-3 text-sm">Filter</button>
              </form>
            }
          />
          <ul className="divide-y divide-border">
            {events.length === 0 && <li className="px-5 py-8 text-center text-sm text-muted-foreground">Nothing recorded yet.</li>}
            {events.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-2.5 text-sm">
                <span className="w-24 shrink-0 text-xs text-muted-foreground">{time(e.at)}</span>
                <Badge tone={TONE[e.kind] ?? "neutral"}>{KIND_LABEL[e.kind]}</Badge>
                {e.agent ? <Link href={href({ agent: e.agent.id })} className="font-medium hover:underline">{e.agent.name}</Link> : e.admin && <span className="font-medium">{e.admin.name}</span>}
                <span className="min-w-0 text-xs text-muted-foreground">{[e.device, e.ip, e.detail].filter(Boolean).join(" · ")}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title={`Blocked devices (${blockedList.length})`} description="These devices cannot sign in to any agent account." />
          <ul className="divide-y divide-border">
            {blockedList.length === 0 && <li className="flex items-center gap-2 px-5 py-6 text-sm text-muted-foreground"><ShieldCheck className="size-4" /> No devices blocked.</li>}
            {blockedList.map((d) => (
              <li key={d.deviceId} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-mono text-xs">ID {d.deviceId.slice(0, 8)}</p>
                  <p className="text-xs text-muted-foreground">{time(d.createdAt)} by {d.blockedBy ?? "admin"}{d.reason ? ` · ${d.reason}` : ""}</p>
                </div>
                <form action={unblockDeviceAction}>
                  <input type="hidden" name="deviceId" value={d.deviceId} />
                  <button className="text-xs font-semibold text-primary hover:underline">Unblock</button>
                </form>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
