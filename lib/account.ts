import { ensureDatabase, getDatabase } from "@/lib/db";

export async function getAccountDetails(userId: string) {
  await ensureDatabase();
  const sql = getDatabase();
  const [users, providers, sessions] = await Promise.all([
    sql`
      SELECT id, email, username, name, avatar_url, password_hash IS NOT NULL AS has_password
      FROM portyfolio_users
      WHERE id = ${userId}::uuid
      LIMIT 1
    `,
    sql`
      SELECT provider, provider_email, created_at
      FROM portyfolio_oauth_accounts
      WHERE user_id = ${userId}::uuid
      ORDER BY created_at
    `,
    sql`
      SELECT token_hash, created_at, expires_at
      FROM portyfolio_sessions
      WHERE user_id = ${userId}::uuid
      ORDER BY created_at DESC
    `,
  ]);
  return {
    user: users[0] as {
      id: string;
      email: string;
      username: string;
      name: string;
      avatar_url: string | null;
      has_password: boolean;
    },
    providers: providers as Array<{
      provider: string;
      provider_email: string;
      created_at: Date;
    }>,
    sessions: sessions as Array<{
      token_hash: string;
      created_at: Date;
      expires_at: Date;
    }>,
  };
}
