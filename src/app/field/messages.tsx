"use client";

import {
  AlertOctagon,
  Ban,
  Bell,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Hand,
  Megaphone,
  MessageSquare,
  PackageX,
  Phone,
  Send,
  ShieldAlert,
  UserX,
  Banknote,
  HelpCircle,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type InboxItem = { id: string; title: string; body: string; urgent: boolean; at: string; read: boolean; from: string };
export type ConcernItem = {
  id: string;
  category: string;
  severity: string;
  status: string;
  body: string;
  at: string;
  escalatedTo: string | null;
  messages: { id: string; body: string; at: string; mine: boolean; isEvent: boolean; by: string }[];
};
export type Contact = { id: string; name: string; kind: string; phone: string; note: string | null };

const when = (iso: string) => new Date(iso).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" });

export const CATEGORIES: { id: string; label: string; Icon: LucideIcon }[] = [
  { id: "VIOLENCE", label: "Violence or attack", Icon: AlertOctagon },
  { id: "BALLOT_SNATCHING", label: "Ballot snatching", Icon: Ban },
  { id: "VOTE_BUYING", label: "Vote buying", Icon: Banknote },
  { id: "INTIMIDATION", label: "Intimidation", Icon: Hand },
  { id: "BVAS_FAILURE", label: "BVAS not working", Icon: Cpu },
  { id: "MATERIALS", label: "Materials missing", Icon: PackageX },
  { id: "OFFICIALS_ABSENT", label: "Officials absent", Icon: UserX },
  { id: "OTHER", label: "Something else", Icon: HelpCircle },
];
const CAT_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));

const SEVERITIES = [
  { id: "LOW", label: "Small problem", hint: "It can wait", big: "border-border bg-card text-foreground", dot: "bg-muted-foreground" },
  { id: "MEDIUM", label: "Needs attention", hint: "Someone should look at it soon", big: "border-warning/40 bg-warning-soft text-warning", dot: "bg-warning" },
  { id: "HIGH", label: "Serious", hint: "Act quickly", big: "border-against/40 bg-danger-soft text-against", dot: "bg-against" },
  { id: "CRITICAL", label: "Danger now", hint: "People or ballots at risk right now", big: "border-danger bg-danger text-white", dot: "bg-white" },
];

const STATUS: Record<string, { label: string; cls: string }> = {
  OPEN: { label: "Sent · waiting", cls: "bg-muted text-muted-foreground" },
  ACKNOWLEDGED: { label: "Seen by situation room", cls: "bg-primary-soft text-primary" },
  ESCALATED: { label: "Escalated", cls: "bg-gold-100 text-brand-900" },
  RESOLVED: { label: "Resolved", cls: "bg-success-soft text-success" },
};

