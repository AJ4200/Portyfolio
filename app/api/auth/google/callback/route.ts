import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { createSession } from "@/lib/auth";
import {
  getGoogleCredentials,
  getGoogleRedirectUri,
  GOOGLE_STATE_COOKIE,
  GOOGLE_VERIFIER_COOKIE,
  type GoogleProfile,
  upsertGoogleUser,
} from "@/lib/google-auth";
import { isEmail } from "@/lib/validation";
import { createSite, listSites } from "@/lib/sites";

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

function oauthError(request: NextRequest, code = "failed") {
  return NextResponse.redirect(
    new URL(`/login?oauthError=${code}`, request.url),
  );
}

export async function GET(request: NextRequest) {
  const credentials = getGoogleCredentials();
  if (!credentials) return oauthError(request, "not-configured");

  const cookieStore = await cookies();
  const state = request.nextUrl.searchParams.get("state") ?? "";
  const code = request.nextUrl.searchParams.get("code") ?? "";
  const providerError = request.nextUrl.searchParams.get("error");
  const savedState = cookieStore.get(GOOGLE_STATE_COOKIE)?.value ?? "";
  const verifier = cookieStore.get(GOOGLE_VERIFIER_COOKIE)?.value ?? "";
  cookieStore.delete(GOOGLE_STATE_COOKIE);
  cookieStore.delete(GOOGLE_VERIFIER_COOKIE);

  if (providerError === "access_denied") {
    return oauthError(request, "cancelled");
  }
  if (!code || !savedState || !verifier || !safeEqual(state, savedState)) {
    return oauthError(request);
  }

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
      redirect_uri: getGoogleRedirectUri(request.url),
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
    cache: "no-store",
  });
  if (!tokenResponse.ok) return oauthError(request);

  const token = (await tokenResponse.json()) as { access_token?: string };
  if (!token.access_token) return oauthError(request);

  const profileResponse = await fetch(
    "https://openidconnect.googleapis.com/v1/userinfo",
    {
      headers: { Authorization: `Bearer ${token.access_token}` },
      cache: "no-store",
    },
  );
  if (!profileResponse.ok) return oauthError(request);

  const profile = (await profileResponse.json()) as GoogleProfile;
  if (
    !profile.sub ||
    !profile.email_verified ||
    !isEmail(profile.email) ||
    !profile.name
  ) {
    return oauthError(request);
  }

  const user = await upsertGoogleUser(profile);
  await createSession(String(user.id));
  const sites = await listSites(String(user.id));
  if (!sites.length) {
    const site = await createSite(
      String(user.id),
      profile.name,
      "portfolio",
      `${profile.name}'s portfolio`,
    );
    return NextResponse.redirect(
      new URL(`/dashboard/sites/${site.id}?onboarding=1`, request.url),
    );
  }
  return NextResponse.redirect(new URL("/dashboard", request.url));
}
