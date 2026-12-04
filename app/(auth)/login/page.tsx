import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { Logo } from "@/components/logo";
import { getCurrentUser } from "@/lib/auth";

export const instant = false;

export const metadata = {
  title: "Sign in",
};

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <main className="auth-page pattern-surface">
      <Logo />
      <section className="auth-card">
        <div className="auth-heading">
          <p className="eyebrow">Welcome back</p>
          <h1>Pick up where you left off.</h1>
          <p>Your sites, drafts, and next ideas are waiting.</p>
        </div>
        <LoginForm />
        <p className="auth-switch">
          New to Portyfolio? <Link href="/signup">Create an account</Link>
        </p>
      </section>
    </main>
  );
}
