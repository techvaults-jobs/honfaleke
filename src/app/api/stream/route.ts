import { currentAdminSession, currentAgentSession } from "@/lib/auth";
import { isFor, markOnline, subscribe, type Listener } from "@/lib/realtime";
import { fieldIsOpen } from "@/lib/security";

export const dynamic = "force-dynamic";

/**
 * Live notifications as Server-Sent Events. ?app=field for agents,
 * ?app=monitor for the back office; each only gets events meant for them.
 * A connection also marks its session as online for the security page.
 */
export async function GET(req: Request) {
  const app = new URL(req.url).searchParams.get("app");
  let listener: Listener | null = null;
  if (app === "field") {
    const s = await currentAgentSession();
    if (s) listener = { kind: "agent", id: s.agent.id, sessionId: s.sessionId, wardId: s.agent.pollingUnit?.wardId ?? null, pollingUnitId: s.agent.pollingUnitId };
  } else if (app === "monitor") {
    const s = await currentAdminSession();
    if (s) listener = { kind: "admin", id: s.admin.id, sessionId: s.sessionId };
  }
  if (!listener) return new Response("Unauthorized", { status: 401 });
  const me = listener;

  const enc = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream({
    start(ctrl) {
      let closed = false;
      const send = (chunk: string) => {
        try {
          ctrl.enqueue(enc.encode(chunk));
        } catch {
          stop();
        }
      };
      // The device's own session ended (signed in elsewhere, blocked, access
      // closed): tell it why and hang up so it stops reconnecting as itself.
      const signOut = (reason: string) => {
        send(`event: signedout\ndata: ${JSON.stringify({ reason })}\n\n`);
        stop();
      };
      // Reconnect after 3 s if the line drops; the browser does this by itself.
      send(`retry: 3000\nevent: ready\ndata: {}\n\n`);
      markOnline(me.sessionId, 1);
      const off = subscribe((e) => {
        if (!isFor(e, me)) return;
        if (e.type === "session" && e.sessionId === me.sessionId) return signOut(e.reason);
        if (e.type === "access" && !e.open && me.kind === "agent") return signOut("Agent reporting has been closed by the situation room.");
        send(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`);
      });
      // Keeps Railway's proxy and mobile networks from closing an idle line,
      // and closes agent lines once access closes on a schedule.
      const ping = setInterval(async () => {
        if (me.kind === "agent" && !(await fieldIsOpen())) return signOut("Agent reporting has closed.");
        send(`: ping\n\n`);
      }, 20_000);
      stop = () => {
        if (closed) return;
        closed = true;
        off();
        clearInterval(ping);
        markOnline(me.sessionId, -1);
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
