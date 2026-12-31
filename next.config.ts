import type { NextConfig } from "next";

// Only this site's own files run or load; nothing can frame the app.
// Inline scripts stay allowed because Next.js bootstraps pages with them.
// Applied in production only: development needs eval for hot reload.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "worker-src 'self'",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: CSP }] : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Each Railway build gets its own id, so a page left open from an older
  // build does a full reload on its next navigation instead of failing.
  deploymentId: process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 12) || undefined,
  // Baked into both the server and the browser code; /api/version compares them.
  env: { APP_VERSION: process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 12) || "dev" },
  experimental: {
    serverActions: { bodySizeLimit: "12mb" },
  },
  async headers() {
    const secure = [...SECURITY_HEADERS, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }];
    // The public website is indexed; the agent app, the back office and the
    // API never are, even if a link to them leaks.
    const noindex = { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" };
    return [
      { source: "/:path*", headers: secure },
      ...["/field", "/field/:path*", "/monitor", "/monitor/:path*", "/api/:path*"].map((source) => ({ source, headers: [noindex] })),
    ];
  },
};

export default nextConfig;
