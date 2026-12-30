import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import { DEMO_PHONE_PREFIX, demoStatus, sampleLogins } from "@/lib/demo";
import { fmt } from "@/lib/figures";
import { fieldUrl } from "@/lib/hosts";
import { DemoControls } from "./demo-controls";

export const metadata = { title: "Demo data" };

export default async function DemoPage() {
  const me = await requireAdmin();
  const [status, logins, field] = await Promise.all([demoStatus(), sampleLogins(), fieldUrl()]);
  const live = process.env.DEMO_LIVE !== "off";
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-900">Demo data</h1>
        <p className="text-sm text-muted-foreground">
          Fills the system with made-up agents, reports and I-Reports so you can show how election day looks. Everything it adds is marked as demo data and can be removed in one go. Real agents and reports are never touched.
        </p>
      </div>

      <Card>
        <CardHeader
          title="Status"
          action={<Badge tone={status.loaded ? "warning" : "neutral"}>{status.loaded ? "Demo data loaded" : "No demo data"}</Badge>}
        />
        <div className="space-y-4 p-5">
          {status.loaded ? (
            <>
              <dl className="grid grid-cols-3 gap-3 text-center">
                {[["Demo agents", status.agents], ["Reports", status.reports], ["I-Reports", status.photos]].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-muted p-3">
                    <dt className="text-xs text-muted-foreground">{k}</dt>
                    <dd className="text-xl font-bold tabular-nums">{fmt(v as number)}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-sm text-muted-foreground">
                {live
                  ? "Live: every 20 seconds a few demo agents send their next figures, so the overview moves on its own. When every unit has its final result the day starts again."
                  : "Live updates are switched off (DEMO_LIVE=off). The figures stay as they are."}
              </p>
            </>
          ) : me.role === "ADMIN" ? (
            <>
              <p className="text-sm text-muted-foreground">
                Adds an agent to about 4 in 5 polling units, a few volunteers for the rest, and a morning of reports: some units waiting, many counting, about a quarter with final results.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Only an admin can load demo data.</p>
          )}
          {me.role === "ADMIN" && <DemoControls loaded={status.loaded} />}
        </div>
      </Card>

      {status.loaded && (
        <Card>
          <CardHeader
            title="Demo agent logins"
            description={<>Agents sign in at <b>{field.replace(/^https?:\/\//, "")}</b> with their phone number and the demo PIN. Every demo number starts with {DEMO_PHONE_PREFIX}.</>}
          />
          <ul className="divide-y divide-border">
            {logins.map((a) => (
              <li key={a.phone} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{a.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{a.pollingUnit ? `${a.pollingUnit.ward.code}/${a.pollingUnit.code} · ${a.pollingUnit.name}` : "No unit"}</p>
                </div>
                <code className="font-mono font-semibold">{a.phone}</code>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
