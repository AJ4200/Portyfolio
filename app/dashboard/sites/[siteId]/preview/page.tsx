import { notFound } from "next/navigation";
import { PortfolioSite } from "@/components/portfolio-site";
import { requireUser } from "@/lib/auth";
import { portfolioFontClasses } from "@/lib/portfolio-fonts";
import { getOwnedSite } from "@/lib/sites";

export const instant = false;

export const metadata = {
  title: "Draft preview",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function SitePreviewPage({
  params,
}: {
  params: Promise<{ siteId: string }>;
}) {
  const user = await requireUser();
  const { siteId } = await params;
  const site = await getOwnedSite(user.id, siteId);
  if (!site) notFound();

  return (
    <PortfolioSite
      site={site}
      ownerName={user.name}
      fontClassName={portfolioFontClasses[site.font]}
    />
  );
}
