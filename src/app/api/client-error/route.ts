import { rateLimited } from "@/lib/ratelimit";

/** Errors shown on the browser error screen, written to the server log so they can be traced. */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (rateLimited(`client-error:${ip}`, 20, 15 * 60_000)) return new Response(null, { status: 204 });
  const body = await req.json().catch(() => ({}));
  const field = (k: string) => String(body?.[k] ?? "").slice(0, 300);
  console.error(`[client-error] ${field("url")} v=${field("version")} digest=${field("digest")} ${field("message")}`);
  return new Response(null, { status: 204 });
}
