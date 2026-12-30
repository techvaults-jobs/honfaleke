import { prisma } from "@/lib/db";

export const UNIT_LIST_ID = "polling-units";

/** One shared list of every unit for typeahead inputs on the page. */
export async function UnitDatalist() {
  const units = await prisma.pollingUnit.findMany({
    orderBy: [{ ward: { code: "asc" } }, { code: "asc" }],
    select: { code: true, name: true, ward: { select: { code: true } }, _count: { select: { agents: { where: { status: "ACTIVE" } } } } },
  });
  return (
    <datalist id={UNIT_LIST_ID}>
      {units.map((u) => (
        <option key={`${u.ward.code}/${u.code}`} value={`${u.ward.code}/${u.code} — ${u.name}${u._count.agents ? "" : " (no agent)"}`} />
      ))}
    </datalist>
  );
}
