import Link from "next/link";
import {
  DeleteAccountForm,
  DisconnectGoogleForm,
  PasswordSettingsForm,
  ProfileSettingsForm,
} from "./settings-forms";
import { signOutOtherSessionsAction } from "@/app/dashboard/account-actions";
import { requireUser } from "@/lib/auth";
import { getCurrentSessionHash } from "@/lib/auth";
import { getAccountDetails } from "@/lib/account";

export const instant = false;
export const metadata = { title: "Account settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const [account, currentSessionHash] = await Promise.all([
    getAccountDetails(user.id),
    getCurrentSessionHash(),
  ]);
  const google = account.providers.find(
    (provider) => provider.provider === "google",
  );

  return (
    <div className="dashboard-content settings-page">
      <section className="settings-heading">
        <p className="eyebrow">Your account</p>
        <h1>Keep control of your space.</h1>
        <p>Identity, access, connected accounts, sessions, and data.</p>
      </section>

      <section className="settings-panel">
        <div>
          <span>01</span>
          <h2>Profile</h2>
          <p>Changing your username also changes future portfolio URLs.</p>
        </div>
        <ProfileSettingsForm
          name={account.user.name}
          username={account.user.username}
          email={account.user.email}
        />
      </section>

      <section className="settings-panel">
        <div>
          <span>02</span>
          <h2>Password</h2>
          <p>
            {account.user.has_password
              ? "Replace your existing password."
              : "Add password sign-in so Google is optional."}
          </p>
        </div>
        <PasswordSettingsForm hasPassword={account.user.has_password} />
      </section>

      <section className="settings-panel">
        <div>
          <span>03</span>
          <h2>Connected accounts</h2>
          <p>Use a trusted provider without sharing a provider password.</p>
        </div>
        <div className="connected-account">
          <span className="google-account-mark">G</span>
          <div>
            <strong>Google</strong>
            <small>{google?.provider_email ?? "Not connected"}</small>
          </div>
          {google ? (
            <DisconnectGoogleForm />
          ) : (
            <Link className="button button-ghost button-small" href="/api/auth/google">
              Connect
            </Link>
          )}
        </div>
      </section>

      <section className="settings-panel">
        <div>
          <span>04</span>
          <h2>Sessions</h2>
          <p>Sign out older devices without ending this session.</p>
        </div>
        <div className="session-list">
          {account.sessions.map((session) => (
            <div className="session-row" key={session.token_hash}>
              <span
                className={
                  session.token_hash === currentSessionHash ? "current" : ""
                }
              />
              <div>
                <strong>
                  {session.token_hash === currentSessionHash
                    ? "Current session"
                    : "Signed-in device"}
                </strong>
                <small>
                  Started {new Date(session.created_at).toLocaleDateString()}
                  {" · "}Expires{" "}
                  {new Date(session.expires_at).toLocaleDateString()}
                </small>
              </div>
            </div>
          ))}
          {account.sessions.length > 1 && (
            <form action={signOutOtherSessionsAction}>
              <button className="button button-ghost button-small">
                Sign out other sessions
              </button>
            </form>
          )}
        </div>
      </section>

      <section className="settings-panel">
        <div>
          <span>05</span>
          <h2>Your data</h2>
          <p>Download account and site records as portable JSON.</p>
        </div>
        <Link
          className="button button-dark button-small"
          href="/api/account/export"
          prefetch={false}
        >
          Export my data
        </Link>
      </section>

      <section className="settings-panel danger-settings">
        <div>
          <span>06</span>
          <h2>Delete account</h2>
          <p>This permanently removes your account, sites, sessions, and uploads.</p>
        </div>
        <DeleteAccountForm username={account.user.username} />
      </section>
    </div>
  );
}
