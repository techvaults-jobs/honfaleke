import { prisma } from "./db";
import { normalisePhone } from "./phone";
import { generatePin, hashPin } from "./pin";

export const MAX_IMPORT_ROWS = 1000;

export type ImportRow = { line: number; name: string; phone: string; unit: string };

export type CheckedRow = ImportRow & {
  status: "new" | "update" | "error";
  message?: string;
  phoneNorm?: string;
  unitId?: string | null;
  unitLabel?: string;
};

/** "RA01/11", "ra01 / 011 — name" -> "RA01/011" */
export function unitKey(ref: string): string | null {
  const m = ref.trim().match(/^([A-Za-z]{2})\s*0?(\d{1,2})\s*\/\s*(\d{1,3})/);
  return m ? `${m[1].toUpperCase()}${m[2].padStart(2, "0")}/${m[3].padStart(3, "0")}` : null;
}

async function unitIndex() {
  const units = await prisma.pollingUnit.findMany({ select: { id: true, code: true, name: true, ward: { select: { code: true } } } });
  return new Map(units.map((u) => [`${u.ward.code}/${u.code}`, { id: u.id, label: `${u.ward.code}/${u.code} ${u.name}` }]));
}

/** Checks every row against the rules and the database. Never trusts the client's check. */
export async function checkImport(rows: ImportRow[]): Promise<CheckedRow[]> {
  const [units, existing] = await Promise.all([
    unitIndex(),
    prisma.agent.findMany({ select: { phone: true } }).then((a) => new Set(a.map((x) => x.phone))),
  ]);
  const seen = new Set<string>();
  return rows.map((r) => {
    const name = r.name.trim().replace(/\s+/g, " ").slice(0, 120);
    const phoneNorm = normalisePhone(r.phone);
    const err = (message: string): CheckedRow => ({ ...r, name, status: "error", message });
    if (name.length < 3) return err("Name is missing or too short");
    if (!phoneNorm) return err("Phone is not a valid Nigerian number");
    if (seen.has(phoneNorm)) return err("Same phone appears earlier in the file");
    seen.add(phoneNorm);
    let unitId: string | null = null;
    let unitLabel = "No unit yet";
    if (r.unit.trim()) {
      const key = unitKey(r.unit);
      const unit = key ? units.get(key) : undefined;
      if (!unit) return err(`Unknown polling unit "${r.unit.trim()}" (use ward/unit, e.g. RA01/011)`);
      unitId = unit.id;
      unitLabel = unit.label;
    }
    return { ...r, name, phoneNorm, unitId, unitLabel, status: existing.has(phoneNorm) ? "update" : "new" };
  });
}

export type ImportResult = { name: string; phone: string; unitLabel: string; pin: string; action: "created" | "updated" };

/**
 * Creates the new agents and, if asked, moves existing ones to the unit in the
 * file with a fresh PIN. Rows with errors are skipped. All or nothing.
 */
export async function runImport(rows: ImportRow[], updateExisting: boolean): Promise<{ results: ImportResult[]; skipped: number }> {
  const checked = await checkImport(rows);
  const todo = checked.filter((r) => r.status === "new" || (r.status === "update" && updateExisting));
  const withPins: (CheckedRow & { pin: string; pinHash: string })[] = [];
  for (let i = 0; i < todo.length; i += 50) {
    const chunk = todo.slice(i, i + 50);
    withPins.push(
      ...(await Promise.all(
        chunk.map(async (r) => {
          const pin = generatePin();
          return { ...r, pin, pinHash: await hashPin(pin) };
        }),
      )),
    );
  }
  const created = withPins.filter((r) => r.status === "new");
  const updated = withPins.filter((r) => r.status === "update");
  await prisma.$transaction(
    async (tx) => {
      if (created.length)
        await tx.agent.createMany({ data: created.map((r) => ({ name: r.name, phone: r.phoneNorm!, pinHash: r.pinHash, pollingUnitId: r.unitId })) });
      for (const r of updated)
        await tx.agent.update({
          where: { phone: r.phoneNorm! },
          data: { pinHash: r.pinHash, status: "ACTIVE", failedLogins: 0, lockedUntil: null, ...(r.unitId ? { pollingUnitId: r.unitId } : {}) },
        });
    },
    { timeout: 60_000 },
  );
  return {
    results: withPins.map((r) => ({ name: r.name, phone: r.phoneNorm!, unitLabel: r.unitLabel!, pin: r.pin, action: r.status === "new" ? "created" : "updated" })),
    skipped: checked.length - withPins.length,
  };
}
