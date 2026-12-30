"use client";

import { useEffect, useState } from "react";

// Polls open 8:30am WAT on 16 January 2027.
const ELECTION = Date.parse("2027-01-16T08:30:00+01:00");

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [
    ["Days", Math.floor(s / 86400)],
    ["Hours", Math.floor((s % 86400) / 3600)],
    ["Minutes", Math.floor((s % 3600) / 60)],
    ["Seconds", s % 60],
  ] as const;
}

export function Countdown({ className }: { className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);
  const live = now != null && now >= ELECTION;
  return (
    <div className={className}>
      <p className="text-xs font-semibold tracking-[0.2em] text-gold-300 uppercase">{live ? "Election day is here" : "Countdown to election day"}</p>
      <div className="mt-3 grid grid-cols-4 gap-2" aria-live="off">
        {parts(now == null ? 0 : ELECTION - now).map(([label, v]) => (
          <div key={label} className="rounded-xl border border-white/15 bg-white/10 px-2 py-2.5 text-center backdrop-blur-sm">
            <div className="text-2xl font-extrabold tabular-nums text-white sm:text-3xl">{now == null ? "––" : String(v).padStart(2, "0")}</div>
            <div className="mt-0.5 text-[10px] font-semibold tracking-wider text-white/70 uppercase">{label}</div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-sm text-white/75">Saturday, 16th January 2027</p>
    </div>
  );
}
