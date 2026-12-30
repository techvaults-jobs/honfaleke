"use client";

import { RefreshCw, UserPlus } from "lucide-react";
import { useActionState, useState } from "react";
import { PinReveal } from "@/components/pin-reveal";
import { isWeakPin, suggestPin } from "@/lib/pin-rules";
import { createAgent, resetAgentPin, updateAgent, type ActionState } from "../../actions";

const LIST = "polling-units";

export type WardOption = { code: string; name: string; units: { code: string; name: string; agents: number }[] };

export function NewAgentForm({ fieldUrl, wards, suggested }: { fieldUrl: string; wards: WardOption[]; suggested: string }) {
  const [ward, setWard] = useState("");
  const [unit, setUnit] = useState("");
  const [pin, setPin] = useState(suggested);
  const [state, action, pending] = useActionState(async (prev: ActionState, form: FormData) => {
    const res = await createAgent(prev, form);
    // A fresh PIN for the next agent, so two agents never share one by accident.
    if (res?.pin) {
      setPin(suggestPin());
      setUnit("");
    }
    return res;
  }, undefined);
  const units = wards.find((w) => w.code === ward)?.units ?? [];
  const weak = pin.length === 6 && isWeakPin(pin);
  return (
    <div className="space-y-3">
      <form action={action} className="space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="label text-xs" htmlFor="na-ward">1. Ward</label>
            <select id="na-ward" value={ward} onChange={(e) => { setWard(e.target.value); setUnit(""); }} required className="input">
              <option value="" disabled>Choose a ward</option>
              {wards.map((w) => <option key={w.code} value={w.code}>{w.code} · {w.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label text-xs" htmlFor="na-unit">2. Polling unit</label>
            <select id="na-unit" name="unit" value={unit} onChange={(e) => setUnit(e.target.value)} required disabled={!ward} className="input disabled:opacity-60">
              <option value="" disabled>{ward ? "Choose a polling unit" : "Choose the ward first"}</option>
              {units.map((u) => (
                <option key={u.code} value={`${ward}/${u.code}`}>
                  {u.code} · {u.name}{u.agents ? ` (has ${u.agents} agent${u.agents > 1 ? "s" : ""})` : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-xs" htmlFor="na-name">3. Agent&apos;s full name</label>
            <input id="na-name" name="name" required minLength={3} autoComplete="off" className="input" />
          </div>
          <div>
            <label className="label text-xs" htmlFor="na-phone">4. Agent&apos;s phone number</label>
            <input id="na-phone" name="phone" type="tel" inputMode="tel" required placeholder="0803 123 4567" autoComplete="off" className="input" />
          </div>
        </div>
        <div className="rounded-xl border border-border bg-muted/40 p-3">
          <label className="label text-xs" htmlFor="na-pin">5. PIN (suggested, random and secure)</label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="na-pin"
              name="pin"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="off"
              required
              pattern="\d{6}"
              className="input w-44 text-center font-mono text-2xl font-black tracking-[.3em]"
              aria-describedby="na-pin-hint"
            />
            <button type="button" onClick={() => setPin(suggestPin())} className="btn-ghost px-3 py-2 text-sm">
              <RefreshCw className="size-4" /> New PIN
            </button>
          </div>
          <p id="na-pin-hint" className={`mt-1.5 text-xs ${weak || (pin.length > 0 && pin.length < 6) ? "text-danger" : "text-muted-foreground"}`}>
            {pin.length < 6 ? "The PIN must be 6 digits." : weak ? "Too easy to guess. Tap “New PIN”." : "Each agent gets their own PIN. You can type your own 6 digits, but easy ones like 123456 are refused."}
          </p>
        </div>
        <button disabled={pending || pin.length < 6 || weak} className="btn-primary w-full py-2.5 md:w-auto">
          <UserPlus className="size-4" /> {pending ? "Adding…" : "Add agent"}
        </button>
      </form>
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      {state?.pin && state.phone && <PinReveal phone={state.phone} pin={state.pin} fieldUrl={fieldUrl} />}
    </div>
  );
}

export function AgentActions({ agent, fieldUrl }: { agent: { id: string; name: string; status: string; unit: string }; fieldUrl: string }) {
  const [open, setOpen] = useState(false);
  const [pinState, pinAction, pinPending] = useActionState(resetAgentPin, undefined);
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
        <form action={pinAction}>
          <input type="hidden" name="agentId" value={agent.id} />
          <button disabled={pinPending} className="btn-ghost px-2.5 py-1 text-xs">New PIN</button>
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
      {state?.error && <p className="text-xs text-danger">{state.error}</p>}
      {state?.ok && <p className="text-xs text-brand-700">{state.ok}</p>}
      {pinState?.pin && pinState.phone && <PinReveal name={agent.name} phone={pinState.phone} pin={pinState.pin} fieldUrl={fieldUrl} />}
    </div>
  );
}
