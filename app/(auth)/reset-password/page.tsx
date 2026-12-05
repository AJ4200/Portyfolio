import Link from "next/link";
import { notFound } from "next/navigation";
import { ResetPasswordForm } from "./reset-password-form";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";

export const instant = false;
export const metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  if (!token || token.length < 20) notFound();
  return (
    <>
      <main className="auth-page pattern-surface">
        <Logo />
        <section className="auth-card">
          <div className="auth-heading">
            <p className="eyebrow">Secure reset</p>
            <h1>Choose a new password.</h1>
            <p>This one-time link expires after use.</p>
          </div>
          <ResetPasswordForm token={token} />
          <p className="auth-switch">
            <Link href="/login">Return to sign in</Link>
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
