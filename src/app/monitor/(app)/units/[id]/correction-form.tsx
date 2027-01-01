"use client";

import { useActionState } from "react";
import type { Election } from "@/lib/elections";
import { FIGURE_KEYS, FIGURE_LABELS } from "@/lib/figures";
import { correctUnit } from "../../../actions";

export function CorrectionForm({ pollingUnitId, elections, election }: { pollingUnitId: string; elections: { id: Election; name: string }[]; election: Election }) {
  const [state, action, pending] = useActionState(correctUnit, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="pollingUnitId" value={pollingUnitId} />
      {elections.length > 1 ? (
        <div className="max-w-xs">
          <label className="label text-xs" htmlFor="election">Election</label>
          <select id="election" name="election" defaultValue={election} className="input">
            {elections.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>
      ) : (
        <input type="hidden" name="election" value={election} />
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {FIGURE_KEYS.map((k) => (
          <div key={k}>
            <label className="label text-xs" htmlFor={k}>{FIGURE_LABELS[k]}{k === "registered" && elections.length > 1 && " (all elections)"}</label>
            <input id={k} name={k} inputMode="numeric" pattern="\d*" className="input" />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <label className="label text-xs" htmlFor="note">Reason</label>
          <input id="note" name="note" required minLength={3} placeholder="e.g. Agent phoned in at 2:40pm" className="input" />
        </div>
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="isFinal" className="size-4 accent-brand-700" /> Final result</label>
        <button disabled={pending} className="btn-primary py-2">{pending ? "Saving…" : "Save entry"}</button>
      </div>
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      {state?.ok && <p className="text-sm text-brand-700">{state.ok}</p>}
    </form>
  );
}
