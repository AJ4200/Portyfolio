import { NextRequest, NextResponse } from "next/server";
import { ensureDatabase, getDatabase } from "@/lib/db";
import { consumeEmailToken } from "@/lib/email";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const userId = token ? await consumeEmailToken(token, "verify") : null;
  if (!userId) {
    return NextResponse.redirect(
      new URL("/login?verification=invalid", request.url),
    );
  }

  await ensureDatabase();
  const sql = getDatabase();
  await sql`
    UPDATE portyfolio_users
    SET email_verified = TRUE, email_verified_at = NOW(), updated_at = NOW()
    WHERE id = ${userId}::uuid
  `;
  return NextResponse.redirect(
    new URL("/login?verification=success", request.url),
  );
}
