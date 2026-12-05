import { NextResponse } from "next/server";
import { ensureDatabase, getDatabase } from "@/lib/db";
import { isEmail } from "@/lib/validation";
import { rateLimit, requestFingerprint } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const bucket = await rateLimit(
    `contact:${requestFingerprint(request)}`,
    8,
    3600,
  );
  if (!bucket.allowed) {
    return NextResponse.json(
      { error: `Too many messages. Try again in ${bucket.retryAfter} seconds.` },
      { status: 429, headers: { "Retry-After": String(bucket.retryAfter) } },
    );
  }
  const body = (await request.json()) as {
    siteId?: string;
    name?: string;
    email?: string;
    message?: string;
    company?: string;
  };
  if (body.company) return NextResponse.json({ sent: true });
  const name = body.name?.trim() ?? "";
  const email = body.email?.trim().toLowerCase() ?? "";
  const message = body.message?.trim() ?? "";
  if (
    !body.siteId ||
    name.length < 2 ||
    !isEmail(email) ||
    message.length < 10 ||
    message.length > 3000
  ) {
    return NextResponse.json(
      { error: "Complete the form with a valid email and message." },
      { status: 400 },
    );
  }

  await ensureDatabase();
  const sql = getDatabase();
  const rows = await sql`
    INSERT INTO portyfolio_contact_messages (
      site_id,
      owner_id,
      name,
      email,
      message
    )
    SELECT id, user_id, ${name}, ${email}, ${message}
    FROM portyfolio_sites
    WHERE id = ${body.siteId}::uuid
      AND is_published = TRUE
      AND (content->>'contactEnabled')::boolean IS NOT FALSE
    RETURNING id
  `;
  if (!rows.length) {
    return NextResponse.json(
      { error: "This contact form is not accepting messages." },
      { status: 404 },
    );
  }
  return NextResponse.json({ sent: true });
}
