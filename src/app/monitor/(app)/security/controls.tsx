"use client";

import { Ban, Clock, LogOut, Power, PowerOff } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { blockDeviceAction, endSessionAction, setFieldAccessAction, type SecurityState } from "./actions";

function useToast(state: SecurityState) {
  useEffect(() => {
    if (state?.ok) toast.success(state.ok);
    if (state?.error) toast.error(state.error);
  }, [state]);
}

/** Sign out / block for one session row. */
export function SessionActions({ sessionId, canBlock, self }: { sessionId: string; canBlock: boolean; self: boolean }) {
  const [endState, end, ending] = useActionState(endSessionAction, undefined);
  const [blockState, block, blocking] = useActionState(blockDeviceAction, undefined);
  useToast(endState);
  useToast(blockState);
  if (self) return <span className="text-xs text-muted-foreground">This device</span>;
  return (
    <div className="flex justify-end gap-3 whitespace-nowrap">
      <form action={end} onSubmit={(e) => { if (!confirm("Sign this device out now?")) e.preventDefault(); }}>
        <input type="hidden" name="sessionId" value={sessionId} />
        <button disabled={ending} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline disabled:opacity-50">
          <LogOut className="size-3.5" /> {ending ? "…" : "Sign out"}
        </button>
      </form>
      {canBlock && (
        <form
          action={block}
          onSubmit={(e) => {
            const reason = prompt("Block this device from every agent account? It is signed out at once.\n\nReason (optional):");
            if (reason === null) return e.preventDefault();
            (e.currentTarget.elements.namedItem("reason") as HTMLInputElement).value = reason;
          }}
        >
          <input type="hidden" name="sessionId" value={sessionId} />
          <input type="hidden" name="reason" />
          <button disabled={blocking} className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:underline disabled:opacity-50">
            <Ban className="size-3.5" /> {blocking ? "…" : "Block device"}
          </button>
        </form>
      )}
    </div>
  );
}

/** The agent-app kill switch: close now, reopen, or close by itself at a set time. */
export function AccessControls({ open, forced, closeAt }: { open: boolean; forced: boolean; closeAt: string | null }) {
  const [state, action, pending] = useActionState(setFieldAccessAction, undefined);
  const [mode, setMode] = useState<"close" | "schedule" | null>(null);
  useToast(state);

  if (!open)
    return (
      <form action={action} className="grid max-w-md gap-3">
        <input type="hidden" name="intent" value="open" />
        <p className="text-sm text-muted-foreground">Agents cannot sign in, send counts or pictures. Their devices were signed out when it closed.</p>
        {forced ? (
          <Alert tone="danger">Closed by the server setting <code>FIELD_ACCESS=closed</code>. Remove that variable on Railway to reopen.</Alert>
        ) : (
          <>
            <div><Label htmlFor="pw-open">Your password</Label><PasswordInput id="pw-open" name="password" required autoComplete="current-password" /></div>
            <Button disabled={pending} className="w-fit"><Power className="size-4" /> {pending ? "Opening…" : "Reopen the agent app"}</Button>
          </>
        )}
      </form>
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button variant="destructive" onClick={() => setMode(mode === "close" ? null : "close")}><PowerOff className="size-4" /> Close the agent app now</Button>
        <Button variant="outline" onClick={() => setMode(mode === "schedule" ? null : "schedule")}><Clock className="size-4" /> {closeAt ? "Change scheduled close" : "Close at a set time"}</Button>
      </div>
      {mode === "close" && (
        <form action={action} className="grid max-w-md gap-3 rounded-2xl border-2 border-danger/30 bg-danger-soft/40 p-4">
          <input type="hidden" name="intent" value="close" />
          <p className="text-sm"><b>Every agent is signed out at once</b> and nobody can sign in, send counts, pictures or concerns until an admin reopens it. Data already sent is kept.</p>
          <div><Label htmlFor="msg">Message agents will see (optional)</Label><input id="msg" name="message" maxLength={300} placeholder="Reporting has closed. Thank you for your service." className="input" /></div>
          <div><Label htmlFor="confirm">Type CLOSE to confirm</Label><input id="confirm" name="confirm" required autoComplete="off" className="input" /></div>
          <div><Label htmlFor="pw-close">Your password</Label><PasswordInput id="pw-close" name="password" required autoComplete="current-password" /></div>
          <Button variant="destructive" disabled={pending} className="w-fit">{pending ? "Closing…" : "Close the agent app"}</Button>
        </form>
      )}
      {mode === "schedule" && (
        <form action={action} className="grid max-w-md gap-3 rounded-2xl border border-border p-4">
          <input type="hidden" name="intent" value="schedule" />
          <p className="text-sm text-muted-foreground">The app closes by itself at this time (Lagos time). Leave empty and save to remove a scheduled close.</p>
          <div><Label htmlFor="closeAt">Close at</Label><input id="closeAt" name="closeAt" type="datetime-local" className="input" /></div>
          <div><Label htmlFor="pw-sched">Your password</Label><PasswordInput id="pw-sched" name="password" required autoComplete="current-password" /></div>
          <Button disabled={pending} className="w-fit">{pending ? "Saving…" : "Save"}</Button>
        </form>
      )}
    </div>
  );
}
