import { createHash } from "node:crypto";
import { ensureDatabase, getDatabase } from "@/lib/db";

export function requestFingerprint(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const value =
    forwarded ||
    request.headers.get("x-real-ip") ||
    request.headers.get("user-agent") ||
    "anonymous";
  return createHash("sha256").update(value).digest("hex");
}

export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
) {
  await ensureDatabase();
  const sql = getDatabase();
  const keyHash = createHash("sha256").update(key).digest("hex");
  const rows = await sql`
    INSERT INTO portyfolio_rate_limits (
      key_hash,
      count,
      window_started_at,
      expires_at
    )
    VALUES (
      ${keyHash},
      1,
      NOW(),
      NOW() + ${windowSeconds} * INTERVAL '1 second'
    )
    ON CONFLICT (key_hash) DO UPDATE SET
      count = CASE
        WHEN portyfolio_rate_limits.expires_at <= NOW() THEN 1
        ELSE portyfolio_rate_limits.count + 1
      END,
      window_started_at = CASE
        WHEN portyfolio_rate_limits.expires_at <= NOW() THEN NOW()
        ELSE portyfolio_rate_limits.window_started_at
      END,
      expires_at = CASE
        WHEN portyfolio_rate_limits.expires_at <= NOW()
          THEN NOW() + ${windowSeconds} * INTERVAL '1 second'
        ELSE portyfolio_rate_limits.expires_at
      END
    RETURNING count, expires_at
  `;
  const count = Number(rows[0]?.count ?? 0);
  return {
    allowed: count <= limit,
    retryAfter: Math.max(
      1,
      Math.ceil(
        (new Date(String(rows[0]?.expires_at)).getTime() - Date.now()) / 1000,
      ),
    ),
  };
}
