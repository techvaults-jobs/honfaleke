"use client";

import { CheckCheck, CheckCircle2, Forward, RotateCcw, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { moveConcern, replyAsAdmin, type MsgState } from "../../../messaging-actions";

type Authority = { id: string; name: string; label: string };

export function ConcernActions({ concernId, status, authorities }: { concernId: string; status: string; authorities: Authority[] }) {
  const [mode, setMode] = useState<"escalate" | "resolve" | null>(null);
  const [state, action, pending] = useActionState(async (prev: MsgState, fd: FormData) => {
    const res = await moveConcern(prev, fd);
    if (res?.ok) {
      toast.success(res.ok);
      setMode(null);
    }
    return res;
  }, undefined);

  const step = (s: string, label: string, Icon: typeof CheckCheck, cls: string) => (
    <form action={action}>
      <input type="hidden" name="concernId" value={concernId} />
      <input type="hidden" name="status" value={s} />
      <button disabled={pending} className={cn("btn w-full", cls)}><Icon className="size-4" /> {label}</button>
    </form>
  );

  return (
    <div className="space-y-3">
      {status === "OPEN" && step("ACKNOWLEDGED", "Acknowledge: tell the agent we're on it", CheckCheck, "bg-primary text-white hover:bg-primary/90")}
      {status !== "RESOLVED" && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setMode(mode === "escalate" ? null : "escalate")} className={cn("btn border-2", mode === "escalate" ? "border-gold-500 bg-gold-100 text-brand-900" : "border-border bg-card")}>
            <Forward className="size-4" /> Escalate
          </button>
          <button type="button" onClick={() => setMode(mode === "resolve" ? null : "resolve")} className={cn("btn border-2", mode === "resolve" ? "border-for bg-success-soft text-success" : "border-border bg-card")}>
            <CheckCircle2 className="size-4" /> Resolve
          </button>
        </div>
      )}
      {mode === "escalate" && (
        <form action={action} className="space-y-2.5 rounded-xl border border-gold-500/50 bg-gold-100/50 p-3">
          <input type="hidden" name="concernId" value={concernId} />
          <input type="hidden" name="status" value="ESCALATED" />
          <label className="label text-xs" htmlFor="esc-to">Escalate to</label>
          <select id="esc-to" name="authorityId" className="input" defaultValue={authorities[0]?.id ?? ""}>
            {authorities.map((a) => <option key={a.id} value={a.id}>{a.label} · {a.name}</option>)}
            <option value="">Someone else (type below)</option>
          </select>
          <input name="escalatedTo" placeholder="If not in the list: who?" className="input" />
          <input name="note" placeholder="Note for the agent (optional), e.g. Police team on the way" className="input" />
          <button disabled={pending} className="btn-gold w-full">{pending ? "Saving…" : "Record escalation and tell the agent"}</button>
          <p className="text-xs text-muted-foreground">Then call or WhatsApp them with the buttons under “Contact authorities”.</p>
        </form>
      )}
      {mode === "resolve" && (
        <form action={action} className="space-y-2.5 rounded-xl border border-for/30 bg-success-soft/60 p-3">
          <input type="hidden" name="concernId" value={concernId} />
          <input type="hidden" name="status" value="RESOLVED" />
          <input name="note" placeholder="How was it resolved? (sent to the agent)" className="input" />
          <button disabled={pending} className="btn w-full bg-for text-white hover:bg-for/90">{pending ? "Saving…" : "Mark resolved"}</button>
        </form>
      )}
      {status === "RESOLVED" && step("OPEN", "Reopen", RotateCcw, "border-2 border-border bg-card")}
      {state?.error && <Alert tone="danger">{state.error}</Alert>}
    </div>
  );
}

export function ReplyBox({ concernId, agentName }: { concernId: string; agentName: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  async function send() {
    if (!text.trim()) return;
    setBusy(true);
    const res = await replyAsAdmin(concernId, text).catch(() => ({ ok: false, error: "No network." }));
    setBusy(false);
    if (!res.ok) return void toast.error(res.error ?? "Could not send");
    setText("");
    router.refresh();
  }
  return (
    <div className="flex gap-2 border-t border-border p-3">
      <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), send())} rows={1} maxLength={1000} placeholder={`Message ${agentName}… (Enter to send)`} className="input min-h-11 flex-1 resize-none py-2.5" aria-label="Reply to agent" />
      <button onClick={send} disabled={busy || !text.trim()} className="btn-primary px-4" aria-label="Send"><Send className="size-4" /></button>
    </div>
  );
}
