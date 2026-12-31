import { rateLimited } from "@/lib/ratelimit";

/** Errors shown on the browser error screen, written to the server log so they can be traced. */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (rateLimited(`client-error:${ip}`, 20, 15 * 60_000)) return new Response(null, { status: 204 });
  if (Number(req.headers.get("content-length") ?? 0) > 4096) return new Response(null, { status: 413 });
  const raw = (await req.text().catch(() => "")).slice(0, 4096);
  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse(raw);
  } catch {}
  // Single line, no control characters: what reaches the log cannot fake other log lines.
  const field = (k: string) => String(body?.[k] ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").slice(0, 300);
  console.error(`[client-error] ${field("url")} v=${field("version")} digest=${field("digest")} ${field("message")}`);
  return new Response(null, { status: 204 });
}
