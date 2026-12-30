import type { MetadataRoute } from "next";

const SITE = process.env.SITE_URL ?? "https://honfaleke.com";

// The public website is open to search engines; the field and monitoring
// apps are private tools.
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/field", "/monitor", "/api/"] }], sitemap: `${SITE}/sitemap.xml` };
}
