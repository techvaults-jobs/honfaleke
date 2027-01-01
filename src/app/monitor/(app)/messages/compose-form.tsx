"use client";

import { Megaphone, Send } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { sendAnnouncement, type MsgState } from "../../messaging-actions";

const TEMPLATES = [
  { title: "Send your accreditation figure", body: "Please send the number of accredited voters at your unit now, then update every 30 minutes.", priority: "NORMAL" },
  { title: "Counting has started: send counts every 5–10 minutes", body: "Choose the election at the top of the app (Reps, Senate or President) and send its running total for and against every 5–10 minutes until counting ends. Then send its final result and a picture of its result sheet. Do the same for each election.", priority: "NORMAL" },
  { title: "Security alert: stay safe", body: "There are reports of trouble in some units. Do not argue or fight. Move to safety, then raise a concern from the app or call 112.", priority: "URGENT" },
];

export function ComposeForm({ wards }: { wards: { id: string; code: string; name: string; agents: number }[] }) {
  const [audience, setAudience] = useState("ALL");
  const [priority, setPriority] = useState("NORMAL");
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(async (prev: MsgState, fd: FormData) => {
    const res = await sendAnnouncement(prev, fd);
    if (res?.ok) {
      toast.success(res.ok);
      setPriority("NORMAL");
      setAudience("ALL");
    }
    return res;
  }, undefined);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  function applyTemplate(t: (typeof TEMPLATES)[number]) {
    const f = form.current!;
    (f.elements.namedItem("title") as HTMLInputElement).value = t.title;
    (f.elements.namedItem("body") as HTMLTextAreaElement).value = t.body;
    setPriority(t.priority);
  }

  return (
    <form ref={form} action={action} className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <span className="self-center text-xs font-semibold text-muted-foreground">Quick start:</span>
        {TEMPLATES.map((t) => (
          <button key={t.title} type="button" onClick={() => applyTemplate(t)} className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium hover:border-primary/40 hover:bg-muted">
            {t.title.split(":")[0]}
          </button>
        ))}
      </div>
      <div>
        <label className="label" htmlFor="ann-title">Title</label>
        <input id="ann-title" name="title" required maxLength={120} className="input" placeholder="e.g. Send your accreditation figure" />
      </div>
      <div>
        <label className="label" htmlFor="ann-body">Message</label>
        <textarea id="ann-body" name="body" required maxLength={2000} rows={4} className="input" placeholder="What should agents know or do?" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <fieldset>
          <legend className="label">Send to</legend>
          <div className="grid grid-cols-3 gap-1.5">
            {[["ALL", "All agents"], ["WARD", "A ward"], ["UNIT", "A unit"]].map(([v, l]) => (
              <label key={v} className={cn("cursor-pointer rounded-xl border-2 px-2 py-2 text-center text-sm font-semibold", audience === v ? "border-primary bg-primary-soft text-primary" : "border-border")}>
                <input type="radio" name="audience" value={v} checked={audience === v} onChange={() => setAudience(v)} className="sr-only" />
                {l}
              </label>
            ))}
          </div>
          {audience === "WARD" && (
            <select name="wardId" required className="input mt-2" defaultValue="">
              <option value="" disabled>Choose a ward</option>
              {wards.map((w) => <option key={w.id} value={w.id}>{w.code} · {w.name} ({w.agents} agents)</option>)}
            </select>
          )}
          {audience === "UNIT" && <input name="unit" required list="polling-units" placeholder="Type ward/unit, e.g. RA01/011" className="input mt-2" />}
        </fieldset>
        <fieldset>
          <legend className="label">Priority</legend>
          <div className="grid grid-cols-2 gap-1.5">
            <label className={cn("cursor-pointer rounded-xl border-2 px-2 py-2 text-center text-sm font-semibold", priority === "NORMAL" ? "border-primary bg-primary-soft text-primary" : "border-border")}>
              <input type="radio" name="priority" value="NORMAL" checked={priority === "NORMAL"} onChange={() => setPriority("NORMAL")} className="sr-only" />
              Normal
            </label>
            <label className={cn("cursor-pointer rounded-xl border-2 px-2 py-2 text-center text-sm font-semibold", priority === "URGENT" ? "border-danger bg-danger text-white" : "border-border text-danger")}>
              <input type="radio" name="priority" value="URGENT" checked={priority === "URGENT"} onChange={() => setPriority("URGENT")} className="sr-only" />
              Urgent
            </label>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{priority === "URGENT" ? "Covers the agent's screen with an alarm until they tap “Got it”." : "Shows as a notification and in the agent's inbox."}</p>
        </fieldset>
      </div>
      {state?.error && <Alert tone="danger">{state.error}</Alert>}
      <button disabled={pending} className={cn("btn w-full text-white sm:w-fit", priority === "URGENT" ? "bg-danger hover:bg-danger/90" : "bg-primary hover:bg-primary/90")}>
        {priority === "URGENT" ? <Megaphone className="size-4" /> : <Send className="size-4" />}
        {pending ? "Sending…" : priority === "URGENT" ? "Send urgent message" : "Send message"}
      </button>
    </form>
  );
}
