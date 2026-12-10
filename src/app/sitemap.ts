import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.SITE_URL ?? "http://localhost:3000";
  return ["", "/menu", "/booking", "/contacts"].map((p) => ({ url: `${base}${p}`, changeFrequency: p === "/menu" ? "weekly" : "monthly", priority: p === "" ? 1 : 0.8 }));
}
