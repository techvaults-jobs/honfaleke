"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { addAuthority } from "../../messaging-actions";

export function AuthorityForm({ wards }: { wards: { id: string; code: string; name: string }[] }) {
  const [state, action, pending] = useActionState(addAuthority, undefined);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      toast.success(state.ok);
      form.current?.reset();
    }
  }, [state]);
  return (
    <form ref={form} action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2"><label className="label text-xs" htmlFor="au-name">Name</label><input id="au-name" name="name" required placeholder="e.g. Police · Ikeja Division (DPO)" className="input" /></div>
      <div>
        <label className="label text-xs" htmlFor="au-kind">Type</label>
        <select id="au-kind" name="kind" className="input" defaultValue="POLICE">
          <option value="POLICE">Police</option><option value="INEC">INEC</option><option value="SECURITY">Security</option><option value="LEGAL">Legal / party lawyers</option><option value="MEDICAL">Medical</option><option value="PARTY">Party</option><option value="OTHER">Other</option>
        </select>
      </div>
      <div><label className="label text-xs" htmlFor="au-phone">Phone</label><input id="au-phone" name="phone" type="tel" required placeholder="0803… or short code" className="input" /></div>
      <div>
        <label className="label text-xs" htmlFor="au-ward">Covers</label>
        <select id="au-ward" name="wardId" className="input" defaultValue="">
          <option value="">Whole constituency</option>
          {wards.map((w) => <option key={w.id} value={w.id}>{w.code} · {w.name}</option>)}
        </select>
      </div>
      <div><label className="label text-xs" htmlFor="au-note">Note (optional)</label><input id="au-note" name="note" placeholder="e.g. Ask for the duty officer" className="input" /></div>
      {state?.error && <Alert tone="danger" className="sm:col-span-2">{state.error}</Alert>}
      <button disabled={pending} className="btn-primary sm:col-span-2 sm:w-fit">{pending ? "Adding…" : "Add contact"}</button>
    </form>
  );
}
