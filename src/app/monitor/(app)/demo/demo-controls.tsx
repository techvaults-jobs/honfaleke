"use client";

import { Copy, Play, RotateCcw, Trash2 } from "lucide-react";
import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { loadDemoData, removeDemoData, restartDemo, type DemoState } from "./actions";

function useDemoAction(fn: () => Promise<DemoState>) {
  const [state, action, pending] = useActionState<DemoState>(fn, undefined);
  useEffect(() => {
    if (state?.ok) toast.success(state.ok);
  }, [state]);
  return { state, action, pending };
}

/** Stays mounted when the page re-renders as "loaded", so the PIN stays on screen. */
export function DemoControls({ loaded }: { loaded: boolean }) {
  const load = useDemoAction(loadDemoData);
  const restart = useDemoAction(restartDemo);
  const remove = useDemoAction(removeDemoData);
  const busy = load.pending || restart.pending || remove.pending;
  const pin = loaded ? load.state?.pin : undefined;
  const error = load.state?.error || restart.state?.error || remove.state?.error;
  return (
    <div className="space-y-3">
      {pin && (
        <div className="rounded-xl border-2 border-gold-500 bg-gold-100 p-4">
          <p className="text-sm font-semibold text-brand-900">PIN for every demo agent — shown only now</p>
          <div className="my-1 flex items-center gap-3">
            <p className="font-mono text-4xl font-black tracking-[.3em] text-brand-950">{pin}</p>
            <button type="button" onClick={() => { navigator.clipboard?.writeText(pin); toast.success("Copied"); }} aria-label="Copy PIN" className="text-brand-900"><Copy className="size-5" /></button>
          </div>
          <p className="text-xs text-brand-900">Write it down. If you lose it, remove the demo data and load it again.</p>
        </div>
      )}
      {loaded ? (
        <div className="flex flex-wrap gap-3">
          <form action={restart.action}>
            <Button variant="outline" disabled={busy}><RotateCcw className="size-4" /> {restart.pending ? "Restarting…" : "Restart the demo day"}</Button>
          </form>
          <form action={remove.action} onSubmit={(e) => { if (!confirm("Remove every demo agent, report, photo and concern? Real data is not touched.")) e.preventDefault(); }}>
            <Button variant="destructive" disabled={busy}><Trash2 className="size-4" /> {remove.pending ? "Removing…" : "Remove all demo data"}</Button>
          </form>
        </div>
      ) : (
        <form action={load.action}>
          <Button disabled={busy}><Play className="size-4" /> {load.pending ? "Loading… (about 20 seconds)" : "Load demo data"}</Button>
        </form>
      )}
      {error && <Alert tone="danger">{error}</Alert>}
    </div>
  );
}
