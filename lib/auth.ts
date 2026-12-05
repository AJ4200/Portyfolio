import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ensureDatabase, getDatabase } from "@/lib/db";
import type { AuthUser } from "@/lib/types";

const scryptAsync = promisify(scrypt);
const SESSION_COOKIE = "portyfolio_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 30;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function getCurrentSessionHash() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? hashToken(token) : null;
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
  return `scrypt:${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedPassword: string,
) {
  const [algorithm, salt, key] = storedPassword.split(":");
  if (algorithm !== "scrypt" || !salt || !key) return false;

  const storedKey = Buffer.from(key, "hex");
  const derivedKey = (await scryptAsync(password, salt, storedKey.length)) as Buffer;
  return (
    storedKey.length === derivedKey.length &&
    timingSafeEqual(storedKey, derivedKey)
  );
}

export async function createSession(userId: string) {
  await ensureDatabase();
  const sql = getDatabase();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_SECONDS * 1000);

  await sql`
    INSERT INTO portyfolio_sessions (token_hash, user_id, expires_at)
    VALUES (${hashToken(token)}, ${userId}::uuid, ${expiresAt.toISOString()})
  `;

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  await ensureDatabase();
  const sql = getDatabase();
  const rows = await sql`
    SELECT
      u.id,
      u.email,
      u.username,
      u.name,
      u.avatar_url,
      u.email_verified
    FROM portyfolio_sessions s
    JOIN portyfolio_users u ON u.id = s.user_id
    WHERE s.token_hash = ${hashToken(token)}
      AND s.expires_at > NOW()
    LIMIT 1
  `;

  const user = rows[0] as
    | {
        id: string;
        email: string;
        username: string;
        name: string;
        avatar_url: string | null;
        email_verified: boolean;
      }
    | undefined;

  return user
    ? {
        id: String(user.id),
        email: user.email,
        username: user.username,
        name: user.name,
        avatarUrl: user.avatar_url,
        emailVerified: user.email_verified,
      }
    : null;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function signOut() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    await ensureDatabase();
    const sql = getDatabase();
    await sql`
      DELETE FROM portyfolio_sessions
      WHERE token_hash = ${hashToken(token)}
    `;
  }

  cookieStore.delete(SESSION_COOKIE);
}
