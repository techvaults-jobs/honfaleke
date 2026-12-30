"use client";

import { Copy, KeyRound } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { createAdminUser, resetMemberPassword } from "../../actions";

export function NewUserForm() {
  const [state, action, pending] = useActionState(createAdminUser, undefined);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      toast.success(state.ok);
      form.current?.reset();
    }
  }, [state]);
  return (
    <form ref={form} action={action} className="grid gap-4 sm:grid-cols-2">
      <div><Label htmlFor="nu-name">Name</Label><Input id="nu-name" name="name" required /></div>
      <div><Label htmlFor="nu-email">Email</Label><Input id="nu-email" name="email" type="email" required /></div>
      <div><Label htmlFor="nu-pw">Password</Label><PasswordInput id="nu-pw" name="password" minLength={10} required autoComplete="new-password" placeholder="10+ characters" /></div>
      <div>
        <Label htmlFor="nu-role">Access</Label>
        <select id="nu-role" name="role" className="input" defaultValue="VIEWER">
          <option value="VIEWER">Viewer (read-only)</option>
          <option value="ADMIN">Admin</option>
        </select>
      </div>
      {state?.error && <Alert tone="danger" className="sm:col-span-2">{state.error}</Alert>}
      <Button disabled={pending} className="sm:col-span-2 sm:w-fit">{pending ? "Saving…" : "Add user"}</Button>
    </form>
  );
}

/** Issues a temporary password, shown once, and signs the person out. */
export function ResetPasswordButton({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState(resetMemberPassword, undefined);
  if (state?.pin)
    return (
      <div className="flex items-center gap-2 rounded-lg border border-gold-500 bg-gold-100 px-2.5 py-1.5">
        <code className="font-mono text-sm font-bold text-brand-950">{state.pin}</code>
        <button type="button" onClick={() => { navigator.clipboard?.writeText(state.pin!); toast.success("Copied"); }} aria-label="Copy password" className="text-brand-900"><Copy className="size-4" /></button>
      </div>
    );
  return (
    <form action={action} onSubmit={(e) => { if (!confirm("Give this person a new temporary password? They will be signed out.")) e.preventDefault(); }}>
      <input type="hidden" name="userId" value={userId} />
      <button disabled={pending} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
        <KeyRound className="size-3.5" /> {pending ? "Resetting…" : "Reset password"}
      </button>
      {state?.error && <span className="ml-2 text-xs text-danger">{state.error}</span>}
    </form>
  );
}
