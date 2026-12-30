import { ArrowLeft, MapPin, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConcernStatusBadge, SeverityBadge, whatsappLink } from "@/components/concern-badges";
import { Avatar } from "@/components/dashboard";
import { Card, CardHeader } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getBase } from "@/lib/hosts";
import { AUTHORITY_LABEL, CATEGORY_LABEL, escalationText } from "@/lib/messaging";
import { cn } from "@/lib/utils";
import { ConcernActions, ReplyBox } from "./concern-controls";

export const metadata = { title: "Concern" };

const when = (d: Date) => d.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" });

export default async function ConcernPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireAdmin();
  const { id } = await params;
  const c = await prisma.concern.findUnique({
    where: { id },
    include: {
      pollingUnit: { include: { ward: true } },
      agent: { select: { id: true, name: true, phone: true } },
      messages: { orderBy: { createdAt: "asc" }, include: { fromAdmin: { select: { name: true } }, fromAgent: { select: { name: true } } } },
    },
  });
  if (!c) notFound();
  const [base, authorities] = await Promise.all([
    getBase("monitor"),
    prisma.authority.findMany({ where: { OR: [{ wardId: null }, { wardId: c.pollingUnit.wardId }] }, orderBy: [{ kind: "asc" }, { name: "asc" }] }),
  ]);
  const text = escalationText(c);

  return (
    <div className="max-w-5xl space-y-5">
      <Link href={`${base}/concerns`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" /> All concerns</Link>

      <div className={cn("card overflow-hidden", c.severity === "CRITICAL" && c.status !== "RESOLVED" && "border-danger/40")}>
        {c.severity === "CRITICAL" && c.status !== "RESOLVED" && <div className="bg-danger px-5 py-2 text-sm font-bold text-white">Danger now: lives or ballots at risk. Act immediately.</div>}
        <div className="flex flex-wrap items-start justify-between gap-4 p-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={c.severity} />
              <ConcernStatusBadge status={c.status} />
              <span className="text-xs text-muted-foreground">Raised {when(c.createdAt)}</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-brand-900">{CATEGORY_LABEL[c.category]}</h1>
            <Link href={`${base}/units/${c.pollingUnitId}`} className="mt-1 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
              <MapPin className="size-4" /> {c.pollingUnit.ward.code}/{c.pollingUnit.code} · {c.pollingUnit.name}, {c.pollingUnit.ward.name}
            </Link>
            <p className="mt-3 text-lg whitespace-pre-line">{c.body}</p>
            {c.escalatedTo && <p className="mt-2 text-sm font-semibold text-brand-900">Escalated to {c.escalatedTo}{c.escalatedAt ? ` at ${when(c.escalatedAt)}` : ""}</p>}
          </div>
          {c.agent && (
            <div className="flex items-center gap-3 rounded-2xl bg-muted p-3">
              <Avatar name={c.agent.name} />
              <div className="min-w-0">
                <p className="text-sm font-semibold">{c.agent.name}</p>
                <p className="text-xs text-muted-foreground">{c.agent.phone}</p>
              </div>
              <a href={`tel:${c.agent.phone}`} className="grid size-9 place-items-center rounded-lg bg-for text-white" aria-label={`Call ${c.agent.name}`}><Phone className="size-4" /></a>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Card className="flex flex-col">
          <CardHeader title="Conversation with the agent" description="Replies reach the agent's phone instantly." />
          <ol className="flex-1 space-y-2.5 p-4">
            <li className="max-w-[85%] rounded-2xl rounded-bl-md bg-muted px-3.5 py-2 text-sm">
              <p className="text-[11px] font-bold text-primary">{c.agent?.name ?? "Agent"}</p>
              <p className="whitespace-pre-line">{c.body}</p>
              <p className="mt-0.5 text-right text-[10px] text-muted-foreground">{when(c.createdAt)}</p>
            </li>
            {c.messages.map((m) =>
              m.isEvent ? (
                <li key={m.id} className="mx-auto w-fit max-w-[90%] rounded-full bg-primary-soft px-3 py-1 text-center text-xs font-semibold text-primary">
                  {m.fromAdmin?.name ?? "Situation room"}: {m.body} · {when(m.createdAt)}
                </li>
              ) : (
                <li key={m.id} className={cn("max-w-[85%] rounded-2xl px-3.5 py-2 text-sm", m.fromAdminId ? "ml-auto rounded-br-md bg-primary text-white" : "rounded-bl-md bg-muted")}>
                  <p className={cn("text-[11px] font-bold", m.fromAdminId ? "text-gold-300" : "text-primary")}>{m.fromAdmin?.name ?? m.fromAgent?.name ?? "Agent"}</p>
                  <p className="whitespace-pre-line">{m.body}</p>
                  <p className={cn("mt-0.5 text-right text-[10px]", m.fromAdminId ? "text-white/70" : "text-muted-foreground")}>{when(m.createdAt)}</p>
                </li>
              ),
            )}
          </ol>
          {me.role === "ADMIN" && <ReplyBox concernId={c.id} agentName={c.agent?.name.split(" ")[0] ?? "the agent"} />}
        </Card>

        <div className="space-y-5">
          {me.role === "ADMIN" && (
            <Card>
              <CardHeader title="Action" />
              <div className="p-4">
                <ConcernActions concernId={c.id} status={c.status} authorities={authorities.map((a) => ({ id: a.id, name: a.name, label: AUTHORITY_LABEL[a.kind] }))} />
              </div>
            </Card>
          )}
          <Card>
            <CardHeader title="Contact authorities" description="WhatsApp opens with the incident summary written for you." />
            <ul className="divide-y divide-border">
              {authorities.map((a) => (
                <li key={a.id} className="flex items-center gap-2 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{a.name}</p>
                    <p className="text-xs text-muted-foreground">{AUTHORITY_LABEL[a.kind]} · {a.phone}</p>
                  </div>
                  <a href={`tel:${a.phone}`} className="grid size-9 place-items-center rounded-lg bg-muted text-foreground hover:bg-primary-soft hover:text-primary" aria-label={`Call ${a.name}`}><Phone className="size-4" /></a>
                  {a.phone.length > 4 && <a href={whatsappLink(a.phone, text)} target="_blank" rel="noreferrer" className="grid size-9 place-items-center rounded-lg bg-for text-white" aria-label={`WhatsApp ${a.name}`}><MessageCircle className="size-4" /></a>}
                </li>
              ))}
              {!authorities.length && <li className="px-4 py-3 text-sm text-muted-foreground">No contacts yet. <Link href={`${base}/concerns`} className="text-primary underline">Add them</Link>.</li>}
            </ul>
            <details className="border-t border-border px-4 py-3 text-sm">
              <summary className="cursor-pointer font-medium text-primary">Incident summary text</summary>
              <pre className="mt-2 rounded-lg bg-muted p-3 font-sans text-xs whitespace-pre-wrap">{text}</pre>
            </details>
          </Card>
        </div>
      </div>
    </div>
  );
}
