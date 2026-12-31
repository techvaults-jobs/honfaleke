"use client";

import { Check, Copy, Eye, EyeOff, KeyRound, Plus, RefreshCw, Send, Trash2, UserPlus } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { PasswordInput } from "@/components/ui/password-input";
import { isWeakPin, suggestPin } from "@/lib/pin-rules";
import { createAgents, setAgentPinAction, unlockAgent, updateAgent, type NewAgentResult } from "../../actions";

const LIST = "polling-units";

export type WardOption = { code: string; name: string; units: { code: string; name: string; agents: number }[] };

/** The WhatsApp message an agent gets with their sign-in details. */
export function agentMessage(a: { name?: string; phone: string }, pin: string, fieldUrl: string) {
  return [
    `Hello${a.name ? " " + a.name : ""}, you are a Faleke 2027 polling unit agent.`,
    "",
    "To sign in:",
    `1. Open this link: ${fieldUrl}`,
    `2. Phone number: ${a.phone}`,
    `3. PIN: ${pin}`,
    "",
    "Then tap Install so the app stays on your phone.",
    "Do not share your PIN with anyone outside the campaign.",
  ].join("\n");
}

function WhatsAppButton({ name, phone, pin, fieldUrl }: { name?: string; phone: string; pin: string; fieldUrl: string }) {
  const href = `https://wa.me/234${phone.slice(1)}?text=${encodeURIComponent(agentMessage({ name, phone }, pin, fieldUrl))}`;
  return (
    <a href={href} target="_blank" rel="noreferrer" className="btn-primary px-3 py-1.5 text-xs">
      <Send className="size-3.5" /> WhatsApp
    </a>
  );
}

/* ---------- Shared agent PIN ---------- */

