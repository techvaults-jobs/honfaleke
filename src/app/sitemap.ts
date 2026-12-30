import type { MetadataRoute } from "next";

const SITE = process.env.SITE_URL ?? "https://honfaleke.com";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/about", "/record", "/legislation", "/constituency", "/news", "/election-2027"].map((p) => ({ url: `${SITE}${p}`, changeFrequency: "weekly", priority: p ? 0.7 : 1 }));
}
