import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { ensureDatabase, getDatabase } from "@/lib/db";
import { listSites } from "@/lib/sites";

export async function GET() {
  const user = await requireUser();
  await ensureDatabase();
  const sql = getDatabase();
  const [sites, providers] = await Promise.all([
    listSites(user.id),
    sql`
      SELECT provider, provider_email, created_at
      FROM portyfolio_oauth_accounts
      WHERE user_id = ${user.id}::uuid
    `,
  ]);
  const data = {
    exportedAt: new Date().toISOString(),
    account: {
      email: user.email,
      username: user.username,
      name: user.name,
    },
    providers,
    sites,
  };
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="portyfolio-export.json"',
      "Cache-Control": "no-store",
    },
  });
}
