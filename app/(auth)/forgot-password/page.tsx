import Link from "next/link";
import { ForgotPasswordForm } from "./forgot-password-form";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";

export const instant = false;
export const metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <main className="auth-page pattern-surface">
        <Logo />
        <section className="auth-card">
          <div className="auth-heading">
            <p className="eyebrow">Account recovery</p>
            <h1>Let’s get you back in.</h1>
            <p>We’ll send a one-time password reset link if the email exists.</p>
          </div>
          <ForgotPasswordForm />
          <p className="auth-switch">
            Remembered it? <Link href="/login">Back to sign in</Link>
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
