import { createHash, randomBytes } from "node:crypto";
import { ensureDatabase, getDatabase } from "@/lib/db";
import { slugify } from "@/lib/site";

export const GOOGLE_STATE_COOKIE = "portyfolio_google_state";
export const GOOGLE_VERIFIER_COOKIE = "portyfolio_google_verifier";

export type GoogleProfile = {
  sub: string;
  email: string;
  email_verified: boolean;
  name: string;
  picture?: string;
};

export function getGoogleCredentials() {
  const clientId =
    process.env.GOOGLE_CLIENT_ID ?? process.env.AUTH_GOOGLE_ID;
  const clientSecret =
    process.env.GOOGLE_CLIENT_SECRET ?? process.env.AUTH_GOOGLE_SECRET;

  if (
    !clientId ||
    !clientSecret ||
    !clientId.endsWith(".apps.googleusercontent.com") ||
    clientSecret.includes("REPLACE")
  ) {
    return null;
  }
  return { clientId, clientSecret };
}

export function getGoogleRedirectUri(requestUrl: string) {
  const configured =
    process.env.GOOGLE_REDIRECT_URI ??
    process.env.AUTH_GOOGLE_REDIRECT_URI;
  if (configured) return configured;

  return new URL(
    "/api/auth/google/callback",
    new URL(requestUrl).origin,
  ).toString();
}

export function createPkcePair() {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256")
    .update(verifier)
    .digest("base64url");
  return { verifier, challenge };
}

export function googleUsername(profile: GoogleProfile) {
  const emailName = profile.email.split("@")[0] ?? profile.name;
  const base = slugify(emailName || profile.name).slice(0, 20) || "member";
  const suffix = createHash("sha256")
    .update(`google:${profile.sub}`)
    .digest("hex")
    .slice(0, 7);
  return `${base}-${suffix}`;
}

export async function upsertGoogleUser(profile: GoogleProfile) {
  await ensureDatabase();
  const sql = getDatabase();
  const accountRows = await sql`
    SELECT
      u.id,
      u.email,
      u.username,
      u.name,
      u.avatar_url
    FROM portyfolio_oauth_accounts a
    JOIN portyfolio_users u ON u.id = a.user_id
    WHERE a.provider = 'google'
      AND a.provider_account_id = ${profile.sub}
    LIMIT 1
  `;

  let user = accountRows[0] as
    | {
        id: string;
        email: string;
        username: string;
        name: string;
        avatar_url: string | null;
      }
    | undefined;

  if (!user) {
    const users = await sql`
      INSERT INTO portyfolio_users (
        email,
        username,
        name,
        password_hash,
        avatar_url,
        email_verified,
        email_verified_at
      )
      VALUES (
        ${profile.email},
        ${googleUsername(profile)},
        ${profile.name},
        NULL,
        ${profile.picture ?? null},
        TRUE,
        NOW()
      )
      ON CONFLICT (email) DO UPDATE SET
        name = EXCLUDED.name,
        avatar_url = COALESCE(portyfolio_users.avatar_url, EXCLUDED.avatar_url),
        email_verified = TRUE,
        email_verified_at = COALESCE(portyfolio_users.email_verified_at, NOW()),
        updated_at = NOW()
      RETURNING id, email, username, name, avatar_url
    `;
    user = users[0] as {
      id: string;
      email: string;
      username: string;
      name: string;
      avatar_url: string | null;
    };

    await sql`
      INSERT INTO portyfolio_oauth_accounts (
        user_id,
        provider,
        provider_account_id,
        provider_email
      )
      VALUES (
        ${user.id}::uuid,
        'google',
        ${profile.sub},
        ${profile.email}
      )
      ON CONFLICT (provider, provider_account_id) DO UPDATE SET
        user_id = EXCLUDED.user_id,
        provider_email = EXCLUDED.provider_email,
        updated_at = NOW()
    `;
  }

  return user;
}
