import type { MetadataRoute } from "next";
import { getTours } from "@/lib/content";
import { absolute } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const tours = await getTours();
  const now = new Date();
  return [
    { url: absolute("/"), lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: absolute("/tours"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    ...tours.map((t) => ({ url: absolute(`/tours/${t.slug}`), lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: absolute("/about"), lastModified: now, changeFrequency: "yearly", priority: 0.7 },
    { url: absolute("/group"), lastModified: now, changeFrequency: "yearly", priority: 0.5 },
    { url: absolute("/contact"), lastModified: now, changeFrequency: "yearly", priority: 0.7 },
    { url: absolute("/plan-your-trip"), lastModified: now, changeFrequency: "yearly", priority: 0.7 },
    { url: absolute("/privacy"), lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: absolute("/terms"), lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];
}
