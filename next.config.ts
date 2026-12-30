import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    serverActions: { bodySizeLimit: "12mb" },
  },
  async headers() {
    const secure = [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ];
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
