import Link from "next/link";
import { redirect } from "next/navigation";
import { SignupForm } from "./signup-form";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";
import { getCurrentUser } from "@/lib/auth";

export const instant = false;

export const metadata = {
  title: "Create your account",
};

const oauthMessages: Record<string, string> = {
  cancelled: "Google sign-up was cancelled.",
  "not-configured": "Google sign-up is not configured on this deployment yet.",
  failed: "Google sign-up could not be completed. Please try again.",
};

export default async function SignupPage({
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
            <p className="eyebrow">Start in minutes</p>
            <h1>Give your work a home.</h1>
            <p>Create one account, then as many portfolio sites as you need.</p>
          </div>
          {oauthError && (
            <p className="form-error oauth-message" role="alert">
              {oauthMessages[oauthError] ?? oauthMessages.failed}
            </p>
          )}
          <SignupForm />
          <p className="auth-switch">
            Already have an account? <Link href="/login">Sign in</Link>
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
