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

  return {
    title: `${result.site.title} — ${result.ownerName}`,
    description: result.site.description || result.site.content.bio,
    openGraph: {
      title: result.site.title,
      description: result.site.description || result.site.content.bio,
      type: "website",
      images: result.site.content.profileImageUrl
        ? [result.site.content.profileImageUrl]
        : [],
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
