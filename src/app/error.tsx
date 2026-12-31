"use client";

import { RotateCw } from "lucide-react";
import { useEffect } from "react";
import { reloadIfOutdated } from "@/lib/stale";

/** Shown if a page fails in the browser. An outdated page reloads itself. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reloadIfOutdated(error).then((reloading) => {
      if (reloading) return;
      const body = JSON.stringify({ message: error.message, digest: error.digest, url: location.pathname, version: process.env.APP_VERSION });
      navigator.sendBeacon?.("/api/client-error", new Blob([body], { type: "application/json" }));
    });
  }, [error]);
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-6 text-center">
      <div className="max-w-sm">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary text-gold-500"><RotateCw className="size-6" /></span>
        <h1 className="mt-5 text-2xl font-bold text-brand-900">Something went wrong</h1>
        <p className="mt-2 text-muted-foreground">The app may have just been updated. Reload to continue. Anything saved on this phone is kept.</p>
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={() => window.location.reload()} className="btn-primary h-12 rounded-2xl px-6">Reload</button>
          <button onClick={reset} className="h-12 rounded-2xl border-2 border-border px-6 font-semibold">Try again</button>
        </div>
        {error.digest && <p className="mt-6 font-mono text-[11px] text-muted-foreground">Ref: {error.digest}</p>}
      </div>
    </main>
  );
}
