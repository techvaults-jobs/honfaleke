"use client";

import {
  AlertTriangle,
  ArrowRight,
  Bell,
  ShieldAlert,
  Camera,
  CheckCircle2,
  Lock,
  ClipboardList,
  Clock,
  CloudOff,
  FileCheck2,
  ImagePlus,
  Minus,
  Plus,
  Send,
  Trophy,
  Users,
  Vote,
  Wifi,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { InstallApp } from "@/components/install-app";
import { alertSound, PushToggle, useLiveStream } from "@/components/live";
import { fmt, REGISTER_MAX, type Figures } from "@/lib/figures";
import { queuedPhotos, queuePhoto, removePhoto } from "@/lib/photo-outbox";
import { reloadIfOutdated } from "@/lib/stale";
import { cn } from "@/lib/utils";
import { markAnnouncementsRead, replyAsAgent, submitConcern, submitPhoto, submitReport, type ConcernInput, type ReportInput } from "./actions";
import { ConcernWizard, ContactList, InboxPanel, MyConcerns, QuickActions, Sheet, UrgentOverlay, type ConcernItem, type Contact, type InboxItem } from "./messages";

type Unit = Figures & { isFinal: boolean; expectedRegistered: number | null; lastReportAt: string | null };
type PhotoItem = { id: string; kind: string; comment: string | null; at: string };

const OUTBOX = "fm_outbox";
const CONCERN_OUTBOX = "fm_concern_outbox";
const UPDATE_EVERY_MIN = 10;
// Pinned to Lagos so the server (UTC on Railway) and the phone print the same time.
const TIME_FMT = { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" } as const;
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-NG", TIME_FMT);

function readOutbox<T = ReportInput>(key = OUTBOX): T[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]");
  } catch {
    return [];
  }
}
function writeOutbox<T = ReportInput>(items: T[], key = OUTBOX) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {}
}

const toNum = (s: string) => (s.trim() === "" ? null : Number(s));

/** Current time, refreshed every 30 s (null until mounted, so render stays pure). */
function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);
  return now;
}

function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const first = setTimeout(() => setOnline(navigator.onLine), 0);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      clearTimeout(first);
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

function ago(iso: string | null, now: number | null) {
  if (!iso) return "Nothing sent yet";
  if (now == null) return `Sent ${time(iso)}`;
  const min = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  return min < 1 ? "Sent just now" : min < 60 ? `Sent ${min} min ago` : `Sent at ${time(iso)}`;
}

type Tab = "count" | "photo";
type Panel = null | "inbox" | "concern" | "concerns";
type SendFn = (f: Partial<Figures>, extra?: { isFinal?: boolean; note?: string | null }) => Promise<boolean>;

type Props = { unit: Unit; photos: PhotoItem[]; inbox: InboxItem[]; concerns: ConcernItem[]; contacts: Contact[]; pushKey: string | null };

