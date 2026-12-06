import type { MetadataRoute } from "next";
import { listDocs } from "@/lib/docs";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://poof.fun";

const STATIC_ROUTES = [
  "/discover/trending",
  "/discover/new",
  "/discover/mainstream",
  "/launch/create",
  "/launch/mine",
  "/portfolio/holdings",
  "/terms",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const docs = listDocs().map((d) => (d.slug === "token-families" ? "/docs" : `/docs/${d.slug}`));
  return [...STATIC_ROUTES, ...docs].map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: new Date(),
  }));
}
