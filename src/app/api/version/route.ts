export const dynamic = "force-dynamic";

/** The version this server is running, so an open page can tell it is outdated. */
export function GET() {
  return Response.json({ version: process.env.APP_VERSION }, { headers: { "Cache-Control": "no-store" } });
}
