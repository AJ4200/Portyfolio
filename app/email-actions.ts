"use server";

import { redirect } from "next/navigation";
import { hashPassword, requireUser } from "@/lib/auth";
import { ensureDatabase, getDatabase } from "@/lib/db";
import {
  consumeEmailToken,
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "@/lib/email";
import { isEmail } from "@/lib/validation";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { rateLimit } from "@/lib/rate-limit";

export type EmailActionState = {
  error?: string;
  message?: string;
};

export async function resendVerificationAction(
  _previousState: EmailActionState,
  _formData: FormData,
): Promise<EmailActionState> {
  void _previousState;
  void _formData;
  const user = await requireUser();
  if (user.emailVerified) return { message: "Your email is already verified." };
  const sent = await sendVerificationEmail(user);
  return sent
    ? { message: "A new verification email is on its way." }
    : {
        error:
          "Email delivery is not configured on this deployment. Add Resend settings first.",
      };
}

export async function requestPasswordResetAction(
  _previousState: EmailActionState,
  formData: FormData,
): Promise<EmailActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!isEmail(email)) return { error: "Enter a valid email address." };
  const headerStore = await headers();
  const fingerprint = createHash("sha256")
    .update(
      `${email}:${headerStore.get("x-forwarded-for") ?? headerStore.get("user-agent") ?? "anonymous"}`,
    )
    .digest("hex");
  const limit = await rateLimit(`password-reset:${fingerprint}`, 5, 3600);
  if (!limit.allowed) {
    return { error: "Too many reset requests. Try again later." };
  }

  await ensureDatabase();
  const sql = getDatabase();
  const rows = await sql`
    SELECT id, email, name
    FROM portyfolio_users
    WHERE email = ${email} AND password_hash IS NOT NULL
    LIMIT 1
  `;
  const user = rows[0] as
    | { id: string; email: string; name: string }
    | undefined;
  if (user) {
    const sent = await sendPasswordResetEmail(user);
    if (!sent) {
      return {
        error:
          "Password reset email is not configured on this deployment yet.",
      };
    }
  }
  return {
    message:
      "If that email belongs to a password account, a reset link has been sent.",
  };
}

export async function resetPasswordAction(
  _previousState: EmailActionState,
  formData: FormData,
): Promise<EmailActionState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  if (password.length < 8 || password.length > 72) {
    return { error: "Use a password between 8 and 72 characters." };
  }

  const userId = await consumeEmailToken(token, "reset");
  if (!userId) {
    return { error: "That reset link is invalid or has expired." };
  }

  await ensureDatabase();
  const sql = getDatabase();
  await sql`
    UPDATE portyfolio_users
    SET password_hash = ${await hashPassword(password)}, updated_at = NOW()
    WHERE id = ${userId}::uuid
  `;
  await sql`
    DELETE FROM portyfolio_sessions
    WHERE user_id = ${userId}::uuid
  `;
  redirect("/login?reset=1");
}
