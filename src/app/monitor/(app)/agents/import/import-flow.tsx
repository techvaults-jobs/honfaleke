"use client";

import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, MessageCircle, RefreshCw, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import type { CheckedRow, ImportResult, ImportRow } from "@/lib/agent-import";
import { previewAgentImport, runAgentImport } from "../../../actions";

/** Splits CSV (comma or semicolon) or tab-separated text pasted from Excel. */
function parseTable(text: string): string[][] {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const sep = lines[0].includes("\t") ? "\t" : lines[0].split(";").length > lines[0].split(",").length ? ";" : ",";
  return lines.map((line) => {
    const out: string[] = [];
    let cur = "", quoted = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (quoted) {
        if (c === '"' && line[i + 1] === '"') (cur += '"'), i++;
        else if (c === '"') quoted = false;
        else cur += c;
      } else if (c === '"') quoted = true;
      else if (c === sep) out.push(cur), (cur = "");
      else cur += c;
    }
    out.push(cur);
    return out.map((v) => v.trim());
  });
}

/** Finds name / phone / unit columns from a header row, or assumes that order. */
function toRows(table: string[][]): ImportRow[] {
  if (!table.length) return [];
  const head = table[0].map((h) => h.toLowerCase());
  const find = (...keys: string[]) => head.findIndex((h) => keys.some((k) => h.includes(k)));
  const hasHeader = find("name", "phone", "mobile", "unit") !== -1;
  const iName = hasHeader ? find("name") : 0;
  const iPhone = hasHeader ? find("phone", "mobile", "tel", "whatsapp") : 1;
  const iWard = hasHeader ? head.findIndex((h) => h.includes("ward")) : -1;
  const iUnit = hasHeader ? head.findIndex((h) => (h.includes("unit") || h === "pu" || h.includes("pu code")) && !h.includes("name")) : 2;
  return table.slice(hasHeader ? 1 : 0).map((r, i) => {
    const unitCell = iUnit >= 0 ? (r[iUnit] ?? "") : "";
    const ward = iWard >= 0 ? (r[iWard] ?? "").trim() : "";
    return {
      line: i + (hasHeader ? 2 : 1),
      name: iName >= 0 ? (r[iName] ?? "") : "",
      phone: iPhone >= 0 ? (r[iPhone] ?? "") : "",
      unit: ward && unitCell && !unitCell.includes("/") ? `${ward}/${unitCell}` : unitCell,
    };
  });
}

function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
const csvCell = (v: string) => `"${(/^[=+\-@]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"`;

const TEMPLATE = "Name,Phone,Polling unit\nAdebayo Musa,08031234567,RA01/011\nChioma Okeke,+2348091234567,RA06/003\n";

function message(r: ImportResult, fieldUrl: string) {
  return `Hello ${r.name}, you are a Faleke 2027 polling unit agent (${r.unitLabel}).\n\nOpen ${fieldUrl}\nPhone: ${r.phone}\nPIN: ${r.pin}\n\nKeep this PIN private.`;
}

