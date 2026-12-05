import { ensureDatabase, getDatabase } from "@/lib/db";
import { defaultSiteContent, normalizeSite } from "@/lib/site";
import type { SiteRecord } from "@/lib/types";

export async function listSites(userId: string) {
  await ensureDatabase();
  const sql = getDatabase();
  const rows = await sql`
    SELECT *
    FROM portyfolio_sites
    WHERE user_id = ${userId}::uuid
    ORDER BY updated_at DESC
  `;

  return rows.map((row) =>
    normalizeSite(row as Record<string, unknown>),
  );
}

export async function getOwnedSite(userId: string, siteId: string) {
  await ensureDatabase();
  const sql = getDatabase();
  const rows = await sql`
    SELECT *
    FROM portyfolio_sites
    WHERE id = ${siteId}::uuid AND user_id = ${userId}::uuid
    LIMIT 1
  `;

  return rows[0]
    ? normalizeSite(rows[0] as Record<string, unknown>)
    : null;
}

export async function createSite(
  userId: string,
  userName: string,
  slug: string,
  title: string,
) {
  await ensureDatabase();
  const sql = getDatabase();
  const content = JSON.stringify(defaultSiteContent(userName));
  const rows = await sql`
    INSERT INTO portyfolio_sites (
      user_id,
      slug,
      title,
      description,
      content
    )
    VALUES (
      ${userId}::uuid,
      ${slug},
      ${title},
      ${"A new Portyfolio site"},
      ${content}::jsonb
    )
    RETURNING *
  `;

  return normalizeSite(rows[0] as Record<string, unknown>);
}

export async function getPublishedSite(username: string, siteSlug: string) {
  await ensureDatabase();
  const sql = getDatabase();
  const rows = await sql`
    SELECT
      s.*,
      u.name AS owner_name,
      u.username AS owner_username
    FROM portyfolio_sites s
    JOIN portyfolio_users u ON u.id = s.user_id
    WHERE lower(u.username) = ${username.toLowerCase()}
      AND s.slug = ${siteSlug}
      AND s.is_published = TRUE
    LIMIT 1
  `;
  const row = rows[0] as Record<string, unknown> | undefined;
  if (!row) return null;

  return {
    site: normalizeSite(row, String(row.owner_name)),
    ownerName: String(row.owner_name),
    username: String(row.owner_username),
  };
}

export async function deleteSite(
  userId: string,
  siteId: string,
): Promise<void> {
  await ensureDatabase();
  const sql = getDatabase();
  await sql`
    DELETE FROM portyfolio_sites
    WHERE id = ${siteId}::uuid AND user_id = ${userId}::uuid
  `;
}

export async function countPublishedSites(userId: string) {
  const sites = await listSites(userId);
  return sites.filter((site: SiteRecord) => site.isPublished).length;
}

export async function listPublishedPortfolioUrls() {
  await ensureDatabase();
  const sql = getDatabase();
  const rows = await sql`
    SELECT u.username, s.slug, s.updated_at
    FROM portyfolio_sites s
    JOIN portyfolio_users u ON u.id = s.user_id
    WHERE s.is_published = TRUE
    ORDER BY s.updated_at DESC
  `;
  return rows.map((row) => ({
    username: String(row.username),
    slug: String(row.slug),
    updatedAt: new Date(String(row.updated_at)),
  }));
}

export async function getAnalyticsSummary(userId: string) {
  await ensureDatabase();
  const sql = getDatabase();
  const [sites, referrers, devices] = await Promise.all([
    sql`
      SELECT
        s.id,
        s.title,
        s.slug,
        COUNT(e.id)::int AS visits
      FROM portyfolio_sites s
      LEFT JOIN portyfolio_analytics_events e
        ON e.site_id = s.id
        AND e.visitor_day >= CURRENT_DATE - INTERVAL '29 days'
      WHERE s.user_id = ${userId}::uuid
      GROUP BY s.id, s.title, s.slug
      ORDER BY visits DESC
    `,
    sql`
      SELECT COALESCE(e.referrer_host, 'Direct / unknown') AS source, COUNT(*)::int AS visits
      FROM portyfolio_analytics_events e
      JOIN portyfolio_sites s ON s.id = e.site_id
      WHERE s.user_id = ${userId}::uuid
        AND e.visitor_day >= CURRENT_DATE - INTERVAL '29 days'
      GROUP BY source
      ORDER BY visits DESC
      LIMIT 8
    `,
    sql`
      SELECT e.device, COUNT(*)::int AS visits
      FROM portyfolio_analytics_events e
      JOIN portyfolio_sites s ON s.id = e.site_id
      WHERE s.user_id = ${userId}::uuid
        AND e.visitor_day >= CURRENT_DATE - INTERVAL '29 days'
      GROUP BY e.device
      ORDER BY visits DESC
    `,
  ]);
  return {
    sites: sites.map((site) => ({
      id: String(site.id),
      title: String(site.title),
      slug: String(site.slug),
      visits: Number(site.visits),
    })),
    referrers: referrers.map((source) => ({
      source: String(source.source),
      visits: Number(source.visits),
    })),
    devices: devices.map((device) => ({
      device: String(device.device),
      visits: Number(device.visits),
    })),
  };
}
