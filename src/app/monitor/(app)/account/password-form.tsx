"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldHint, Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { changeOwnPassword } from "../../actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState(changeOwnPassword, undefined);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      toast.success(state.ok);
      form.current?.reset();
    }
  }, [state]);
  return (
    <form ref={form} action={action} className="space-y-4">
      <div>
        <Label htmlFor="current">Current password</Label>
        <PasswordInput id="current" name="current" autoComplete="current-password" required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="next">New password</Label>
          <PasswordInput id="next" name="next" autoComplete="new-password" minLength={10} required />
          <FieldHint>A short sentence is easy to remember and hard to guess.</FieldHint>
        </div>
        <div>
          <Label htmlFor="confirm">New password again</Label>
          <PasswordInput id="confirm" name="confirm" autoComplete="new-password" minLength={10} required />
        </div>
      </div>
      {state?.error && <Alert tone="danger">{state.error}</Alert>}
      <Button disabled={pending}>{pending ? "Saving…" : "Change password"}</Button>
    </form>
  );
}
