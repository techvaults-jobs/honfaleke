"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ElectionInfo } from "@/lib/elections";
import { cn } from "@/lib/utils";
import { saveElectionsAction } from "./actions";

export function ElectionsForm({ elections, canEdit }: { elections: (ElectionInfo & { reporting: number; final: number; units: number })[]; canEdit: boolean }) {
  const [state, action, pending] = useActionState(saveElectionsAction, undefined);
  useEffect(() => {
    if (state?.ok) toast.success(state.ok);
    if (state?.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={action} className="space-y-4">
      <fieldset disabled={!canEdit || pending} className="grid gap-4 lg:grid-cols-3">
        {elections.map((e, i) => (
          <div key={e.id} className={cn("card flex flex-col overflow-hidden", !e.enabled && "opacity-75")}>
            <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
              <div className="min-w-0">
                <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">Ballot {i + 1}</p>
                <h2 className="font-bold text-brand-900">{e.name}</h2>
                <p className="text-xs text-muted-foreground">{e.area}</p>
              </div>
              <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm font-semibold">
                <input type="checkbox" name={`${e.id}.enabled`} defaultChecked={e.enabled} className="peer sr-only" />
                <span className="relative h-6 w-11 rounded-full bg-muted transition-colors peer-checked:bg-primary after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-ring" aria-hidden />
                <span className="sr-only">Open for reporting</span>
              </label>
            </div>
            <div className="flex-1 space-y-3 px-5 py-4">
              <div>
                <label className="label text-xs" htmlFor={`${e.id}-fullName`}>APC candidate, full name</label>
                <input id={`${e.id}-fullName`} name={`${e.id}.fullName`} defaultValue={e.fullName ?? ""} maxLength={100} className="input" />
              </div>
              {e.id === "PRESIDENTIAL" && (
                <div>
                  <label className="label text-xs" htmlFor={`${e.id}-runningMate`}>Running mate</label>
                  <input id={`${e.id}-runningMate`} name={`${e.id}.runningMate`} defaultValue={e.runningMate ?? ""} maxLength={100} className="input" />
                </div>
              )}
              <div>
                <label className="label text-xs" htmlFor={`${e.id}-candidate`}>Short name on the count button</label>
                <input id={`${e.id}-candidate`} name={`${e.id}.candidate`} defaultValue={e.candidate ?? ""} maxLength={40} placeholder="e.g. surname or popular name" className="input" />
                <p className="mt-1 text-xs text-muted-foreground">Agents see “For {e.candidate ? `${e.candidate} (APC)` : "APC"}”. Leave blank to show “APC”.</p>
              </div>
              <dl className="grid grid-cols-2 gap-2 text-center text-xs">
                <div className="rounded-xl bg-muted/60 p-2">
                  <dt className="text-muted-foreground">Reporting</dt>
                  <dd className="text-lg font-bold tabular-nums">{e.reporting}<span className="text-xs font-medium text-muted-foreground">/{e.units}</span></dd>
                </div>
                <div className="rounded-xl bg-muted/60 p-2">
                  <dt className="text-muted-foreground">Final</dt>
                  <dd className="text-lg font-bold tabular-nums">{e.final}<span className="text-xs font-medium text-muted-foreground">/{e.units}</span></dd>
                </div>
              </dl>
            </div>
          </div>
        ))}
      </fieldset>
      {canEdit ? (
        <Button disabled={pending}>{pending ? "Saving…" : "Save elections"}</Button>
      ) : (
        <p className="text-sm text-muted-foreground">Only admins can change these.</p>
      )}
    </form>
  );
}
