"use client";

import { useState } from "react";
import { CATEGORIES, PROJECTS, type Category } from "@/content/record";
import { cn } from "@/lib/utils";
import { LedgerEntry } from "./parts";

/** The full ledger with one row of category filters above it. */
export function LedgerFilter() {
  const [cat, setCat] = useState<Category | "All">("All");
  const shown = cat === "All" ? PROJECTS : PROJECTS.filter((p) => p.category === cat);
  const count = (c: Category) => PROJECTS.filter((p) => p.category === c).length;
  return (
    <div>
      <div className="sticky top-[64px] z-20 -mx-4 bg-paper/90 px-4 py-3 backdrop-blur sm:mx-0 sm:px-0">
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist" aria-label="Filter by category">
          {(["All", ...CATEGORIES] as const).map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={cat === c}
              onClick={() => setCat(c)}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                cat === c ? "border-brand-900 bg-brand-900 text-white" : "border-border bg-card text-foreground hover:border-brand-700/40",
              )}
            >
              {c} <span className={cn("ml-1 tabular-nums", cat === c ? "text-gold-300" : "text-muted-foreground")}>{c === "All" ? PROJECTS.length : count(c)}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
        Showing {shown.length} of {PROJECTS.length} entries
      </p>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => (
          <LedgerEntry key={p.slug} p={p} n={PROJECTS.indexOf(p) + 1} />
        ))}
      </div>
    </div>
  );
}
