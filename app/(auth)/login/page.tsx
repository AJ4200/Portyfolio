import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";
import { getCurrentUser } from "@/lib/auth";

export const instant = false;

export const metadata = {
  title: "Sign in",
};

const oauthMessages: Record<string, string> = {
  cancelled: "Google sign-in was cancelled.",
  "not-configured": "Google sign-in is not configured on this deployment yet.",
  failed: "Google sign-in could not be completed. Please try again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ oauthError?: string }>;
}) {
  if (await getCurrentUser()) redirect("/dashboard");
  const { oauthError } = await searchParams;

  return (
    <>
      <main className="auth-page pattern-surface">
        <Logo />
        <section className="auth-card">
          <div className="auth-heading">
            <p className="eyebrow">Welcome back</p>
            <h1>Pick up where you left off.</h1>
            <p>Your sites, drafts, and next ideas are waiting.</p>
          </div>
          {oauthError && (
            <p className="form-error oauth-message" role="alert">
              {oauthMessages[oauthError] ?? oauthMessages.failed}
            </p>
          )}
          <LoginForm />
          <p className="auth-switch">
            New to Portyfolio? <Link href="/signup">Create an account</Link>
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