export function AgentPinCard({ pin, setBy, setAt }: { pin: string | null; setBy?: string; setAt?: string }) {
  const [state, action, pending] = useActionState(setAgentPinAction, undefined);
  const [editing, setEditing] = useState(!pin);
  const [shown, setShown] = useState(false);
  const [value, setValue] = useState("");
  const current = state?.pin ?? pin;
  const weak = value.length === 6 && isWeakPin(value);
  useEffect(() => {
    if (!state?.ok) return;
    toast.success(state.ok);
    const t = setTimeout(() => {
      setEditing(false);
      setValue("");
    }, 0);
    return () => clearTimeout(t);
  }, [state]);

  return (
    <section className={`card p-5 ${current ? "" : "border-2 border-gold-500"}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-semibold"><KeyRound className="size-4 text-primary" /> Agent PIN</h2>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Every agent signs in with <b>their own phone number</b> and <b>this one PIN</b>. Each account still works on one phone at a time, and every sign-in is on the Security page.
          </p>
        </div>
        {current && !editing && (
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-muted px-3 py-1.5 font-mono text-2xl font-black tracking-[.3em]">{shown ? current : "••••••"}</span>
            <button onClick={() => setShown(!shown)} className="btn-ghost px-2.5 py-2" aria-label={shown ? "Hide PIN" : "Show PIN"}>{shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
            <button onClick={() => { navigator.clipboard?.writeText(current); toast.success("PIN copied"); }} className="btn-ghost px-2.5 py-2" aria-label="Copy PIN"><Copy className="size-4" /></button>
          </div>
        )}
      </div>
      {current && !editing && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {setBy && setAt && <span>Set by {setBy} on {new Date(setAt).toLocaleString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>}
          <button onClick={() => setEditing(true)} className="font-semibold text-primary hover:underline">Change PIN</button>
        </div>
      )}
      {editing && (
        <form action={action} className="mt-4 grid max-w-2xl gap-3 sm:grid-cols-3">
          <div>
            <label className="label text-xs" htmlFor="ap-pin">{current ? "New PIN" : "PIN for all agents"}</label>
            <div className="flex gap-1.5">
              <input id="ap-pin" name="pin" value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" pattern="\d{6}" required autoComplete="off" className="input text-center font-mono text-lg font-bold tracking-[.25em]" />
              <button type="button" onClick={() => setValue(suggestPin())} className="btn-ghost shrink-0 px-2.5" title="Suggest a secure PIN"><RefreshCw className="size-4" /></button>
            </div>
          </div>
          <div>
            <label className="label text-xs" htmlFor="ap-confirm">Type it again</label>
            <input id="ap-confirm" name="confirm" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoComplete="off" className="input text-center font-mono text-lg font-bold tracking-[.25em]" />
          </div>
          <div>
            <label className="label text-xs" htmlFor="ap-pw">Your password</label>
            <PasswordInput id="ap-pw" name="password" required autoComplete="current-password" />
          </div>
          <p className={`text-xs sm:col-span-3 ${weak ? "text-danger" : "text-muted-foreground"}`}>
            {weak ? "Too easy to guess. Tap the refresh button for a secure PIN." : current ? "Changing it signs every agent out; they sign in again with the new PIN." : "Set this before adding agents. You can change it later."}
          </p>
          <div className="flex gap-2 sm:col-span-3">
            <button disabled={pending || value.length < 6 || weak} className="btn-primary px-4 py-2"><Check className="size-4" /> {pending ? "Saving…" : "Save agent PIN"}</button>
            {current && <button type="button" onClick={() => setEditing(false)} className="btn-ghost px-4 py-2">Cancel</button>}
          </div>
          {state?.error && <p className="text-sm text-danger sm:col-span-3">{state.error}</p>}
        </form>
      )}
    </section>
  );
}

/* ---------- Add several agents at once ---------- */

type Row = { key: number; ward: string; unit: string; name: string; phone: string };
let nextKey = 1;
const blank = (): Row => ({ key: nextKey++, ward: "", unit: "", name: "", phone: "" });

export function NewAgentsForm({ fieldUrl, wards, hasPin }: { fieldUrl: string; wards: WardOption[]; hasPin: boolean }) {
  const [rows, setRows] = useState<Row[]>(() => [blank(), blank(), blank()]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ results: NewAgentResult[]; pin: string } | null>(null);
  const [errors, setErrors] = useState<Record<number, string>>({});
  const set = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const filled = rows.filter((r) => r.name.trim() || r.phone.trim());

  async function submit() {
    if (!filled.length) return toast.error("Fill in at least one agent.");
    setBusy(true);
    const res = await createAgents(filled.map((r) => ({ name: r.name, phone: r.phone, unit: r.unit })));
    setBusy(false);
    if (res.error || !res.results) return toast.error(res.error ?? "Could not add agents.");
    const failed: Record<number, string> = {};
    const keep: Row[] = [];
    res.results.forEach((r, i) => {
      if (!r.ok) {
        failed[filled[i].key] = r.message ?? "Check this row";
        keep.push(filled[i]);
      }
    });
    const added = res.results.filter((r) => r.ok).length;
    setDone({ results: res.results.filter((r) => r.ok), pin: res.pin! });
    setErrors(failed);
    setRows(keep.length ? keep : [blank(), blank(), blank()]);
    if (added) toast.success(`${added} agent${added === 1 ? "" : "s"} added.`);
    if (keep.length) toast.error(`${keep.length} row${keep.length === 1 ? "" : "s"} need fixing (shown in red).`);
  }

  if (!hasPin) return <p className="rounded-xl bg-gold-100 p-3 text-sm font-medium text-brand-900">Set the agent PIN above first. Every agent you add will sign in with it.</p>;

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {rows.map((r, i) => {
          const units = wards.find((w) => w.code === r.ward)?.units ?? [];
          return (
            <div key={r.key} className={`rounded-xl border p-3 ${errors[r.key] ? "border-danger/50 bg-danger-soft/40" : "border-border"}`}>
              <div className="grid gap-2 md:grid-cols-[1fr_1.3fr_1.2fr_1fr_auto] md:items-end">
                <div>
                  <label className="label text-xs" htmlFor={`w${r.key}`}>{i + 1}. Ward</label>
                  <select id={`w${r.key}`} value={r.ward} onChange={(e) => set(r.key, { ward: e.target.value, unit: "" })} className="input">
                    <option value="">Ward</option>
                    {wards.map((w) => <option key={w.code} value={w.code}>{w.code} · {w.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label text-xs" htmlFor={`u${r.key}`}>Polling unit</label>
                  <select id={`u${r.key}`} value={r.unit} onChange={(e) => set(r.key, { unit: e.target.value })} disabled={!r.ward} className="input disabled:opacity-60">
                    <option value="">{r.ward ? "Polling unit" : "Choose ward first"}</option>
                    {units.map((u) => <option key={u.code} value={`${r.ward}/${u.code}`}>{u.code} · {u.name}{u.agents ? ` (${u.agents} agent${u.agents > 1 ? "s" : ""})` : ""}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label text-xs" htmlFor={`n${r.key}`}>Full name</label>
                  <input id={`n${r.key}`} value={r.name} onChange={(e) => set(r.key, { name: e.target.value })} autoComplete="off" className="input" />
                </div>
                <div>
                  <label className="label text-xs" htmlFor={`p${r.key}`}>Phone number</label>
                  <input id={`p${r.key}`} value={r.phone} onChange={(e) => set(r.key, { phone: e.target.value })} type="tel" inputMode="tel" placeholder="0803 123 4567" autoComplete="off" className="input" />
                </div>
                <button type="button" onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((x) => x.key !== r.key) : [blank()]))} className="btn-ghost h-10 px-2.5 text-muted-foreground" aria-label={`Remove row ${i + 1}`}>
                  <Trash2 className="size-4" />
                </button>
              </div>
              {errors[r.key] && <p className="mt-1.5 text-xs font-semibold text-danger">{errors[r.key]}</p>}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setRows((rs) => [...rs, blank()])} className="btn-ghost px-3 py-2 text-sm"><Plus className="size-4" /> Add another row</button>
        <button type="button" onClick={() => setRows((rs) => [...rs, ...Array.from({ length: 5 }, blank)])} className="btn-ghost px-3 py-2 text-sm"><Plus className="size-4" /> 5 more rows</button>
        <button onClick={submit} disabled={busy} className="btn-primary px-4 py-2 md:ml-auto">
          <UserPlus className="size-4" /> {busy ? "Adding…" : `Add ${filled.length || ""} agent${filled.length === 1 ? "" : "s"}`}
        </button>
      </div>

      {done && done.results.length > 0 && (
        <div className="rounded-xl border-2 border-gold-500 bg-gold-100/60 p-4">
          <p className="text-sm font-semibold text-brand-900">Added. Send each agent their sign-in details (phone number + the agent PIN):</p>
          <ul className="mt-3 divide-y divide-gold-500/30">
            {done.results.map((r) => (
              <li key={r.phone} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span><b>{r.name}</b> · {r.phone} <span className="text-muted-foreground">· {r.unitLabel}</span></span>
                <WhatsAppButton name={r.name} phone={r.phone} pin={done.pin} fieldUrl={fieldUrl} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ---------- One agent ---------- */

export function AgentActions({ agent }: { agent: { id: string; name: string; status: string; unit: string } }) {
  const [open, setOpen] = useState(false);
  const [unlockState, unlock, unlocking] = useActionState(unlockAgent, undefined);
  const [state, action, pending] = useActionState(updateAgent, undefined);
  if (!open) return <button onClick={() => setOpen(true)} className="text-sm font-medium text-primary hover:underline">Manage</button>;
  return (
    <div className="w-72 space-y-2">
      <form action={action} className="flex gap-2">
        <input type="hidden" name="agentId" value={agent.id} />
        <input name="unit" list={LIST} defaultValue={agent.unit} placeholder="Ward/unit" className="input py-1 text-sm" aria-label="Polling unit" />
        <button disabled={pending} className="btn-ghost px-2.5 py-1 text-xs">Move</button>
      </form>
      <div className="flex flex-wrap gap-2">
        <form action={unlock}>
          <input type="hidden" name="agentId" value={agent.id} />
          <button disabled={unlocking} className="btn-ghost px-2.5 py-1 text-xs" title="Clears a lock-out from wrong PINs and signs their phone out">Unlock / sign out</button>
        </form>
        <form action={action}>
          <input type="hidden" name="agentId" value={agent.id} />
          <input type="hidden" name="status" value={agent.status === "ACTIVE" ? "DISABLED" : "ACTIVE"} />
          <button disabled={pending} className={`btn-ghost px-2.5 py-1 text-xs ${agent.status === "ACTIVE" ? "text-danger" : ""}`}>
            {agent.status === "ACTIVE" ? "Disable" : "Enable"}
          </button>
        </form>
        <button onClick={() => setOpen(false)} className="px-2 text-xs text-muted-foreground">Close</button>
      </div>
      {(state?.error || unlockState?.error) && <p className="text-xs text-danger">{state?.error ?? unlockState?.error}</p>}
      {(state?.ok || unlockState?.ok) && <p className="text-xs text-brand-700">{state?.ok ?? unlockState?.ok}</p>}
    </div>
  );
}
