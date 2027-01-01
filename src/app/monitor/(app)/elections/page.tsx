import { Alert } from "@/components/ui/alert";
import { requireAdmin } from "@/lib/auth";
import { readElections } from "@/lib/election-settings";
import { describe } from "@/lib/elections";
import { loadUnitsByElection, totals } from "@/lib/stats";
import { ElectionsForm } from "./form";

export const metadata = { title: "Elections" };

export default async function Elections() {
  const admin = await requireAdmin();
  const all = (await readElections()).map(describe);
  const byElection = await loadUnitsByElection(all.map((e) => e.id));
  const elections = all.map((e) => {
    const t = totals(byElection.get(e.id)!);
    return { ...e, reporting: t.reporting, final: t.final, units: t.units };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-900">Elections</h1>
        <p className="text-sm text-muted-foreground">
          The three elections held on the day. Agents at every polling unit in Ikeja Federal Constituency report each open election separately, with its own live count, final result and result sheet.
        </p>
      </div>
      <Alert>
        Registered voters is one number per unit, shared by all three elections. Closing an election hides it from agents and from the dashboards; figures already sent are kept and come back if you reopen it.
      </Alert>
      <ElectionsForm elections={elections} canEdit={admin.role === "ADMIN"} />
    </div>
  );
}
