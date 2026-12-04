import Link from "next/link";
import { redirect } from "next/navigation";
import { SignupForm } from "./signup-form";
import { Logo } from "@/components/logo";
import { getCurrentUser } from "@/lib/auth";

export const instant = false;

export const metadata = {
  title: "Create your account",
};

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <main className="auth-page pattern-surface">
      <Logo />
      <section className="auth-card">
        <div className="auth-heading">
          <p className="eyebrow">Start in minutes</p>
          <h1>Give your work a home.</h1>
          <p>Create one account, then as many portfolio sites as you need.</p>
        </div>
        <SignupForm />
        <p className="auth-switch">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
