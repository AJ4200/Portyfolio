import { notFound } from "next/navigation";
import { SiteEditor } from "./site-editor";
import { requireUser } from "@/lib/auth";
import { getOwnedSite, listSites } from "@/lib/sites";
import { portfolioFontClasses } from "@/lib/portfolio-fonts";

export const instant = false;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ siteId: string }>;
}) {
  const user = await requireUser();
  const { siteId } = await params;
  if (!uuidPattern.test(siteId)) return { title: "Edit site" };
  const site = await getOwnedSite(user.id, siteId);
  return { title: site ? `Edit ${site.title}` : "Edit site" };
}

export default async function SiteEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ onboarding?: string }>;
}) {
  const user = await requireUser();
  const { siteId } = await params;
  if (!uuidPattern.test(siteId)) notFound();

  const site = await getOwnedSite(user.id, siteId);
  if (!site) notFound();
  const ownedSites = await listSites(user.id);

  const { onboarding } = await searchParams;
  return (
    <SiteEditor
      site={site}
      username={user.username}
      onboarding={onboarding === "1"}
      fontClasses={portfolioFontClasses}
      ownedSites={ownedSites}
    />
  );
}
