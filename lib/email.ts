import { createHash, randomBytes } from "node:crypto";
import { ensureDatabase, getDatabase } from "@/lib/db";

type EmailTokenKind = "verify" | "reset";

function appUrl() {
  return (
    process.env.APP_URL?.replace(/\/$/, "") ??
    "http://localhost:3000"
  );
}

async function sendEmail(to: string, subject: string, html: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return false;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });
  if (!response.ok) {
    throw new Error(`Email delivery failed with status ${response.status}.`);
  }
  return true;
}

export async function createEmailToken(
  userId: string,
  kind: EmailTokenKind,
  lifetimeMinutes: number,
) {
  await ensureDatabase();
  const sql = getDatabase();
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  await sql`
    DELETE FROM portyfolio_email_tokens
    WHERE user_id = ${userId}::uuid AND kind = ${kind}
  `;
  await sql`
    INSERT INTO portyfolio_email_tokens (
      token_hash,
      user_id,
      kind,
      expires_at
    )
    VALUES (
      ${tokenHash},
      ${userId}::uuid,
      ${kind},
      NOW() + ${lifetimeMinutes * 60} * INTERVAL '1 second'
    )
  `;
  return token;
}

export async function sendVerificationEmail(user: {
  id: string;
  email: string;
  name: string;
}) {
  const token = await createEmailToken(user.id, "verify", 24 * 60);
  const url = `${appUrl()}/api/auth/verify-email?token=${encodeURIComponent(token)}`;
  return sendEmail(
    user.email,
    "Verify your Portyfolio email",
    `<h1>One quick verification</h1><p>Hi ${escapeHtml(
      user.name,
    )}, confirm this address to secure your Portyfolio account.</p><p><a href="${url}">Verify my email</a></p><p>This link expires in 24 hours.</p>`,
  );
}

export async function sendPasswordResetEmail(user: {
  id: string;
  email: string;
  name: string;
}) {
  const token = await createEmailToken(user.id, "reset", 60);
  const url = `${appUrl()}/reset-password?token=${encodeURIComponent(token)}`;
  return sendEmail(
    user.email,
    "Reset your Portyfolio password",
    `<h1>Reset your password</h1><p>Hi ${escapeHtml(
      user.name,
    )}, use the secure link below to choose a new password.</p><p><a href="${url}">Reset password</a></p><p>This link expires in one hour.</p>`,
  );
}

export async function consumeEmailToken(
  token: string,
  kind: EmailTokenKind,
) {
  await ensureDatabase();
  const sql = getDatabase();
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const rows = await sql`
    SELECT user_id
    FROM portyfolio_email_tokens
    WHERE token_hash = ${tokenHash}
      AND kind = ${kind}
      AND expires_at > NOW()
      AND consumed_at IS NULL
    LIMIT 1
  `;
  const userId = rows[0]?.user_id ? String(rows[0].user_id) : null;
  if (!userId) return null;

  await sql`
    UPDATE portyfolio_email_tokens
    SET consumed_at = NOW()
    WHERE token_hash = ${tokenHash}
  `;
  return userId;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
