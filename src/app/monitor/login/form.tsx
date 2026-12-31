"use client";

import { LogIn } from "lucide-react";
import { startTransition, useActionState, useEffect, useState } from "react";
import { SIGNED_OUT_KEY } from "@/components/live";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { loginAdmin } from "../actions";

export function AdminLoginForm() {
  const [state, action, pending] = useActionState(loginAdmin, undefined);
  // Set when the live connection signed this device out (another device, the situation room…).
  const [ended, setEnded] = useState<string | null>(null);
  useEffect(() => {
    try {
      const reason = sessionStorage.getItem(SIGNED_OUT_KEY);
      if (reason) {
        sessionStorage.removeItem(SIGNED_OUT_KEY);
        setTimeout(() => setEnded(reason), 0);
      }
    } catch {}
  }, []);
  return (
    <Card className="p-6 sm:p-7">
      <h2 className="text-xl font-bold text-brand-900">Sign in</h2>
      <p className="mt-1 text-sm text-muted-foreground">Use the email and password from your campaign admin.</p>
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
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="username" required />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <PasswordInput id="password" name="password" autoComplete="current-password" required />
        </div>
        {ended && !state?.error && <Alert tone="warning">{ended} If this was not you, call the situation room now.</Alert>}
        {state?.error && <Alert tone="danger">{state.error}</Alert>}
        <Button disabled={pending} size="lg" className="w-full">
          <LogIn className="size-4" /> {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </Card>
  );
}
