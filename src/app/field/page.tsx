import { Bell, LogOut, MapPin } from "lucide-react";
import { redirect } from "next/navigation";
import { Avatar } from "@/components/dashboard";
import { Brand } from "@/components/brand";
import { currentAgent } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { activeElections } from "@/lib/election-settings";
import { getBase } from "@/lib/hosts";
import { announcementsFor } from "@/lib/messaging";
import { logoutAgent } from "./actions";
import { FieldConsole } from "./console";

export const dynamic = "force-dynamic";

function greeting() {
  const h = Number(new Date().toLocaleString("en-NG", { hour: "numeric", hour12: false, timeZone: "Africa/Lagos" }));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default async function FieldHome() {
  // Signed out: straight to sign-in (the public website is the front door).
  // Signed in: the reporting console, so agents only ever need one address.
  const agent = await currentAgent();
  if (!agent) redirect(`${await getBase("field")}/login`);
  const unit = agent.pollingUnit;

  const announcements = await prisma.announcement.findMany({
    where: announcementsFor(agent),
    orderBy: { createdAt: "desc" },
    take: 40,
    include: { reads: { where: { agentId: agent.id }, select: { readAt: true } }, sender: { select: { name: true } } },
  });
  const unread = announcements.filter((a) => !a.reads.length).length;

  const first = agent.name.split(/\s+/)[0];
  const header = (
    <header className="relative isolate overflow-hidden bg-brand-900 px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-10 text-white">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgb(227_167_47/0.22),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgb(47_155_214/0.3),transparent_60%)]" />
      <div className="flex items-center justify-between gap-3">
        <Brand sub="Field report" />
        <div className="flex items-center gap-2">
        <a href="#inbox" className="relative grid size-10 place-items-center rounded-xl border border-white/15 text-white/85 hover:bg-white/10" aria-label={`Messages${unread ? `, ${unread} new` : ""}`}>
          <Bell className="size-4" />
          {unread > 0 && <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold-500 px-1 text-[11px] font-black text-brand-950 ring-2 ring-brand-900">{unread}</span>}
        </a>
        <form action={logoutAgent}>
          <button className="grid size-10 place-items-center rounded-xl border border-white/15 text-white/85 hover:bg-white/10" aria-label="Sign out" title="Sign out">
            <LogOut className="size-4" />
          </button>
        </form>
        </div>
      </div>
      <div className="mt-5 flex items-center gap-3">
        <Avatar name={agent.name} className="size-12 bg-gold-500 text-sm text-brand-950 ring-4 ring-white/10" />
        <div className="min-w-0">
          <p className="text-sm text-white/70">{greeting()}, <b className="text-white">{first}</b></p>
          {unit ? (
            <>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] font-bold tracking-wider text-gold-300 uppercase"><MapPin className="size-3.5" /> {unit.ward.code}/{unit.code} · {unit.ward.name}</p>
              <p className="truncate leading-snug font-bold">{unit.name}</p>
            </>
          ) : (
            <p className="font-bold">Polling unit agent</p>
          )}
        </div>
      </div>
    </header>
  );

  if (!unit) {
    return (
      <main className="mx-auto min-h-dvh max-w-lg">
        {header}
        <div className="card relative z-[1] mx-4 -mt-6 p-5">
          <p className="font-semibold">You have not been given a polling unit yet.</p>
          <p className="mt-1 text-muted-foreground">Call your ward coordinator. Once they assign you, reload this page.</p>
        </div>
      </main>
    );
  }

  const [elections, results, photos, sheets, concerns, contacts] = await Promise.all([
    activeElections(),
    prisma.unitResult.findMany({ where: { pollingUnitId: unit.id } }),
    prisma.photo.findMany({ where: { pollingUnitId: unit.id, agentId: agent.id }, orderBy: { createdAt: "desc" }, take: 6 }),
    // Which elections already have their result sheet, from anyone at the unit.
    prisma.photo.findMany({ where: { pollingUnitId: unit.id, kind: "RESULT_SHEET" }, distinct: ["election"], select: { election: true } }),
    prisma.concern.findMany({
      where: { agentId: agent.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { messages: { orderBy: { createdAt: "asc" }, include: { fromAdmin: { select: { name: true } } } } },
    }),
    prisma.authority.findMany({ where: { OR: [{ wardId: null }, { wardId: unit.wardId }] }, orderBy: [{ kind: "asc" }, { name: "asc" }] }),
  ]);

  return (
    <main className="motion-page mx-auto min-h-dvh max-w-lg">
      {header}
      <FieldConsole
        unit={{
          registered: unit.registered,
          expectedRegistered: unit.registered2023,
          results: Object.fromEntries(
            results.map((r) => [
              r.election,
              { accredited: r.accredited, votesCast: r.votesCast, votesFor: r.votesFor, votesAgainst: r.votesAgainst, rejected: r.rejected, isFinal: r.isFinal, lastReportAt: r.lastReportAt?.toISOString() ?? null },
            ]),
          ),
          sheets: sheets.map((s) => s.election ?? "HOUSE"),
        }}
        elections={elections}
        photos={photos.map((p) => ({ id: p.id, kind: p.kind, election: p.election, comment: p.comment, at: p.createdAt.toISOString() }))}
        inbox={announcements.map((a) => ({ id: a.id, title: a.title, body: a.body, urgent: a.priority === "URGENT", at: a.createdAt.toISOString(), read: a.reads.length > 0, from: a.sender?.name ?? "Situation room" }))}
        concerns={concerns.map((c) => ({
          id: c.id,
          category: c.category,
          severity: c.severity,
          status: c.status,
          body: c.body,
          at: c.createdAt.toISOString(),
          escalatedTo: c.escalatedTo,
          messages: c.messages.map((m) => ({ id: m.id, body: m.body, at: m.createdAt.toISOString(), mine: m.fromAgentId === agent.id, isEvent: m.isEvent, by: m.fromAdmin?.name ?? (m.fromAgentId === agent.id ? "You" : "Situation room") })),
        }))}
        contacts={contacts.map((c) => ({ id: c.id, name: c.name, kind: c.kind, phone: c.phone, note: c.note }))}
      />
    </main>
  );
}
