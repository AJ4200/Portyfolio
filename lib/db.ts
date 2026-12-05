import { neon } from "@neondatabase/serverless";

let schemaPromise: Promise<void> | undefined;

export function getDatabase() {
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED ??
    process.env.DATABASE_URL ??
    process.env.POSTGRES_URL;

  if (!connectionString) {
    throw new Error(
      "A Neon connection string is required. Set DATABASE_URL in your environment.",
    );
  }

  return neon(connectionString);
}

export async function ensureDatabase() {
  if (!schemaPromise) {
    schemaPromise = createSchema().catch((error) => {
      schemaPromise = undefined;
      throw error;
    });
  }

  await schemaPromise;
}

async function createSchema() {
  const sql = getDatabase();

  await sql`CREATE EXTENSION IF NOT EXISTS pgcrypto`;
  await sql`
    CREATE TABLE IF NOT EXISTS portyfolio_users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email TEXT NOT NULL UNIQUE,
      username TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT,
      avatar_url TEXT,
      email_verified BOOLEAN NOT NULL DEFAULT FALSE,
      email_verified_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    ALTER TABLE portyfolio_users
    ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE
  `;
  await sql`
    ALTER TABLE portyfolio_users
    ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ
  `;
  await sql`
    ALTER TABLE portyfolio_users
    ALTER COLUMN password_hash DROP NOT NULL
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS portyfolio_oauth_accounts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES portyfolio_users(id) ON DELETE CASCADE,
      provider TEXT NOT NULL,
      provider_account_id TEXT NOT NULL,
      provider_email TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (provider, provider_account_id),
      UNIQUE (provider, user_id)
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS portyfolio_sessions (
      token_hash TEXT PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES portyfolio_users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS portyfolio_sites (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES portyfolio_users(id) ON DELETE CASCADE,
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      is_published BOOLEAN NOT NULL DEFAULT FALSE,
      theme TEXT NOT NULL DEFAULT 'Vanilla',
      font TEXT NOT NULL DEFAULT 'Nunito',
      content JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (user_id, slug)
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS portyfolio_email_tokens (
      token_hash TEXT PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES portyfolio_users(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('verify', 'reset')),
      expires_at TIMESTAMPTZ NOT NULL,
      consumed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS portyfolio_contact_messages (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      site_id UUID NOT NULL REFERENCES portyfolio_sites(id) ON DELETE CASCADE,
      owner_id UUID NOT NULL REFERENCES portyfolio_users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      read_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS portyfolio_analytics_events (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      site_id UUID NOT NULL REFERENCES portyfolio_sites(id) ON DELETE CASCADE,
      visitor_day DATE NOT NULL,
      visitor_hash TEXT NOT NULL,
      referrer_host TEXT,
      device TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (site_id, visitor_day, visitor_hash)
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS portyfolio_site_revisions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      site_id UUID NOT NULL REFERENCES portyfolio_sites(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES portyfolio_users(id) ON DELETE CASCADE,
      snapshot JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS portyfolio_rate_limits (
      key_hash TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      window_started_at TIMESTAMPTZ NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS portyfolio_site_reports (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      site_id UUID NOT NULL REFERENCES portyfolio_sites(id) ON DELETE CASCADE,
      reason TEXT NOT NULL,
      details TEXT NOT NULL,
      reporter_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'dismissed')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      reviewed_at TIMESTAMPTZ
    )
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS portyfolio_contact_messages_owner_id_idx
    ON portyfolio_contact_messages(owner_id, created_at DESC)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS portyfolio_site_reports_status_idx
    ON portyfolio_site_reports(status, created_at DESC)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS portyfolio_site_revisions_site_id_idx
    ON portyfolio_site_revisions(site_id, created_at DESC)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS portyfolio_analytics_events_site_day_idx
    ON portyfolio_analytics_events(site_id, visitor_day DESC)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS portyfolio_oauth_accounts_user_id_idx
    ON portyfolio_oauth_accounts(user_id)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS portyfolio_email_tokens_user_id_idx
    ON portyfolio_email_tokens(user_id)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS portyfolio_sessions_user_id_idx
    ON portyfolio_sessions(user_id)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS portyfolio_sites_user_id_idx
    ON portyfolio_sites(user_id)
  `;
  await sql`
    ALTER TABLE portyfolio_sites
    ALTER COLUMN theme SET DEFAULT 'Vanilla',
    ALTER COLUMN font SET DEFAULT 'Nunito'
  `;
}