export function ImportFlow({ fieldUrl }: { fieldUrl: string }) {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [checked, setChecked] = useState<CheckedRow[] | null>(null);
  const [updateExisting, setUpdateExisting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<{ results: ImportResult[]; skipped: number } | null>(null);

  async function check(source: string) {
    const parsed = toRows(parseTable(source));
    if (!parsed.length) return toast.error("No rows found. Use the template: Name, Phone, Polling unit.");
    setBusy(true);
    const res = await previewAgentImport(parsed);
    setBusy(false);
    if (res.error) return toast.error(res.error);
    setRows(parsed);
    setChecked(res.rows!);
  }

  async function onFile(f: File | undefined) {
    if (!f) return;
    if (/\.xlsx?$/i.test(f.name)) return toast.error("Save the sheet as CSV first (File → Save as → CSV), or copy the cells and paste them below.");
    setFileName(f.name);
    const t = await f.text();
    setText(t);
    check(t);
  }

  async function runIt() {
    setBusy(true);
    const res = await runAgentImport(rows, updateExisting);
    setBusy(false);
    if (res.error) return toast.error(res.error);
    setResults({ results: res.results!, skipped: res.skipped! });
    toast.success(`${res.results!.length} agents ready. Download the PINs now — they are not shown again.`);
  }

  function reset() {
    setText(""); setFileName(null); setRows([]); setChecked(null); setResults(null); setUpdateExisting(false);
  }

  if (results) {
    const csv = ["Name,Phone,Polling unit,PIN,Action,WhatsApp link"]
      .concat(results.results.map((r) => [r.name, r.phone, r.unitLabel, r.pin, r.action, `https://wa.me/234${r.phone.slice(1)}?text=${encodeURIComponent(message(r, fieldUrl))}`].map(csvCell).join(",")))
      .join("\r\n");
    return (
      <div className="space-y-4">
        <Alert tone="warning">
          These PINs are shown <b>only now</b>. Download the file and keep it safe, or send each agent their PIN on WhatsApp from this list.
        </Alert>
        <Card>
          <CardHeader
            title={<span className="inline-flex items-center gap-2"><CheckCircle2 className="size-5 text-success" /> {results.results.length} agents imported</span>}
            description={results.skipped ? `${results.skipped} rows skipped (errors, or existing agents left unchanged).` : undefined}
            action={
              <div className="flex gap-2">
                <Button size="sm" onClick={() => download(`faleke-agent-pins-${new Date().toISOString().slice(0, 10)}.csv`, csv)}><Download className="size-4" /> Download PINs</Button>
                <Button size="sm" variant="outline" onClick={reset}>Import more</Button>
              </div>
            }
          />
          <div className="max-h-[60vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-muted text-left text-xs text-muted-foreground uppercase">
                <tr><th className="px-4 py-2">Agent</th><th className="px-3 py-2">Unit</th><th className="px-3 py-2">PIN</th><th className="px-3 py-2"></th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {results.results.map((r) => (
                  <tr key={r.phone}>
                    <td className="px-4 py-2"><p className="font-medium">{r.name}</p><p className="text-xs text-muted-foreground">{r.phone}{r.action === "updated" && " · updated"}</p></td>
                    <td className="px-3 py-2 text-xs">{r.unitLabel}</td>
                    <td className="px-3 py-2 font-mono font-bold tracking-widest">{r.pin}</td>
                    <td className="px-3 py-2 text-right">
                      <a href={`https://wa.me/234${r.phone.slice(1)}?text=${encodeURIComponent(message(r, fieldUrl))}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                        <MessageCircle className="size-3.5" /> WhatsApp
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  }

  if (checked) {
    const counts = { new: 0, update: 0, error: 0 };
    checked.forEach((r) => counts[r.status]++);
    const willImport = counts.new + (updateExisting ? counts.update : 0);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {[
            ["New agents", counts.new, "text-success"],
            ["Already registered", counts.update, "text-warning"],
            ["Need fixing", counts.error, "text-danger"],
          ].map(([l, n, c]) => (
            <Card key={l as string} className="p-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase">{l}</p>
              <p className={`mt-1 text-2xl font-bold tabular-nums ${c}`}>{n}</p>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader title={fileName ?? "Pasted rows"} description={`${checked.length} rows checked`} action={<Button size="sm" variant="outline" onClick={reset}><RefreshCw className="size-4" /> Start again</Button>} />
          <div className="max-h-[50vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-muted text-left text-xs text-muted-foreground uppercase">
                <tr><th className="px-4 py-2">Row</th><th className="px-3 py-2">Name</th><th className="px-3 py-2">Phone</th><th className="px-3 py-2">Polling unit</th><th className="px-3 py-2">Check</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {checked.map((r) => (
                  <tr key={r.line} className={r.status === "error" ? "bg-danger-soft/60" : ""}>
                    <td className="px-4 py-2 text-muted-foreground tabular-nums">{r.line}</td>
                    <td className="px-3 py-2">{r.name || "—"}</td>
                    <td className="px-3 py-2 tabular-nums">{r.phoneNorm ?? r.phone}</td>
                    <td className="px-3 py-2 text-xs">{r.unitLabel ?? r.unit}</td>
                    <td className="px-3 py-2">
                      {r.status === "new" && <Badge tone="success">New</Badge>}
                      {r.status === "update" && <Badge tone="warning">Exists</Badge>}
                      {r.status === "error" && <span className="inline-flex items-start gap-1 text-xs font-medium text-danger"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {r.message}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        {counts.update > 0 && (
          <label className="card flex items-start gap-3 p-4 text-sm">
            <input type="checkbox" checked={updateExisting} onChange={(e) => setUpdateExisting(e.target.checked)} className="mt-0.5 size-5 accent-primary" />
            <span>
              <b>Also update the {counts.update} already registered</b>: move them to the unit in this file and give them a new PIN. Their old PIN stops working.
            </span>
          </label>
        )}
        {counts.error > 0 && <p className="text-sm text-muted-foreground">Rows that need fixing are skipped. Fix them in the sheet and import again later.</p>}
        <Button size="lg" disabled={busy || willImport === 0} onClick={runIt}>
          {busy ? "Importing…" : `Import ${willImport} agent${willImport === 1 ? "" : "s"}`}
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <Card className="p-5">
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files[0]); }}
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-input bg-muted/50 p-8 text-center transition-colors hover:border-primary/50 hover:bg-primary-soft/40"
        >
          <span className="grid size-12 place-items-center rounded-xl bg-primary text-gold-500"><Upload className="size-6" /></span>
          <span className="font-semibold">Drop a CSV file here, or tap to choose</span>
          <span className="text-xs text-muted-foreground">Up to 1,000 agents per file</span>
          <input type="file" accept=".csv,text/csv,.txt,.xlsx,.xls" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" /> or paste from Excel / Google Sheets <span className="h-px flex-1 bg-border" /></div>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} placeholder={"Name\tPhone\tPolling unit\nAdebayo Musa\t08031234567\tRA01/011"} className="font-mono text-xs" />
        <Button className="mt-3" disabled={!text.trim() || busy} onClick={() => check(text)}>{busy ? "Checking…" : "Check rows"}</Button>
      </Card>
      <Card className="p-5 text-sm">
        <p className="flex items-center gap-2 font-semibold"><FileSpreadsheet className="size-4 text-primary" /> What the sheet needs</p>
        <ul className="mt-3 space-y-2 text-muted-foreground">
          <li><b className="text-foreground">Name</b>: the agent&apos;s full name</li>
          <li><b className="text-foreground">Phone</b>: 0803…, 234803… or +234803… all work</li>
          <li><b className="text-foreground">Polling unit</b>: ward/unit, e.g. <code className="rounded bg-muted px-1">RA01/011</code>. Or two columns, <i>Ward</i> and <i>Unit</i>. Leave blank to assign later.</li>
        </ul>
        <p className="mt-3 text-muted-foreground">Nothing is saved until you check the rows and press Import.</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => download("faleke-agents-template.csv", TEMPLATE)}><Download className="size-4" /> Download template</Button>
      </Card>
    </div>
  );
}
