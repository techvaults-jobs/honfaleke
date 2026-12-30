// One deployment serves two subdomains. The proxy rewrites
// field.<domain>/x to /field/x and monitoring.<domain>/x to /monitor/x, and
// tells the page which prefix the browser sees in the x-base header, so
// links stay short on the real subdomains and still work on the Railway URL
// or localhost (where both apps live under /field and /monitor).
import { headers } from "next/headers";

export type App = "field" | "monitor";

export const APP_PREFIX: Record<App, string> = { field: "/field", monitor: "/monitor" };

export function appForHost(host: string | null): App | null {
  const h = (host ?? "").split(":")[0].toLowerCase();
  if (h && h === process.env.FIELD_HOST?.toLowerCase()) return "field";
  if (h && h === process.env.MONITOR_HOST?.toLowerCase()) return "monitor";
  return null;
}

/** Browser-visible base for an app on the current request: "" or "/field". */
export async function getBase(app: App): Promise<string> {
  const h = await headers();
  return appForHost(h.get("host")) === app ? "" : APP_PREFIX[app];
}

/** Address agents should open, for the PIN message. */
export async function fieldUrl(): Promise<string> {
  if (process.env.FIELD_HOST) return `https://${process.env.FIELD_HOST}`;
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${h.get("host")}/field`;
}
