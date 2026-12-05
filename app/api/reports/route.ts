import { NextResponse } from "next/server";
import { ensureDatabase, getDatabase } from "@/lib/db";
import { rateLimit, requestFingerprint } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const reporterHash = requestFingerprint(request);
  const bucket = await rateLimit(`report:${reporterHash}`, 5, 24 * 3600);
  if (!bucket.allowed) {
    return NextResponse.json(
      { error: "Too many reports from this network. Try again tomorrow." },
      { status: 429 },
    );
  }
  const body = (await request.json()) as {
    siteId?: string;
    reason?: string;
    details?: string;
  };
  const allowedReasons = new Set([
    "abuse",
    "copyright",
    "impersonation",
    "spam",
    "other",
  ]);
  if (
    !body.siteId ||
    !allowedReasons.has(body.reason ?? "") ||
    (body.details?.length ?? 0) > 1200
  ) {
    return NextResponse.json({ error: "Complete the report." }, { status: 400 });
  }
  await ensureDatabase();
  const sql = getDatabase();
  const reports = await sql`
    INSERT INTO portyfolio_site_reports (
      site_id,
      reason,
      details,
      reporter_hash
    )
    SELECT id, ${body.reason}, ${body.details ?? ""}, ${reporterHash}
    FROM portyfolio_sites
    WHERE id = ${body.siteId}::uuid AND is_published = TRUE
    RETURNING id
  `;
  if (!reports.length) {
    return NextResponse.json({ error: "Site is not public." }, { status: 404 });
  }
  return NextResponse.json({ sent: true });
}
