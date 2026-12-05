import Link from "next/link";
import { signOutAction } from "@/app/auth-actions";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";
import { ResendVerification } from "./resend-verification";
import { requireUser } from "@/lib/auth";

export const instant = false;

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Logo />
        <nav>
          <Link href="/dashboard">My sites</Link>
          <Link href="/dashboard/settings">Settings</Link>
          <Link href="/dashboard/messages">Inbox</Link>
          <Link href="/dashboard/analytics">Analytics</Link>
          {user.email === process.env.ADMIN_EMAIL && (
            <Link href="/dashboard/moderation">Moderation</Link>
          )}
          <span className="account-pill" title={user.email}>
            {user.name.slice(0, 1).toUpperCase()}
          </span>
          <form action={signOutAction}>
            <button className="signout-button" type="submit">
              Sign out
            </button>
          </form>
        </nav>
      </header>
      {!user.emailVerified && <ResendVerification />}
      {children}
      <SiteFooter />
    </main>
  );
}
