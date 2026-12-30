/** Normalises Nigerian numbers to 11-digit local form (08031234567). */
export function normalisePhone(input: string): string | null {
  let d = input.replace(/[^\d+]/g, "");
  if (d.startsWith("+234")) d = "0" + d.slice(4);
  else if (d.startsWith("234") && d.length === 13) d = "0" + d.slice(3);
  return /^0[789][01]\d{8}$/.test(d) ? d : null;
}
