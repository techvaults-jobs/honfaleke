// Faleke Field service worker. Keeps the agent console opening on a weak or
// dead network: pages are network-first with the last good copy as fallback,
// build assets are cache-first (their names change every release). Sends
// (POSTs) are never touched; the console's own outbox handles those.
const VERSION = "v4";
// Next.js pages vary on router headers that a plain reload never sends, so
// pages are stored and looked up by URL alone.
const BY_URL = { ignoreVary: true };
const PAGES = `field-pages-${VERSION}`;
const ASSETS = `field-assets-${VERSION}`;

const ON_MONITOR_HOST = self.location.hostname.startsWith("monitor");
const ON_FIELD_HOST = self.location.hostname.startsWith("field");

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => ![PAGES, ASSETS].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // The back office also registers this worker (for push), but its pages are never cached.
  if (ON_MONITOR_HOST || url.origin !== self.location.origin || url.pathname.startsWith("/monitor") || url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/images/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone(); // clone now, before the page reads the body
              caches.open(ASSETS).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && !res.redirected) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(req.url, copy));
          }
          return res;
        })
        .catch(() => caches.match(req.url, BY_URL).then((hit) => hit || offlinePage())),
    );
  }
});

function offlinePage() {
  return new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0a1c38;color:#fff;font-family:system-ui,sans-serif;text-align:center;padding:24px">
<div><p style="font-size:44px;margin:0">📶</p><h1 style="font-size:20px">No network</h1>
<p style="opacity:.75;max-width:280px">Open the app once with network so it can work offline. Your saved reports stay on this phone.</p>
<button onclick="location.reload()" style="margin-top:12px;background:#f1c40f;border:0;border-radius:12px;padding:12px 20px;font-weight:700;font-size:16px">Try again</button></div>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}

// Push: alerts that arrive when the app is closed or the phone is locked.
// The payload carries the app and a path inside it; on the shared Railway
// address the app lives under /field or /monitor.
function appUrl(app, path) {
  const onOwnHost = app === "field" ? ON_FIELD_HOST : ON_MONITOR_HOST;
  const p = path || "/";
  if (onOwnHost) return p;
  // "/#inbox" under a prefix is "/field#inbox", not "/field/#inbox" (which redirects).
  return `/${app}` + (p.startsWith("/#") || p === "/" ? p.slice(1) : p);
}

self.addEventListener("push", (event) => {
  let m = {};
  try {
    m = event.data ? event.data.json() : {};
  } catch {
    m = { title: "Faleke 2027", body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(m.title || "Faleke 2027", {
      body: m.body || "",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: m.tag,
      renotify: !!m.tag,
      requireInteraction: !!m.urgent,
      vibrate: m.urgent ? [300, 120, 300, 120, 300] : [150],
      data: { url: appUrl(m.app || "field", m.path) },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if (w.url.split("#")[0] === target.split("#")[0] && "focus" in w) {
          w.navigate(target).catch(() => {});
          return w.focus();
        }
      }
      return self.clients.openWindow(target);
    }),
  );
});