export function FieldConsole({ unit, photos, inbox, concerns, contacts, pushKey }: Props) {
  const router = useRouter();
  const now = useNow();
  const online = useOnline();
  const [acked, setAcked] = useState<string[]>([]);
  const [tab, setTab] = useState<Tab>(unit.isFinal ? "photo" : "count");
  const [sheet, setSheet] = useState<Panel>(null);
  const closeSheet = useCallback(() => setSheet(null), []);
  const [queued, setQueued] = useState({ reports: 0, photos: 0 });
  const [photoKind, setPhotoKind] = useState("GENERAL");
  // Ticking "final count" locks every number until it is sent or unticked;
  // after a final count, numbers stay locked unless the agent corrects it.
  const [finalTicked, setFinalTicked] = useState(false);
  const [correcting, setCorrecting] = useState(false);
  const locked = finalTicked || (unit.isFinal && !correcting);
  const flushing = useRef(false);
  const panel = useRef<HTMLDivElement>(null);

  // Resend anything saved while the network was down, oldest first: the
  // figures, then the pictures.
  const flush = useCallback(async () => {
    if (flushing.current) return;
    flushing.current = true;
    let sent = 0;
    // Concerns first: they matter most when the network is bad.
    const concernsLeft = [...readOutbox<ConcernInput>(CONCERN_OUTBOX)];
    while (concernsLeft.length) {
      try {
        const res = await submitConcern(concernsLeft[0]);
        if (!res.ok) toast.error(`A saved concern could not be sent: ${res.error}`);
        concernsLeft.shift();
        sent++;
      } catch (err) {
        if (reloadIfOutdated(err)) return;
        break;
      }
    }
    writeOutbox(concernsLeft, CONCERN_OUTBOX);
    const left = [...readOutbox()];
    while (left.length) {
      try {
        const res = await submitReport(left[0]);
        if (!res.ok) toast.error(`A saved report could not be sent: ${res.error}`);
        left.shift();
        sent++;
      } catch (err) {
        if (reloadIfOutdated(err)) return; // the saved reports send after the reload
        break; // still offline
      }
    }
    writeOutbox(left);
    let photosLeft = await queuedPhotos();
    if (!left.length) {
      for (const p of photosLeft) {
        try {
          const res = await submitPhoto(undefined, photoForm(p.blob, p.kind, p.comment, p.clientId, p.capturedAt));
          if (res?.error) toast.error(`A saved picture could not be sent: ${res.error}`);
          await removePhoto(p.clientId);
          sent++;
        } catch (err) {
          if (reloadIfOutdated(err)) return;
          break;
        }
      }
      photosLeft = await queuedPhotos();
    }
    setQueued({ reports: left.length + concernsLeft.length, photos: photosLeft.length });
    flushing.current = false;
    if (sent) {
      toast.success(`Back online: ${sent} saved item${sent > 1 ? "s" : ""} sent.`);
      router.refresh();
    }
  }, [router]);

  useEffect(() => {
    const first = setTimeout(flush, 0);
    window.addEventListener("online", flush);
    const t = setInterval(flush, 20_000);
    return () => {
      window.removeEventListener("online", flush);
      clearInterval(t);
      clearTimeout(first);
    };
  }, [flush]);

  const send: SendFn = async (figures, extra = {}) => {
    const input: ReportInput = { ...figures, ...extra, clientId: crypto.randomUUID(), capturedAt: new Date().toISOString() };
    try {
      const res = await submitReport(input);
      if (!res.ok) return toast.error(res.error), false;
      toast.success(extra.isFinal ? "Final result sent. Thank you!" : `Sent at ${time(input.capturedAt)}. The situation room can see it now.`);
      router.refresh();
      return true;
    } catch (err) {
      const items = [...readOutbox(), input];
      writeOutbox(items);
      setQueued((q) => ({ ...q, reports: items.length }));
      if (reloadIfOutdated(err)) return toast.info("The app was updated. Reloading… your count is saved and will send by itself."), true;
      toast.warning("No network. Saved on this phone. It will send by itself when network returns.");
      return true;
    }
  };

  async function savePhotoOffline(p: Parameters<typeof queuePhoto>[0]) {
    await queuePhoto(p);
    setQueued((q) => ({ ...q, photos: q.photos + 1 }));
  }

  function go(t: Tab, kind?: string) {
    if (kind) setPhotoKind(kind);
    setTab(t);
    requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  // Header bell and push notifications link to #inbox / #concern.
  useEffect(() => {
    const fromHash = () => {
      const h = location.hash.slice(1);
      if (h === "inbox" || h === "concern") {
        setSheet(h === "inbox" ? "inbox" : "concerns");
        window.history.replaceState(null, "", location.pathname + location.search);
      }
    };
    const first = setTimeout(fromHash, 0);
    window.addEventListener("hashchange", fromHash);
    return () => {
      clearTimeout(first);
      window.removeEventListener("hashchange", fromHash);
    };
  }, []);

  // Live messages from the situation room.
  const live = useLiveStream(
    "field",
    (e) => {
      if (e.type === "announcement") {
        alertSound(e.priority === "URGENT");
        if (e.priority !== "URGENT") toast.info(e.title, { description: e.body, action: { label: "Open", onClick: () => setSheet("inbox") } });
      } else if (e.type === "concern") {
        alertSound();
        toast.info(e.action === "message" ? "Situation room replied" : "Update on your concern", { description: e.body, action: { label: "Open", onClick: () => setSheet("concerns") } });
      }
      router.refresh();
    },
    () => router.refresh(),
  );

  const unread = inbox.filter((m) => !m.read);
  const urgent = unread.find((m) => m.urgent && !acked.includes(m.id));

  // Opening the inbox marks what is on screen as read.
  const unreadKey = unread.map((m) => m.id).join(",");
  useEffect(() => {
    if (sheet !== "inbox" || !unreadKey) return;
    const t = setTimeout(() => markAnnouncementsRead(unreadKey.split(",")).then(() => router.refresh()).catch(() => {}), 1200);
    return () => clearTimeout(t);
  }, [sheet, unreadKey, router]);

  async function ackUrgent(id: string) {
    setAcked((a) => [...a, id]);
    try {
      await markAnnouncementsRead([id]);
      router.refresh();
    } catch {}
  }

  async function sendConcern(c: { category: string; severity: string; body: string }) {
    const input = { ...c, clientId: crypto.randomUUID() } as ConcernInput;
    try {
      const res = await submitConcern(input);
      if (!res.ok) return toast.error(res.error), false;
      toast.success("Concern sent. The situation room has been alerted.");
      router.refresh();
    } catch (err) {
      writeOutbox([...readOutbox<ConcernInput>(CONCERN_OUTBOX), input], CONCERN_OUTBOX);
      setQueued((q) => ({ ...q, reports: q.reports + 1 }));
      if (reloadIfOutdated(err)) return toast.info("The app was updated. Reloading… your concern is saved and will send by itself."), true;
      toast.warning("No network. Concern saved on this phone; it sends by itself when network returns. If it is urgent, call now.");
    }
    return true;
  }

  async function reply(id: string, body: string) {
    try {
      const res = await replyAsAgent(id, body);
      if (!res.ok) return toast.error(res.error ?? "Could not send"), false;
      router.refresh();
      return true;
    } catch (err) {
      if (reloadIfOutdated(err)) return toast.info("The app was updated. Reloading… please send your reply again."), false;
      toast.error("No network. Try again when you have network.");
      return false;
    }
  }

  const hasSheet = photos.some((p) => p.kind === "RESULT_SHEET");
  const openConcerns = concerns.filter((c) => c.status !== "RESOLVED").length;
  const waiting = queued.reports + queued.photos;

  return (
    <div>
      {urgent && <UrgentOverlay item={urgent} onAck={() => ackUrgent(urgent.id)} />}
      <ResultHero unit={unit} now={now} online={online} live={live} />

      <div className="space-y-3 px-4 pt-3">
        <VotersCard key={`${unit.registered}-${unit.accredited}`} unit={unit} send={send} locked={locked} lockReason={finalTicked ? "ticked" : "final"} />
        {waiting > 0 && (
          <div className="flex items-center gap-3 rounded-2xl border border-warning/25 bg-warning-soft p-3 text-sm text-warning">
            <CloudOff className="size-5 shrink-0" />
            <p className="min-w-0 flex-1 font-medium">
              Saved on this phone, waiting for network:{" "}
              {[queued.reports && `${queued.reports} report${queued.reports > 1 ? "s" : ""}`, queued.photos && `${queued.photos} picture${queued.photos > 1 ? "s" : ""}`].filter(Boolean).join(" and ")}
            </p>
            <button onClick={flush} className="rounded-lg bg-warning px-3 py-1.5 text-xs font-bold text-white">Retry</button>
          </div>
        )}
        <NextStep unit={unit} now={now} hasSheet={hasSheet} go={go} />
        <QuickActions unread={unread.length} go={(t) => setSheet(t)} />
        {concerns.length > 0 && (
          <button onClick={() => setSheet("concerns")} className="card flex w-full items-center gap-3 p-3.5 text-left active:scale-[0.99]">
            <ShieldAlert className="size-5 shrink-0 text-danger" />
            <span className="min-w-0 flex-1 text-sm">
              <b>Your concerns</b>
              <span className="text-muted-foreground"> · {openConcerns ? `${openConcerns} still open` : "all resolved"}</span>
            </span>
            <span className="text-sm font-bold text-primary">View</span>
          </button>
        )}
        <PushToggle app="field" publicKey={pushKey} variant="card" />
        <InstallApp />
      </div>

      <div ref={panel} className="scroll-mt-2 px-4 pt-5 pb-[calc(5rem+env(safe-area-inset-bottom))]">
        {tab === "count" && <LiveCount
            key={`${unit.votesFor}-${unit.votesAgainst}-${unit.isFinal}`}
            unit={unit}
            send={send}
            final={finalTicked}
            setFinal={setFinalTicked}
            correcting={correcting}
            setCorrecting={setCorrecting}
          />}
        {tab === "photo" && <IReport kind={photoKind} setKind={setPhotoKind} photos={photos} saveOffline={savePhotoOffline} onSent={() => router.refresh()} />}
      </div>

      {sheet === "inbox" && (
        <Sheet title="Messages" Icon={Bell} onClose={closeSheet}>
          <p className="mb-3 text-sm text-muted-foreground">Instructions from the situation room. New ones arrive by themselves.</p>
          <InboxPanel items={inbox} />
        </Sheet>
      )}
      {sheet === "concern" && (
        <Sheet title="Raise a concern" Icon={ShieldAlert} tone="danger" onClose={closeSheet}>
          <ConcernWizard onSend={sendConcern} onDone={() => setSheet("concerns")} />
        </Sheet>
      )}
      {sheet === "concerns" && (
        <Sheet title="Your concerns" Icon={ShieldAlert} tone="danger" onClose={closeSheet}>
          <div className="space-y-4">
            <button onClick={() => setSheet("concern")} className="btn h-14 w-full rounded-2xl bg-danger text-lg text-white"><ShieldAlert className="size-5" /> Raise a new concern</button>
            <MyConcerns concerns={concerns} onReply={reply} />
            <ContactList contacts={contacts} />
          </div>
        </Sheet>
      )}

      <TabBar tab={tab} setTab={(t) => go(t)} />
    </div>
  );
}

/* ---------- Result at a glance ---------- */

const turnout = (f: Pick<Figures, "registered" | "accredited">) => (f.registered && f.accredited != null ? Math.round((f.accredited / f.registered) * 1000) / 10 : null);

function ResultHero({ unit, now, online, live }: { unit: Unit; now: number | null; online: boolean; live: "connecting" | "live" | "offline" }) {
  // The agent's live counts go to the situation room; this card shows the
  // votes only once the final count has been sent.
  const f = unit.isFinal ? (unit.votesFor ?? 0) : 0, a = unit.isFinal ? (unit.votesAgainst ?? 0) : 0;
  const total = f + a;
  const share = total ? Math.round((f / total) * 1000) / 10 : null;
  const lead = f - a;
  const status = unit.isFinal
    ? { label: "Final", cls: "bg-gold-500 text-brand-950", Icon: CheckCircle2 }
    : unit.lastReportAt
      ? { label: "Reporting", cls: "bg-for/15 text-for", Icon: Vote }
      : { label: "Not started", cls: "bg-muted text-muted-foreground", Icon: Clock };

  return (
    <section className="relative z-[1] -mt-6 px-4">
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase", status.cls)}>
            <status.Icon className="size-3.5" /> {status.label}
          </span>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            {ago(unit.lastReportAt, now)}
            <span
              className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", !online ? "bg-danger-soft text-danger" : live === "live" ? "bg-success-soft text-success" : "bg-warning-soft text-warning")}
              title={live === "live" ? "Connected: messages arrive instantly" : undefined}
            >
              {online ? <Wifi className="size-3" /> : <WifiOff className="size-3" />}
              {!online ? "Offline" : live === "live" ? "Live" : "Connecting"}
            </span>
          </span>
        </div>

        <div className="grid grid-cols-2 divide-x divide-border">
          <div className="p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase"><i className="size-2.5 rounded-sm bg-for" /> For Faleke</p>
            <p className={cn("mt-1 text-[42px] leading-none font-black tracking-tight tabular-nums", total ? "text-for" : "text-muted-foreground/40")}>{total ? fmt(f) : "—"}</p>
          </div>
          <div className="p-4 text-right">
            <p className="flex items-center justify-end gap-1.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">Against <i className="size-2.5 rounded-sm bg-against" /></p>
            <p className={cn("mt-1 text-[42px] leading-none font-black tracking-tight tabular-nums", total ? "text-against" : "text-muted-foreground/40")}>{total ? fmt(a) : "—"}</p>
          </div>
        </div>

        <div className="px-4 pb-4">
          <div className="flex h-3 gap-[2px] overflow-hidden rounded-full bg-muted" role="img" aria-label={share != null ? `For ${share}%, against ${Math.round((100 - share) * 10) / 10}%` : "No count yet"}>
            {total > 0 && (
              <>
                <div className="rounded-l-full bg-for transition-[width] duration-700" style={{ width: `${(f / total) * 100}%` }} />
                <div className="flex-1 rounded-r-full bg-against" />
              </>
            )}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            {total ? (
              <span className={cn("inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold", lead > 0 ? "bg-success-soft text-success" : lead < 0 ? "bg-danger-soft text-danger" : "bg-muted text-foreground")}>
                {lead > 0 && <Trophy className="size-4" />}
                {lead > 0 ? `Leading by ${fmt(lead)}` : lead < 0 ? `Behind by ${fmt(-lead)}` : "Level"}
              </span>
            ) : (
              <span className="text-sm text-muted-foreground">{unit.votesFor != null || unit.votesAgainst != null ? "Final votes show here after you send the final count" : "No count sent yet"}</span>
            )}
            {share != null && <span className="text-sm text-muted-foreground"><b className="text-lg text-foreground tabular-nums">{share}%</b> for us</span>}
          </div>
        </div>


      </div>
    </section>
  );
}

/* ---------- Guided next step ---------- */

function focusField(id: string) {
  const el = document.getElementById(id) as HTMLInputElement | null;
  el?.scrollIntoView({ behavior: "smooth", block: "center" });
  el?.focus({ preventScroll: true });
}

function NextStep({ unit, now, hasSheet, go }: { unit: Unit; now: number | null; hasSheet: boolean; go: (t: Tab, kind?: string) => void }) {
  const counted = unit.votesFor != null || unit.votesAgainst != null;
  const quietMin = unit.lastReportAt && now != null ? Math.round((now - new Date(unit.lastReportAt).getTime()) / 60_000) : 0;

  let s: { tone: "gold" | "green" | "warn"; Icon: LucideIcon; title: string; body: string; cta: string; to: Tab; kind?: string; field?: "registered" | "accredited" };
  if (unit.isFinal && !hasSheet)
    s = { tone: "gold", Icon: Camera, title: "Last step: picture of the result sheet", body: "Take a clear, straight picture of the signed result sheet (EC8A).", cta: "Take the picture", to: "photo", kind: "RESULT_SHEET" };
  else if (unit.isFinal)
    s = { tone: "green", Icon: CheckCircle2, title: "All done. Well done!", body: "Your final count and result sheet are with the situation room. Send an I-Report if anything else happens.", cta: "Send an I-Report", to: "photo" };
  else if (unit.registered == null && !counted)
    s = { tone: "gold", Icon: ClipboardList, title: "Start here: registered voters", body: "Copy the total number of registered voters from the INEC register pasted at your polling unit into the box above.", cta: "Enter registered voters", to: "count", field: "registered" };
  else if (unit.accredited == null && !counted)
    s = { tone: "gold", Icon: Users, title: "Next: accredited voters", body: "Type how many people BVAS has accredited so far in the box above. Update it as the number grows.", cta: "Enter accredited voters", to: "count", field: "accredited" };
  else if (!counted)
    s = { tone: "gold", Icon: Vote, title: "Now: send the count", body: "When counting starts, send the votes for Faleke and against. Then update every 5–10 minutes.", cta: "Open the count", to: "count" };
  else if (quietMin >= UPDATE_EVERY_MIN)
    s = { tone: "warn", Icon: AlertTriangle, title: `Time for an update: ${quietMin} min since your last send`, body: "Send the total so far, even if nothing has changed.", cta: "Update the count", to: "count" };
  else
    s = { tone: "green", Icon: Vote, title: "Counting: keep it coming", body: "Send the total every 5–10 minutes. When counting ends, check the accredited number, tick “final count” and send.", cta: "Update the count", to: "count" };

  const tones = {
    gold: { box: "border-gold-500/50 bg-gold-100/70", chip: "bg-gold-500 text-brand-950", btn: "btn-primary" },
    green: { box: "border-for/25 bg-brand-50", chip: "bg-for text-white", btn: "btn-primary" },
    warn: { box: "border-warning/30 bg-warning-soft", chip: "bg-warning text-white", btn: "btn-gold" },
  }[s.tone];

  return (
    <section className={cn("rounded-2xl border p-4", tones.box)} aria-label="Your next step">
      <div className="flex gap-3">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tones.chip)}><s.Icon className="size-5" /></span>
        <div className="min-w-0">
          <p className="leading-snug font-bold text-foreground">{s.title}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{s.body}</p>
        </div>
      </div>
      <button onClick={() => (s.field ? focusField(s.field) : go(s.to, s.kind))} className={cn(tones.btn, "mt-3.5 w-full")}>
        {s.cta} <ArrowRight className="size-4" />
      </button>
    </section>
  );
}

