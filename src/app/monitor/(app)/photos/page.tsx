import Link from "next/link";
import { AutoRefresh } from "@/components/auto-refresh";
import { prisma } from "@/lib/db";
import { activeElections } from "@/lib/election-settings";
import { getBase } from "@/lib/hosts";

export const metadata = { title: "I-Reports" };

const KINDS = { GENERAL: "Situation", INCIDENT: "Incident", RESULT_SHEET: "Result sheet" } as const;

export default async function Photos({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams;
  const k = kind && kind in KINDS ? (kind as keyof typeof KINDS) : undefined;
  const [base, elections, photos] = await Promise.all([
    getBase("monitor"),
    activeElections(),
    prisma.photo.findMany({
      where: k ? { kind: k } : {},
      orderBy: { createdAt: "desc" },
      take: 120,
      include: { pollingUnit: { include: { ward: true } }, agent: { select: { name: true, phone: true } } },
    }),
  ]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold text-brand-900">I-Reports</h1>
        <AutoRefresh seconds={20} />
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        <Link href={`${base}/photos`} className={`rounded-full px-3 py-1 ${!k ? "bg-brand-800 text-white" : "bg-white text-foreground"}`}>All</Link>
        {Object.entries(KINDS).map(([id, label]) => (
          <Link key={id} href={`${base}/photos?kind=${id}`} className={`rounded-full px-3 py-1 ${k === id ? "bg-brand-800 text-white" : "bg-white text-foreground"}`}>{label}</Link>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {photos.map((p) => (
          <article key={p.id} className="card overflow-hidden">
            <a href={`/api/photos/${p.id}`} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/photos/${p.id}`} alt={p.comment ?? ""} loading="lazy" className="aspect-[4/3] w-full object-cover" />
            </a>
            <div className="space-y-1 p-3 text-sm">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className={`rounded px-1.5 py-0.5 font-semibold ${p.kind === "INCIDENT" ? "bg-danger-soft text-danger" : p.kind === "RESULT_SHEET" ? "bg-brand-100 text-brand-800" : "bg-muted text-foreground"}`}>{p.kind === "RESULT_SHEET" && elections.length > 1 ? `${elections.find((e) => e.id === (p.election ?? "HOUSE"))?.short ?? "House"} result sheet` : KINDS[p.kind]}</span>
                <span className="text-muted-foreground">{p.createdAt.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" })}</span>
              </div>
              <Link href={`${base}/units/${p.pollingUnitId}`} className="block font-medium text-primary hover:underline">
                {p.pollingUnit.ward.code}/{p.pollingUnit.code} {p.pollingUnit.name}
              </Link>
              {p.comment && <p className="text-foreground">{p.comment}</p>}
              <p className="text-xs text-muted-foreground">{p.agent ? `${p.agent.name} · ${p.agent.phone}` : ""}</p>
            </div>
          </article>
        ))}
      </div>
      {!photos.length && <p className="card p-10 text-center text-muted-foreground">No pictures yet.</p>}
    </div>
  );
}
