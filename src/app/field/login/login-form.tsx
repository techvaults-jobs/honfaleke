"use client";

import { LogIn } from "lucide-react";
import { startTransition, useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldHint, Label } from "@/components/ui/label";
import { loginAgent } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAgent, undefined);
  return (
    <Card className="p-6 sm:p-7">
      <h2 className="text-xl font-bold text-brand-900">Agent sign in</h2>
      <p className="mt-1 text-sm text-muted-foreground">You stay signed in through election day.</p>
      <form
        action={action}
        onSubmit={(e) => {
          // Submit by hand so a wrong password or PIN does not clear what was typed.
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => action(data));
        }}
        className="mt-6 space-y-4"
      >
        <div>
          <Label htmlFor="phone">Phone number</Label>
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="0803 123 4567" className="field-input" />
        </div>
        <div>
          <Label htmlFor="pin">6-digit PIN</Label>
          <input id="pin" name="pin" type="password" inputMode="numeric" pattern="\d{6}" maxLength={6} autoComplete="current-password" required className="field-input tracking-[.5em]" />
          <FieldHint>Forgot it? Call your ward coordinator for a new PIN.</FieldHint>
        </div>
        {state?.error && <Alert tone="danger">{state.error}</Alert>}
        <Button disabled={pending} size="xl" className="w-full">
          <LogIn className="size-5" /> {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </Card>
  );
}
