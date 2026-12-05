import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { themes } from "@/lib/site";
import { getPublishedSite } from "@/lib/sites";

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";
export const alt = "Portfolio share image";
export const instant = false;

export default async function PortfolioOpenGraphImage({
  params,
}: {
  params: Promise<{ username: string; siteSlug: string }>;
}) {
  const { username, siteSlug } = await params;
  const result = await getPublishedSite(username, siteSlug);
  if (!result) notFound();
  const theme =
    themes.find((option) => option.id === result.site.theme) ?? themes[0];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: theme.colors.background,
          color: theme.colors.foreground,
          padding: "72px 80px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 24, opacity: 0.7 }}>
          {result.ownerName} · Portyfolio
        </div>
        <div
          style={{
            display: "flex",
            maxWidth: 900,
            fontSize: 84,
            fontWeight: 700,
            lineHeight: 0.95,
            letterSpacing: "-5px",
          }}
        >
          {result.site.content.seoTitle || result.site.title}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 22,
          }}
        >
          <span>{result.site.content.headline}</span>
          <span
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              background: theme.colors.accent,
            }}
          />
        </div>
      </div>
    ),
    size,
  );
}