/** Two big tiles under the next step: messages and raising a concern. */
export function QuickActions({ unread, go }: { unread: number; go: (t: "inbox" | "concern") => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <button onClick={() => go("inbox")} className="card relative flex items-center gap-3 p-3.5 text-left active:scale-[0.98]">
        <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-gold-500">
          <Bell className="size-5" />
          {unread > 0 && <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold-500 px-1 text-[11px] font-black text-brand-950 ring-2 ring-card">{unread}</span>}
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-bold">Messages</span>
          <span className="block text-xs text-muted-foreground">{unread ? `${unread} new` : "From situation room"}</span>
        </span>
      </button>
      <button onClick={() => go("concern")} className="relative flex items-center gap-3 rounded-2xl bg-danger p-3.5 text-left text-white shadow-[0_10px_24px_-12px_rgb(190_30_45/0.8)] active:scale-[0.98]">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15"><ShieldAlert className="size-5" /></span>
        <span className="min-w-0">
          <span className="block text-sm font-bold">Raise a concern</span>
          <span className="block text-xs text-white/80">Tap if there is trouble</span>
        </span>
      </button>
    </div>
  );
}

/** An unread urgent message covers the screen until the agent taps "Got it". */
export function UrgentOverlay({ item, onAck }: { item: InboxItem; onAck: () => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => btn.current?.focus(), [item.id]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-brand-950/70 p-3 backdrop-blur-sm sm:place-items-center" role="alertdialog" aria-modal="true" aria-labelledby="urgent-title">
      <div className="motion-page w-full max-w-lg overflow-hidden rounded-3xl bg-card shadow-2xl">
        <div className="flex items-center gap-2 bg-danger px-5 py-3 text-sm font-bold tracking-wide text-white uppercase">
          <Megaphone className="size-4" /> Urgent · from {item.from}
          <span className="ml-auto font-semibold normal-case opacity-80">{when(item.at)}</span>
        </div>
        <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <h2 id="urgent-title" className="text-xl leading-snug font-extrabold text-brand-900">{item.title}</h2>
          <p className="mt-2 whitespace-pre-line text-foreground">{item.body}</p>
          <button ref={btn} onClick={onAck} className="btn-primary mt-5 h-14 w-full rounded-2xl text-lg">
            <CheckCheck className="size-5" /> Got it
          </button>
        </div>
      </div>
    </div>
  );
}

export function InboxPanel({ items }: { items: InboxItem[] }) {
  if (!items.length)
    return (
      <div className="card p-8 text-center text-muted-foreground">
        <MessageSquare className="mx-auto size-8 opacity-50" />
        <p className="mt-2">No messages yet. Messages from the situation room appear here instantly.</p>
      </div>
    );
  return (
    <ul className="space-y-2.5">
      {items.map((m) => (
        <li key={m.id} className={cn("card relative overflow-hidden p-4", !m.read && "border-primary/30", m.urgent && "border-danger/30")}>
          {!m.read && <span className={cn("absolute inset-y-0 left-0 w-1", m.urgent ? "bg-danger" : "bg-gold-500")} />}
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {m.urgent ? <span className="rounded-full bg-danger px-2 py-0.5 text-[10px] font-bold text-white uppercase">Urgent</span> : <Megaphone className="size-3.5" />}
            <span className="truncate">{m.from}</span>
            <span className="ml-auto shrink-0">{when(m.at)}</span>
          </div>
          <p className={cn("mt-1.5 leading-snug", m.read ? "font-semibold" : "font-extrabold")}>{m.title}</p>
          <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">{m.body}</p>
        </li>
      ))}
    </ul>
  );
}

export function ContactList({ contacts }: { contacts: Contact[] }) {
  const all = [{ id: "112", name: "Emergency (Police, Fire, Ambulance)", kind: "POLICE", phone: "112", note: "Free from any network" }, ...contacts];
  return (
    <div className="card divide-y divide-border">
      <p className="px-4 py-2.5 text-xs font-bold tracking-wider text-muted-foreground uppercase">Emergency contacts</p>
      {all.map((c) => (
        <a key={c.id} href={`tel:${c.phone.replace(/\s/g, "")}`} className="flex items-center gap-3 px-4 py-3 active:bg-muted">
          <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", c.kind === "POLICE" ? "bg-danger-soft text-danger" : "bg-primary-soft text-primary")}><Phone className="size-4" /></span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{c.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{c.note || c.phone}</span>
          </span>
          <span className="rounded-lg bg-for px-3 py-1.5 text-xs font-bold text-white">Call</span>
        </a>
      ))}
    </div>
  );
}

/** Full-screen panel for messages and concerns, so the dashboard stays simple. */
export function Sheet({ title, Icon, tone = "brand", onClose, children }: { title: string; Icon: LucideIcon; tone?: "brand" | "danger"; onClose: () => void; children: React.ReactNode }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    close.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-background" role="dialog" aria-modal="true" aria-label={title}>
      <div className={cn("mx-auto flex w-full max-w-lg items-center gap-3 px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3 text-white", tone === "danger" ? "bg-danger" : "bg-brand-900")}>
        <Icon className="size-6 shrink-0" />
        <h2 className="min-w-0 flex-1 truncate text-lg font-bold">{title}</h2>
        <button ref={close} onClick={onClose} className="flex h-11 items-center gap-1.5 rounded-xl bg-white/15 px-3.5 text-sm font-bold active:scale-95">
          <X className="size-5" /> Close
        </button>
      </div>
      <div className="mx-auto w-full max-w-lg flex-1 overflow-y-auto px-4 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">{children}</div>
    </div>
  );
}

