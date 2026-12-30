import { fmt, pct } from "@/lib/figures";

/** For vs against as one 100% bar, with a 2px gap between the parts. */
export function ShareBar({ forV, against, height = "h-3", labels = true }: { forV: number; against: number; height?: string; labels?: boolean }) {
  const total = forV + against;
  const f = pct(forV, total);
  return (
    <div>
      <div className={`flex ${height} w-full gap-[2px] overflow-hidden rounded-full bg-muted`} title={`For ${fmt(forV)} (${f}%) · Against ${fmt(against)} (${total ? Math.round((100 - f) * 10) / 10 : 0}%)`}>
        {total > 0 && (
          <>
            <div className="bg-for" style={{ width: `${f}%` }} />
            <div className="bg-against flex-1" />
          </>
        )}
      </div>
      {labels && (
        <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-for" /> For {total ? `${f}%` : "—"}</span>
          <span className="inline-flex items-center gap-1.5">Against {total ? `${Math.round((100 - f) * 10) / 10}%` : "—"} <i className="size-2.5 rounded-sm bg-against" /></span>
        </div>
      )}
    </div>
  );
}
