import type { MetadataRoute } from "next";
import { listPublishedPortfolioUrls } from "@/lib/sites";

export const instant = false;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const portfolios = await listPublishedPortfolioUrls();
  return [
    {
      url: appUrl,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...["eula", "privacy", "cookies", "cache"].map((path) => ({
      url: `${appUrl}/${path}`,
      changeFrequency: "monthly" as const,
      priority: 0.3,
    })),
    ...portfolios.map((portfolio) => ({
      url: `${appUrl}/${portfolio.username}/${portfolio.slug}`,
      lastModified: portfolio.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
