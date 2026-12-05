"use server";

import { del, list } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  getCurrentSessionHash,
  hashPassword,
  requireUser,
  signOut,
  verifyPassword,
} from "@/lib/auth";
import { ensureDatabase, getDatabase } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/email";
import { RESERVED_USERNAMES, slugify } from "@/lib/site";
import { isEmail, isUsername } from "@/lib/validation";

export type AccountActionState = {
  error?: string;
  message?: string;
};

export async function updateProfileAction(
  _state: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  const username = slugify(String(formData.get("username") ?? ""));
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (name.length < 2 || name.length > 80) {
    return { error: "Enter a name between 2 and 80 characters." };
  }
  if (!isEmail(email)) return { error: "Enter a valid email address." };
  if (!isUsername(username) || RESERVED_USERNAMES.has(username)) {
    return { error: "Choose a valid, non-reserved username." };
  }

  await ensureDatabase();
  const sql = getDatabase();
  const duplicates = await sql`
    SELECT id
    FROM portyfolio_users
    WHERE id <> ${user.id}::uuid
      AND (email = ${email} OR username = ${username})
    LIMIT 1
  `;
  if (duplicates.length) {
    return { error: "That email or username is already in use." };
  }

  const emailChanged = email !== user.email;
  await sql`
    UPDATE portyfolio_users
    SET
      name = ${name},
      username = ${username},
      email = ${email},
      email_verified = CASE WHEN ${emailChanged} THEN FALSE ELSE email_verified END,
      email_verified_at = CASE WHEN ${emailChanged} THEN NULL ELSE email_verified_at END,
      updated_at = NOW()
    WHERE id = ${user.id}::uuid
  `;
  if (emailChanged) {
    const sent = await sendVerificationEmail({ id: user.id, email, name });
    if (!sent) {
      return {
        message:
          "Profile saved. Email delivery is not configured, so verify the new address later.",
      };
    }
  }
  revalidatePath("/dashboard/settings");
  return { message: "Profile updated." };
}

export async function changePasswordAction(
  _state: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const user = await requireUser();
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const password = String(formData.get("password") ?? "");
  if (password.length < 8 || password.length > 72) {
    return { error: "Use a password between 8 and 72 characters." };
  }

  await ensureDatabase();
  const sql = getDatabase();
  const rows = await sql`
    SELECT password_hash
    FROM portyfolio_users
    WHERE id = ${user.id}::uuid
    LIMIT 1
  `;
  const passwordHash = String(rows[0]?.password_hash ?? "");
  if (
    passwordHash &&
    !(await verifyPassword(currentPassword, passwordHash))
  ) {
    return { error: "Your current password is incorrect." };
  }

  await sql`
    UPDATE portyfolio_users
    SET password_hash = ${await hashPassword(password)}, updated_at = NOW()
    WHERE id = ${user.id}::uuid
  `;
  return { message: "Password saved." };
}

export async function disconnectGoogleAction(
  _state: AccountActionState,
  _formData: FormData,
): Promise<AccountActionState> {
  void _state;
  void _formData;
  const user = await requireUser();
  await ensureDatabase();
  const sql = getDatabase();
  const rows = await sql`
    SELECT password_hash IS NOT NULL AS has_password
    FROM portyfolio_users
    WHERE id = ${user.id}::uuid
  `;
  if (!rows[0]?.has_password) {
    return {
      error:
        "Set a password first so you still have a way to sign in after disconnecting Google.",
    };
  }
  await sql`
    DELETE FROM portyfolio_oauth_accounts
    WHERE user_id = ${user.id}::uuid AND provider = 'google'
  `;
  revalidatePath("/dashboard/settings");
  return { message: "Google account disconnected." };
}

export async function signOutOtherSessionsAction() {
  const user = await requireUser();
  const currentHash = await getCurrentSessionHash();
  await ensureDatabase();
  const sql = getDatabase();
  if (currentHash) {
    await sql`
      DELETE FROM portyfolio_sessions
      WHERE user_id = ${user.id}::uuid AND token_hash <> ${currentHash}
    `;
  }
  revalidatePath("/dashboard/settings");
}

export async function deleteAccountAction(
  _state: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const user = await requireUser();
  if (String(formData.get("confirmation") ?? "") !== user.username) {
    return { error: "Type your username exactly to confirm deletion." };
  }

  let cursor: string | undefined;
  do {
    const files = await list({
      prefix: `portyfolio/${user.id}/`,
      cursor,
    });
    if (files.blobs.length) await del(files.blobs.map((file) => file.url));
    cursor = files.cursor;
  } while (cursor);

  await ensureDatabase();
  const sql = getDatabase();
  await sql`
    DELETE FROM portyfolio_users
    WHERE id = ${user.id}::uuid
  `;
  await signOut();
  redirect("/");
}