/* ---------- Bottom navigation ---------- */

function TabBar({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  const tabs: { id: Tab; label: string; Icon: LucideIcon }[] = [
    { id: "count", label: "Count", Icon: Vote },
    { id: "photo", label: "I-Report", Icon: Camera },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-lg border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgb(15_23_42/0.15)] backdrop-blur" aria-label="Sections">
      <div className="grid grid-cols-2">
        {tabs.map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button key={id} onClick={() => setTab(id)} aria-current={active ? "page" : undefined} className={cn("relative flex flex-col items-center gap-1 pt-2.5 pb-2 text-[11px] font-semibold transition-colors", active ? "text-primary" : "text-muted-foreground")}>
              {active && <span className="absolute top-0 h-[3px] w-10 rounded-b-full bg-gold-500" />}
              <span className={cn("grid h-8 w-12 place-items-center rounded-full transition-colors", active && "bg-primary-soft")}>
                <Icon className="size-5" />
              </span>
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/** The panel's send button, at the end of its own panel so it never covers other parts of the screen. */
function SendBar({ children }: { children: React.ReactNode }) {
  return <div className="pt-2">{children}</div>;
}

// Disabled sends look settled rather than see-through over the content.
const SEND = "h-14 w-full rounded-2xl text-lg disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 disabled:shadow-none";

function PanelTitle({ Icon, title, body }: { Icon: LucideIcon; title: string; body: React.ReactNode }) {
  return (
    <div className="mb-4 flex gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-gold-500"><Icon className="size-5" /></span>
      <div>
        <h2 className="text-lg leading-tight font-bold text-brand-900">{title}</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}

/* ---------- Live count ---------- */

function Stepper({ label, value, onChange, tone, previous, disabled }: { label: string; value: string; onChange: (v: string) => void; tone: "for" | "against"; previous: number; disabled?: boolean }) {
  const n = Number(value) || 0;
  const bump = (d: number) => onChange(String(Math.min(REGISTER_MAX, Math.max(0, n + d))));
  const diff = n - previous;
  const t = tone === "for" ? { ring: "border-for/35", text: "text-for", soft: "bg-for/10 text-for", dot: "bg-for" } : { ring: "border-against/35", text: "text-against", soft: "bg-against/10 text-against", dot: "bg-against" };
  return (
    <fieldset disabled={disabled} className={cn("card border-2 p-4 transition-opacity disabled:opacity-60", t.ring)}>
      <div className="flex items-center justify-between">
        <label className={cn("flex items-center gap-2 text-sm font-bold uppercase", t.text)}><i className={cn("size-2.5 rounded-sm", t.dot)} />{label}</label>
        {diff !== 0 && <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold tabular-nums", diff > 0 ? t.soft : "bg-danger-soft text-danger")}>{diff > 0 ? "+" : "−"}{fmt(Math.abs(diff))} since last send</span>}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" onClick={() => bump(-1)} className="grid size-14 shrink-0 place-items-center rounded-2xl border-2 border-border bg-card text-foreground active:scale-95" aria-label={`${label} minus one`}>
          <Minus className="size-6" />
        </button>
        <input value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 6))} onFocus={(e) => e.target.select()} inputMode="numeric" className="h-16 w-full min-w-0 rounded-2xl border-2 border-input bg-card text-center text-4xl font-black tabular-nums text-foreground outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-ring/15" aria-label={label} />
        <button type="button" onClick={() => bump(1)} className={cn("grid size-14 shrink-0 place-items-center rounded-2xl text-white active:scale-95", tone === "for" ? "bg-for" : "bg-against")} aria-label={`${label} plus one`}>
          <Plus className="size-6" />
        </button>
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-2">
        {[5, 10, 50].map((d) => (
          <button key={d} type="button" onClick={() => bump(d)} className="rounded-xl bg-muted py-2.5 text-sm font-bold text-foreground active:scale-95">
            +{d}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** A plain number box for figures copied from the register or BVAS. */
function VoterField({ id, Icon, label, hint, value, onChange, previous, disabled, error }: { id: string; Icon: LucideIcon; label: string; hint: string; value: string; onChange: (v: string) => void; previous: number | null; disabled?: boolean; error?: string | null }) {
  const changed = value !== "" && previous != null && Number(value) !== previous;
  return (
    <div className={cn("p-4", error && "bg-danger-soft/60")}>
    <div className="flex flex-wrap items-center gap-3">
      <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary min-[340px]:grid"><Icon className="size-5" /></span>
      <label htmlFor={id} className="min-w-0 flex-1 basis-24">
        <span className="block font-bold leading-tight text-foreground">{label}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{changed ? `You sent ${fmt(previous)} before` : hint}</span>
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 6))}
        onFocus={(e) => e.target.select()}
        inputMode="numeric"
        placeholder="0"
        disabled={disabled}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className="h-14 w-full shrink-0 rounded-2xl min-[340px]:w-32 border-2 border-input bg-card text-center text-2xl font-black tabular-nums text-foreground outline-none placeholder:text-muted-foreground/35 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-ring/15 disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-danger"
      />
    </div>
    {error && <p id={`${id}-error`} className="mt-2 text-sm font-semibold text-danger">{error}</p>}
    </div>
  );
}

/** Registered and accredited voters, on the home screen under the score. */
function VotersCard({ unit, send, locked, lockReason }: { unit: Unit; send: SendFn; locked: boolean; lockReason: "ticked" | "final" }) {
  const [registered, setRegistered] = useState(unit.registered != null ? String(unit.registered) : "");
  const [accredited, setAccredited] = useState(unit.accredited != null ? String(unit.accredited) : "");
  const [busy, setBusy] = useState(false);
  const reg = toNum(registered), acc = toNum(accredited);
  const r = reg ?? unit.registered, a = acc ?? unit.accredited;
  const votes = (unit.votesFor ?? 0) + (unit.votesAgainst ?? 0);
  const changed = (reg != null && reg !== unit.registered) || (acc != null && acc !== unit.accredited);
  const pct = turnout({ registered: r, accredited: a });

  // The same rules the server applies, shown as the agent types.
  const regError = reg != null && reg > REGISTER_MAX ? `Too high. A polling unit has at most ${fmt(REGISTER_MAX)} registered voters.` : reg === 0 ? "Registered voters cannot be 0." : null;
  const accError =
    acc != null && r != null && acc > r ? `Cannot be more than registered voters (${fmt(r)}).`
    : acc != null && acc > REGISTER_MAX ? `Too high. At most ${fmt(REGISTER_MAX)}.`
    : acc != null && votes > acc ? `Cannot be less than the votes already counted (${fmt(votes)}).`
    : null;

  async function submit() {
    const checks: string[] = [];
    const exp = unit.expectedRegistered;
    if (reg != null && reg !== unit.registered && exp && Math.abs(reg - exp) > Math.max(100, exp * 0.3))
      checks.push(`The 2023 INEC register for this unit had ${fmt(exp)} voters, and you typed ${fmt(reg)}.`);
    if (acc != null && unit.accredited != null && acc < unit.accredited) checks.push(`Accredited is lower than the ${fmt(unit.accredited)} you sent before. It normally only goes up.`);
    if (checks.length && !confirm(`Please check:\n\n• ${checks.join("\n• ")}\n\nIs the number correct?`)) return;
    setBusy(true);
    await send({ ...(reg != null && { registered: reg }), ...(acc != null && { accredited: acc }) });
    setBusy(false);
  }

  return (
    <section className="card overflow-hidden" aria-label="Voters at this unit">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <p className="flex items-center gap-2 text-sm font-bold text-brand-900"><Users className="size-4 text-primary" /> Voters at this unit</p>
        {locked ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold text-muted-foreground"><Lock className="size-3" /> Locked</span>
        ) : (
          pct != null && <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums", pct > 100 ? "bg-danger-soft text-danger" : "bg-primary-soft text-primary")}>{pct}% turnout</span>
        )}
      </div>
      <div className="divide-y divide-border">
        <VoterField id="registered" Icon={ClipboardList} label="Registered voters" hint={unit.expectedRegistered ? `INEC register (2023 had ${fmt(unit.expectedRegistered)})` : "Total on the INEC register at the unit"} value={registered} onChange={setRegistered} previous={unit.registered} disabled={locked} error={locked ? null : regError} />
        <VoterField id="accredited" Icon={Users} label="Accredited voters" hint="Accredited on BVAS so far" value={accredited} onChange={setAccredited} previous={unit.accredited} disabled={locked} error={locked ? null : accError} />
      </div>
      {locked ? (
        <p className="border-t border-border bg-muted/50 px-4 py-2.5 text-xs text-muted-foreground">
          {lockReason === "ticked" ? "Locked while “final count” is ticked. Untick it to change these numbers." : "Locked: the final count has been sent. Use “Correct a mistake” on the count to change them."}
        </p>
      ) : (
        changed && (
          <div className="px-4 pb-4">
            <button onClick={submit} disabled={busy || !!regError || !!accError} className={cn("btn-primary", "h-12 w-full rounded-2xl text-base disabled:bg-muted disabled:text-muted-foreground")}>
              <Send className="size-4" /> {busy ? "Saving…" : regError || accError ? "Fix the number above" : "Save voter numbers"}
            </button>
          </div>
        )
      )}
    </section>
  );
}

function LiveCount({
  unit,
  send,
  final,
  setFinal,
  correcting,
  setCorrecting,
}: {
  unit: Unit;
  send: SendFn;
  final: boolean;
  setFinal: (v: boolean) => void;
  correcting: boolean;
  setCorrecting: (v: boolean) => void;
}) {
  const prevFor = unit.votesFor ?? 0, prevAgainst = unit.votesAgainst ?? 0;
  const [forV, setFor] = useState(String(prevFor));
  const [against, setAgainst] = useState(String(prevAgainst));
  const [busy, setBusy] = useState(false);
  const f = toNum(forV) ?? 0, a = toNum(against) ?? 0;
  const changed = f !== prevFor || a !== prevAgainst;
  const fresh = unit.votesFor == null && unit.votesAgainst == null;
  const finalSent = unit.isFinal && !correcting;
  const sendingFinal = final || correcting;
  const limit = unit.accredited ?? REGISTER_MAX;
  const tooMany = f + a > limit;
  const votersMissing = unit.registered == null || unit.accredited == null;

  function cancelCorrection() {
    setFor(String(prevFor));
    setAgainst(String(prevAgainst));
    setCorrecting(false);
  }

  async function submit() {
    const drops = [f < prevFor && "For", a < prevAgainst && "Against"].filter(Boolean);
    if (drops.length && !sendingFinal && !confirm(`${drops.join(" and ")} is lower than what you sent before. Counts normally only go up. Send anyway?`)) return;
    if (sendingFinal && !confirm(`Send ${fmt(f)} for and ${fmt(a)} against as the FINAL count from the result sheet?\n\nRegistered ${fmt(unit.registered)} · Accredited ${fmt(unit.accredited)}`)) return;
    setBusy(true);
    const ok = await send({ votesFor: f, votesAgainst: a }, sendingFinal ? { isFinal: true } : {});
    setBusy(false);
    if (ok && sendingFinal) {
      setFinal(false);
      setCorrecting(false);
    }
  }

  return (
    <div className="space-y-3">
      <PanelTitle Icon={Vote} title="Live count" body={<>Send the <b>total so far</b> every 5–10 minutes, not just the new votes.</>} />
      <Stepper label="For Faleke (APC)" value={forV} onChange={setFor} tone="for" previous={prevFor} disabled={final || finalSent} />
      <Stepper label="Against (all others)" value={against} onChange={setAgainst} tone="against" previous={prevAgainst} disabled={final || finalSent} />
      {tooMany && (
        <div role="alert" className="flex gap-3 rounded-2xl border border-danger/30 bg-danger-soft p-3.5 text-sm text-danger">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" />
          <p>
            {unit.accredited != null ? (
              <><b>For + against ({fmt(f + a)}) is more than accredited voters ({fmt(unit.accredited)}).</b> Check the numbers, or update accredited voters on the home screen first.</>
            ) : (
              <><b>For + against ({fmt(f + a)}) is too high.</b> A polling unit has at most {fmt(REGISTER_MAX)} voters.</>
            )}
          </p>
        </div>
      )}
      {finalSent ? (
        <div className="rounded-2xl border border-for/25 bg-brand-50 p-3.5 text-sm text-brand-800">
          <p className="flex gap-3"><Lock className="mt-0.5 size-5 shrink-0 text-for" /><span><b>Final count sent. All numbers are locked.</b> Change them only if you made a mistake.</span></p>
          <button onClick={() => setCorrecting(true)} className="mt-3 h-11 w-full rounded-xl border-2 border-for/30 bg-card font-bold text-brand-900 active:scale-[0.99]">Correct a mistake</button>
        </div>
      ) : correcting ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-warning/40 bg-warning-soft p-3.5 text-sm text-warning">
          <span><b>Correcting the final count.</b> Fix the numbers, then send.</span>
          <button onClick={cancelCorrection} className="shrink-0 rounded-lg bg-card px-3 py-1.5 text-xs font-bold text-foreground">Cancel</button>
        </div>
      ) : votersMissing ? (
        <div className="rounded-2xl border-2 border-dashed border-border bg-card p-4 text-sm text-muted-foreground">
          <p>To send the <b className="text-foreground">final count</b>, first save registered and accredited voters on the home screen.</p>
          <button onClick={() => focusField(unit.registered == null ? "registered" : "accredited")} className="mt-2 font-bold text-primary">Enter voter numbers →</button>
        </div>
      ) : (
        <label className={cn("flex items-start gap-3 rounded-2xl border-2 border-border bg-card p-4 text-sm font-medium has-[:checked]:border-for has-[:checked]:bg-brand-50", tooMany && "opacity-60")}>
          <input type="checkbox" checked={final} disabled={tooMany} onChange={(e) => setFinal(e.target.checked)} className="mt-0.5 size-5 accent-[#1769c2]" />
          <span>
            Counting has finished. This is the <b>final count</b> from the result sheet.
            {final && <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-for"><Lock className="size-3" /> All numbers are locked. Untick to change them.</span>}
          </span>
        </label>
      )}
      {!finalSent && (
        <SendBar>
          <button onClick={submit} disabled={busy || tooMany} className={cn("btn-gold shadow-[0_10px_24px_-10px_rgb(241_196_15/0.9)]", SEND)}>
            <Send className="size-5" />
            {busy ? "Sending…" : tooMany ? "Fix the numbers first" : correcting ? `Send corrected final count · ${fmt(f)} vs ${fmt(a)}` : final ? `Send final count · ${fmt(f)} vs ${fmt(a)}` : changed || fresh ? `Send count · ${fmt(f)} vs ${fmt(a)}` : "No change · send again"}
          </button>
        </SendBar>
      )}
    </div>
  );
}

/* ---------- I-Report ---------- */

async function compress(file: File): Promise<Blob> {
  // Phone cameras make 3–8 MB files; ~1600px JPEG is plenty to read a result
  // sheet and sends in seconds on weak network.
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.75));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

function photoForm(blob: Blob, kind: string, comment: string, clientId: string, capturedAt: string) {
  const fd = new FormData();
  fd.set("photo", new File([blob], "photo.jpg", { type: blob.type || "image/jpeg" }));
  fd.set("kind", kind);
  fd.set("comment", comment);
  fd.set("clientId", clientId);
  fd.set("capturedAt", capturedAt);
  return fd;
}

const KINDS = [
  { id: "GENERAL", label: "Situation", hint: "Queues, materials, voting", Icon: ImagePlus },
  { id: "INCIDENT", label: "Incident", hint: "Violence, rigging, delays", Icon: AlertTriangle },
  { id: "RESULT_SHEET", label: "Result sheet", hint: "Signed EC8A", Icon: FileCheck2 },
] as const;

function IReport({
  kind,
  setKind,
  photos,
  saveOffline,
  onSent,
}: {
  kind: string;
  setKind: (k: string) => void;
  photos: PhotoItem[];
  saveOffline: (p: { clientId: string; capturedAt: string; kind: string; comment: string; blob: Blob }) => Promise<void>;
  onSent: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  function pick(f: File | null) {
    setFile(f);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  async function submit() {
    if (!file) return;
    setBusy(true);
    const blob = await compress(file);
    const item = { clientId: crypto.randomUUID(), capturedAt: new Date().toISOString(), kind, comment, blob };
    const done = () => {
      pick(null);
      setComment("");
    };
    try {
      const res = await submitPhoto(undefined, photoForm(blob, kind, comment, item.clientId, item.capturedAt));
      if (res?.error) toast.error(res.error);
      else {
        toast.success(res?.ok ?? "Sent");
        done();
        onSent();
      }
    } catch (err) {
      try {
        await saveOffline(item);
        done();
        if (reloadIfOutdated(err)) return toast.info("The app was updated. Reloading… your picture is saved and will send by itself.");
        toast.warning("No network. Picture saved on this phone. It will send by itself when network returns.");
      } catch {
        toast.error("No network, and this phone could not save the picture. Press Send again when you have network.");
      }
    }
    setBusy(false);
  }

  return (
    <div className="space-y-3">
      <PanelTitle Icon={Camera} title="I-Report" body="Send a picture of what is happening with a short comment." />
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Kind of picture">
        {KINDS.map(({ id, label, hint, Icon }) => {
          const on = kind === id;
          return (
            <button key={id} type="button" role="radio" aria-checked={on} onClick={() => setKind(id)} className={cn("flex flex-col items-center gap-1 rounded-2xl border-2 px-1.5 py-3 text-center transition-colors", on ? (id === "INCIDENT" ? "border-against bg-danger-soft text-against" : "border-for bg-brand-50 text-brand-800") : "border-border bg-card text-muted-foreground")}>
              <Icon className="size-5" />
              <span className="text-sm font-bold">{label}</span>
              <span className="text-[10px] leading-tight opacity-80">{hint}</span>
            </button>
          );
        })}
      </div>
      <label className={cn("relative flex min-h-52 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed p-3 text-muted-foreground", preview ? "border-for/40 bg-card" : "border-input bg-card")}>
        {preview ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Selected" className="max-h-80 rounded-xl object-contain" />
            <span className="absolute right-3 bottom-3 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">Tap to retake</span>
          </>
        ) : (
          <>
            <span className="grid size-16 place-items-center rounded-full bg-primary text-gold-500"><Camera className="size-7" /></span>
            <span className="text-base font-bold text-foreground">Tap to take a picture</span>
            <span className="text-xs">or choose one from your gallery</span>
          </>
        )}
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
      </label>
      <div>
        <label className="label" htmlFor="comment">Comment</label>
        <textarea id="comment" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} rows={3} placeholder="What is happening?" className="input" />
      </div>
      {photos.length > 0 && (
        <div>
          <p className="label">Your recent pictures</p>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((p) => (
              <figure key={p.id} className="relative overflow-hidden rounded-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/photos/${p.id}`} alt={p.comment ?? p.kind} className="aspect-square w-full object-cover" loading="lazy" />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-1.5 pt-4 pb-1 text-[10px] font-semibold text-white">{time(p.at)}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}
      <SendBar>
        <button onClick={submit} disabled={!file || busy} className={cn("btn-gold", SEND)}>
          <Send className="size-5" /> {busy ? "Sending picture…" : file ? "Send I-Report" : "Take a picture first"}
        </button>
      </SendBar>
    </div>
  );
}