type ConcernDraft = { category: string; severity: string; body: string };

/**
 * Raising a concern one question at a time: what is happening, how serious,
 * then a few words (optional) and send. Big targets, nothing to scroll past.
 */
export function ConcernWizard({ onSend, onDone }: { onSend: (c: ConcernDraft) => Promise<boolean>; onDone: () => void }) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [category, setCategory] = useState<string | null>(null);
  const [severity, setSeverity] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const cat = CATEGORIES.find((c) => c.id === category);
  const sev = SEVERITIES.find((x) => x.id === severity);

  async function submit() {
    if (!category || !severity) return;
    setBusy(true);
    // Describing it is optional: a non-reader can still send with two taps.
    const text = body.trim().length >= 3 ? body.trim() : `${cat?.label ?? "Problem"} (no details typed)`;
    const ok = await onSend({ category, severity, body: text });
    setBusy(false);
    if (ok) setStep(4);
  }

  if (step === 4)
    return (
      <div className="py-10 text-center">
        <span className="mx-auto grid size-20 place-items-center rounded-full bg-success-soft text-success"><CheckCheck className="size-10" /></span>
        <h3 className="mt-4 text-2xl font-extrabold text-brand-900">Sent. Help has been alerted.</h3>
        <p className="mx-auto mt-2 max-w-xs text-muted-foreground">The situation room will reply here. Stay safe. If anyone is in danger, call 112 now.</p>
        <a href="tel:112" className="btn mt-6 h-14 w-full rounded-2xl bg-danger text-lg text-white"><Phone className="size-5" /> Call 112</a>
        <button onClick={onDone} className="btn-ghost mt-3 h-14 w-full rounded-2xl text-lg">Done</button>
      </div>
    );

  return (
    <div className="space-y-4">
      <ol className="grid grid-cols-3 gap-1.5" aria-label={`Step ${step} of 3`}>
        {[1, 2, 3].map((n) => <li key={n} className={cn("h-1.5 rounded-full", n <= step ? "bg-danger" : "bg-foreground/10")} />)}
      </ol>

      {step > 1 && (
        <button onClick={() => setStep((s) => (s - 1) as 1 | 2)} className="flex items-center gap-1 text-sm font-semibold text-muted-foreground">
          <ChevronLeft className="size-4" /> Back
        </button>
      )}

      {step === 1 && (
        <div>
          <h3 className="text-xl font-extrabold text-brand-900">What is happening?</h3>
          <p className="mb-3 text-sm text-muted-foreground">Tap one.</p>
          <div className="grid grid-cols-2 gap-2.5">
            {CATEGORIES.map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => {
                  setCategory(id);
                  setStep(2);
                }}
                className={cn("flex min-h-24 flex-col items-start justify-between gap-2 rounded-2xl border-2 p-3.5 text-left font-bold active:scale-[0.97]", category === id ? "border-danger bg-danger-soft text-danger" : "border-border bg-card text-foreground")}
              >
                <Icon className="size-7 text-danger" />
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <h3 className="text-xl font-extrabold text-brand-900">How serious is it?</h3>
          <p className="mb-3 text-sm text-muted-foreground">{cat?.label}. Tap one.</p>
          <div className="space-y-2.5">
            {[...SEVERITIES].reverse().map((x) => (
              <button
                key={x.id}
                onClick={() => {
                  setSeverity(x.id);
                  setStep(3);
                }}
                className={cn("flex w-full items-center gap-3 rounded-2xl border-2 p-4 text-left active:scale-[0.98]", x.big)}
              >
                <span className={cn("size-4 shrink-0 rounded-full", x.dot)} />
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-extrabold">{x.label}</span>
                  <span className="block text-sm opacity-80">{x.hint}</span>
                </span>
                <ChevronRight className="size-5 opacity-60" />
              </button>
            ))}
          </div>
          <a href="tel:112" className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-danger-soft py-3 text-sm font-bold text-danger"><Phone className="size-4" /> Someone in danger? Call 112 now</a>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-danger-soft px-3 py-1 text-sm font-bold text-danger">{cat?.label}</span>
            <span className="rounded-full bg-muted px-3 py-1 text-sm font-bold">{sev?.label}</span>
          </div>
          <div>
            <label htmlFor="concern-body" className="text-xl font-extrabold text-brand-900">Say what you see</label>
            <p className="mb-2 text-sm text-muted-foreground">A few words help: who, what, how many people. You can also skip this.</p>
            <textarea id="concern-body" value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} rows={4} placeholder="e.g. 10 boys with sticks chasing voters" className="input text-base" />
          </div>
          <button onClick={submit} disabled={busy} className="btn h-16 w-full rounded-2xl bg-danger text-lg text-white hover:bg-danger/90 disabled:opacity-70">
            <Send className="size-5" /> {busy ? "Sending…" : "Send to situation room"}
          </button>
        </div>
      )}
    </div>
  );
}

