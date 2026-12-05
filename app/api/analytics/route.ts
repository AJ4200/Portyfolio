import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { ensureDatabase, getDatabase } from "@/lib/db";
import { rateLimit, requestFingerprint } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const bucket = await rateLimit(
    `analytics:${requestFingerprint(request)}`,
    120,
    60,
  );
  if (!bucket.allowed) return NextResponse.json({ recorded: false }, { status: 429 });
  const userAgent = request.headers.get("user-agent") ?? "";
  if (/bot|crawler|spider|preview/i.test(userAgent)) {
    return NextResponse.json({ recorded: false });
  }

  const body = (await request.json()) as {
    siteId?: string;
    visitorId?: string;
    referrer?: string;
    device?: string;
  };
  if (
    !body.siteId ||
    !body.visitorId ||
    body.visitorId.length < 12 ||
    body.visitorId.length > 100
  ) {
    return NextResponse.json(
      { error: "Invalid analytics event." },
      { status: 400 },
    );
  }

  let referrerHost = "";
  if (body.referrer) {
    try {
      referrerHost = new URL(body.referrer).hostname.slice(0, 180);
    } catch {
      referrerHost = "";
    }
  }
  const device = ["mobile", "tablet", "desktop"].includes(body.device ?? "")
    ? body.device
    : "desktop";
  const day = new Date().toISOString().slice(0, 10);
  const visitorHash = createHash("sha256")
    .update(`${body.siteId}:${day}:${body.visitorId}`)
    .digest("hex");

  await ensureDatabase();
  const sql = getDatabase();
  await sql`
    INSERT INTO portyfolio_analytics_events (
      site_id,
      visitor_day,
      visitor_hash,
      referrer_host,
      device
    )
    SELECT id, ${day}::date, ${visitorHash}, ${referrerHost || null}, ${device}
    FROM portyfolio_sites
    WHERE id = ${body.siteId}::uuid AND is_published = TRUE
    ON CONFLICT (site_id, visitor_day, visitor_hash) DO NOTHING
  `;
  return NextResponse.json({ recorded: true });
}
