import { currentAdmin, currentAgent } from "@/lib/auth";
import { isFor, subscribe, type Listener } from "@/lib/realtime";

export const dynamic = "force-dynamic";

/**
 * Live notifications as Server-Sent Events. ?app=field for agents,
 * ?app=monitor for the back office; each only gets events meant for them.
 */
export async function GET(req: Request) {
  const app = new URL(req.url).searchParams.get("app");
  let listener: Listener | null = null;
  if (app === "field") {
    const a = await currentAgent();
    if (a) listener = { kind: "agent", id: a.id, wardId: a.pollingUnit?.wardId ?? null, pollingUnitId: a.pollingUnitId };
  } else if (app === "monitor") {
    const a = await currentAdmin();
    if (a) listener = { kind: "admin", id: a.id };
  }
  if (!listener) return new Response("Unauthorized", { status: 401 });
  const me = listener;

  const enc = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream({
    start(ctrl) {
      const send = (chunk: string) => {
        try {
          ctrl.enqueue(enc.encode(chunk));
        } catch {
          stop();
        }
      };
      // Reconnect after 3 s if the line drops; the browser does this by itself.
      send(`retry: 3000\nevent: ready\ndata: {}\n\n`);
      const off = subscribe((e) => {
        if (isFor(e, me)) send(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`);
      });
      // Keeps Railway's proxy and mobile networks from closing an idle line.
      const ping = setInterval(() => send(`: ping\n\n`), 20_000);
      stop = () => {
        off();
        clearInterval(ping);
        try {
          ctrl.close();
        } catch {}
      };
      req.signal.addEventListener("abort", () => stop());
    },
    cancel() {
      stop();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      // no-transform stops compression from buffering the stream.
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