export function MyConcerns({ concerns, onReply }: { concerns: ConcernItem[]; onReply: (id: string, body: string) => Promise<boolean> }) {
  // Until the agent opens or closes one, the newest unresolved concern is open,
  // including one raised after the page loaded.
  const [picked, setOpen] = useState<string | null | undefined>(undefined);
  const open = picked === undefined ? (concerns.find((c) => c.status !== "RESOLVED")?.id ?? null) : picked;
  if (!concerns.length) return null;
  return (
    <div className="space-y-2.5">
      <p className="label">Your concerns</p>
      {concerns.map((c) => {
        const st = STATUS[c.status] ?? STATUS.OPEN;
        const expanded = open === c.id;
        const lastAdmin = [...c.messages].reverse().find((m) => !m.mine);
        return (
          <div key={c.id} className={cn("card overflow-hidden", c.severity === "CRITICAL" && c.status !== "RESOLVED" && "border-danger/40")}>
            <button onClick={() => setOpen(expanded ? null : c.id)} className="flex w-full items-start gap-3 p-4 text-left" aria-expanded={expanded}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", st.cls)}>{st.label}</span>
                  <span className="text-xs text-muted-foreground">{when(c.at)}</span>
                </div>
                <p className="mt-1.5 font-bold">{CAT_LABEL[c.category] ?? c.category}</p>
                <p className="truncate text-sm text-muted-foreground">{expanded ? c.body : lastAdmin ? `Situation room: ${lastAdmin.body}` : c.body}</p>
              </div>
              <ChevronRight className={cn("mt-1 size-5 shrink-0 text-muted-foreground transition-transform", expanded && "rotate-90")} />
            </button>
            {expanded && <Thread concern={c} onReply={onReply} />}
          </div>
        );
      })}
    </div>
  );
}

function Thread({ concern, onReply }: { concern: ConcernItem; onReply: (id: string, body: string) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  async function send() {
    if (!text.trim()) return;
    setBusy(true);
    if (await onReply(concern.id, text)) setText("");
    setBusy(false);
  }
  return (
    <div className="border-t border-border bg-muted/40 p-3">
      <ol className="space-y-2">
        {concern.messages.map((m) =>
          m.isEvent ? (
            <li key={m.id} className="mx-auto w-fit max-w-[90%] rounded-full bg-card px-3 py-1 text-center text-xs font-semibold text-primary ring-1 ring-border">
              {m.body} · {when(m.at)}
            </li>
          ) : (
            <li key={m.id} className={cn("max-w-[85%] rounded-2xl px-3.5 py-2 text-sm", m.mine ? "ml-auto rounded-br-md bg-primary text-white" : "rounded-bl-md bg-card ring-1 ring-border")}>
              {!m.mine && <p className="text-[11px] font-bold text-primary">{m.by}</p>}
              <p className="whitespace-pre-line">{m.body}</p>
              <p className={cn("mt-0.5 text-right text-[10px]", m.mine ? "text-white/70" : "text-muted-foreground")}>{when(m.at)}</p>
            </li>
          ),
        )}
      </ol>
      {concern.status !== "RESOLVED" && (
        <div className="mt-3 flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} maxLength={1000} placeholder="Add an update…" className="input h-12 flex-1 rounded-xl" aria-label="Reply" />
          <button onClick={send} disabled={busy || !text.trim()} className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-white disabled:opacity-50" aria-label="Send reply">
            <Send className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}
