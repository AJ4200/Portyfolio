import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PortfolioSite } from "@/components/portfolio-site";
import { getPublishedSite } from "@/lib/sites";
import { portfolioFontClasses } from "@/lib/portfolio-fonts";

export const instant = false;

type PublicSitePageProps = {
  params: Promise<{
    username: string;
    siteSlug: string;
  }>;
};

export async function generateMetadata({
  params,
}: PublicSitePageProps): Promise<Metadata> {
  const { username, siteSlug } = await params;
  const result = await getPublishedSite(username, siteSlug);
  if (!result) return { title: "Site not found" };
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const publicUrl = new URL(
    `/${result.username}/${result.site.slug}`,
    appUrl,
  ).toString();
  const title =
    result.site.content.seoTitle ||
    `${result.site.title} — ${result.ownerName}`;
  const description =
    result.site.content.seoDescription ||
    result.site.description ||
    result.site.content.bio;
  const images = result.site.content.socialImageUrl
    ? [result.site.content.socialImageUrl]
    : undefined;

  return {
    title,
    description,
    alternates: {
      canonical: publicUrl,
    },
    openGraph: {
      title,
      description,
      url: publicUrl,
      type: "website",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function PublicSitePage({ params }: PublicSitePageProps) {
  const { username, siteSlug } = await params;
  const result = await getPublishedSite(username, siteSlug);
  if (!result) notFound();

  return (
    <PortfolioSite
      site={result.site}
      ownerName={result.ownerName}
      fontClassName={portfolioFontClasses[result.site.font]}
    />
  );
}
