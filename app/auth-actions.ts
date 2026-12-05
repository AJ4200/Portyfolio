"use server";

import { redirect } from "next/navigation";
import {
  createSession,
  hashPassword,
  signOut,
  verifyPassword,
} from "@/lib/auth";
import { ensureDatabase, getDatabase } from "@/lib/db";
import { RESERVED_USERNAMES, slugify } from "@/lib/site";
import { createSite } from "@/lib/sites";
import { isEmail, isUsername } from "@/lib/validation";
import { sendVerificationEmail } from "@/lib/email";
import { headers } from "next/headers";
import { createHash } from "node:crypto";
import { rateLimit } from "@/lib/rate-limit";

async function authRateKey(kind: string, identity: string) {
  const headerStore = await headers();
  const source =
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("user-agent") ||
    "anonymous";
  return createHash("sha256")
    .update(`${kind}:${identity}:${source}`)
    .digest("hex");
}

export type AuthState = {
  error?: string;
};

export async function signUpAction(
  _previousState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const username = slugify(String(formData.get("username") ?? ""));
  const password = String(formData.get("password") ?? "");
  const authLimit = await rateLimit(
    await authRateKey("signup", email),
    5,
    15 * 60,
  );
  if (!authLimit.allowed) {
    return { error: "Too many sign-up attempts. Try again in a few minutes." };
  }

  if (name.length < 2 || name.length > 80) {
    return { error: "Enter a name between 2 and 80 characters." };
  }
  if (!isEmail(email)) return { error: "Enter a valid email address." };
  if (!isUsername(username)) {
    return {
      error:
        "Choose a username with 3–30 lowercase letters, numbers, or hyphens.",
    };
  }
  if (RESERVED_USERNAMES.has(username)) {
    return { error: "That username is reserved. Try another one." };
  }
  if (password.length < 8 || password.length > 72) {
    return { error: "Use a password between 8 and 72 characters." };
  }

  await ensureDatabase();
  const sql = getDatabase();
  const existing = await sql`
    SELECT id
    FROM portyfolio_users
    WHERE email = ${email} OR username = ${username}
    LIMIT 1
  `;
  if (existing.length) {
    return { error: "That email or username is already in use." };
  }

  const passwordHash = await hashPassword(password);
  const users = await sql`
    INSERT INTO portyfolio_users (email, username, name, password_hash)
    VALUES (${email}, ${username}, ${name}, ${passwordHash})
    RETURNING id
  `;
  await createSession(String(users[0].id));
  const site = await createSite(
    String(users[0].id),
    name,
    "portfolio",
    `${name}'s portfolio`,
  );
  await sendVerificationEmail({
    id: String(users[0].id),
    email,
    name,
  });
  redirect(`/dashboard/sites/${site.id}?onboarding=1`);
}

export async function signInAction(
  _previousState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const authLimit = await rateLimit(
    await authRateKey("login", email),
    10,
    15 * 60,
  );
  if (!authLimit.allowed) {
    return { error: "Too many sign-in attempts. Try again in a few minutes." };
  }

  if (!isEmail(email) || !password) {
    return { error: "Enter your email and password." };
  }

  await ensureDatabase();
  const sql = getDatabase();
  const users = await sql`
    SELECT id, password_hash
    FROM portyfolio_users
    WHERE email = ${email}
    LIMIT 1
  `;
  const user = users[0] as
    | { id: string; password_hash: string | null }
    | undefined;

  if (
    !user?.password_hash ||
    !(await verifyPassword(password, user.password_hash))
  ) {
    return { error: "Email or password is incorrect." };
  }

  await createSession(String(user.id));
  redirect("/dashboard");
}

export async function signOutAction() {
  await signOut();
  redirect("/");
}
