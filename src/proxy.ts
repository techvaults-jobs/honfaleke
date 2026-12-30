import { NextResponse, type NextRequest } from "next/server";

// field.<domain>/x -> /field/x, monitoring.<domain>/x -> /monitor/x. On any
// other host (Railway URL, localhost) both apps are reachable by prefix.
export function proxy(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  const { pathname } = req.nextUrl;

  // Links pasted into WhatsApp or SMS often pick up the punctuation after
  // them ("…/field):" or "…/field."), which phones then open as a 404.
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {}
  const clean = decoded.replace(/[)\]}>:;.,!?'"*]+$/, "");
  if (clean !== decoded) {
    const url = req.nextUrl.clone();
    url.pathname = clean || "/";
    return NextResponse.redirect(url, 308);
  }

  const apps = [
    { host: process.env.FIELD_HOST?.toLowerCase(), prefix: "/field", other: "/monitor" },
    { host: process.env.MONITOR_HOST?.toLowerCase(), prefix: "/monitor", other: "/field" },
  ];
  const app = apps.find((a) => a.host && a.host === host);
  if (!app) return NextResponse.next();

  // Each subdomain only exposes its own app.
  if (pathname === app.other || pathname.startsWith(app.other + "/")) {
    return new NextResponse("Not found", { status: 404 });
  }
  if (pathname === app.prefix || pathname.startsWith(app.prefix + "/")) {
    return NextResponse.next();
  }
  const url = req.nextUrl.clone();
  url.pathname = app.prefix + (pathname === "/" ? "" : pathname);
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!api/|_next/|robots.txt|sitemap.xml|favicon.ico|icon.png|apple-icon.png|images/|icons/|sw.js|manifest.webmanifest).*)"],
};
