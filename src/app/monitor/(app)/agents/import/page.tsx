import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { fieldUrl, getBase } from "@/lib/hosts";
import { ImportFlow } from "./import-flow";

export const metadata = { title: "Import agents" };

export default async function ImportAgents() {
  await requireAdmin({ write: true });
  const [base, url] = await Promise.all([getBase("monitor"), fieldUrl()]);
  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <Link href={`${base}/agents`} className="text-sm text-primary hover:underline">← Agents</Link>
        <h1 className="mt-1 text-2xl font-bold text-brand-900">Import agents</h1>
        <p className="text-sm text-muted-foreground">Add many agents at once from a spreadsheet. Every agent uses the shared agent PIN; send each one their details on WhatsApp.</p>
      </div>
      <ImportFlow fieldUrl={url} />
    </div>
  );
}
