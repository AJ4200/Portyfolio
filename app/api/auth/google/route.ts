import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  createPkcePair,
  getGoogleCredentials,
  getGoogleRedirectUri,
  GOOGLE_STATE_COOKIE,
  GOOGLE_VERIFIER_COOKIE,
} from "@/lib/google-auth";

export async function GET(request: NextRequest) {
  const credentials = getGoogleCredentials();
  if (!credentials) {
    return NextResponse.redirect(
      new URL("/login?oauthError=not-configured", request.url),
    );
  }

  const state = randomBytes(24).toString("base64url");
  const { verifier, challenge } = createPkcePair();
  const authorizationUrl = new URL(
    "https://accounts.google.com/o/oauth2/v2/auth",
  );
  authorizationUrl.search = new URLSearchParams({
    client_id: credentials.clientId,
    redirect_uri: getGoogleRedirectUri(request.url),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();

  const response = NextResponse.redirect(authorizationUrl);
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: request.nextUrl.protocol === "https:",
    path: "/api/auth/google",
    maxAge: 10 * 60,
  };
  response.cookies.set(GOOGLE_STATE_COOKIE, state, cookieOptions);
  response.cookies.set(GOOGLE_VERIFIER_COOKIE, verifier, cookieOptions);
  return response;
}
