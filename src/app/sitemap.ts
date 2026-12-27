import type { MetadataRoute } from "next";
import { index } from "@/lib/curriculum";
import { SITE_URL, sitePaths } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitePaths(index.subjects).map((path) => ({ url: `${SITE_URL}${path}`, lastModified: index.generatedAt }));
}
