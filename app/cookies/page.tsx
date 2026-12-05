import { LegalPage } from "@/components/legal-page";

export const metadata = {
  title: "Cookie policy",
};

const sections = [
  {
    title: "Essential session cookie",
    content: [
      "Portyfolio uses a first-party cookie named portyfolio_session to recognize an authenticated account. The cookie is HTTP-only, SameSite=Lax, scoped to the whole site, and configured as Secure on production HTTPS connections.",
      "A hashed token is stored in the database and expires after 30 days. Signing out deletes the session cookie and its matching database session.",
    ],
  },
  {
    title: "Google sign-in cookies",
    content: [
      "During Google authentication, short-lived HTTP-only cookies store a random state value and PKCE verifier. They exist for ten minutes, are scoped to the Google authentication routes, and are deleted after the callback.",
      "These values protect the sign-in request. They do not contain your Google password, provider access token, or portfolio content.",
    ],
  },
  {
    title: "No optional tracking",
    content: [
      "Portyfolio does not currently set advertising, analytics, or cross-site tracking cookies. If optional measurement is added later, this policy and the interface will be updated before it is used.",
    ],
  },
  {
    title: "Managing cookies",
    content: [
      "You can remove cookies through your browser settings. Blocking the essential session cookie prevents account sign-in, dashboard access, and Google authentication. Public published portfolio pages do not require the session cookie.",
    ],
  },
];

export default function CookiesPage() {
  return (
    <LegalPage
      eyebrow="Cookies"
      title="Only the cookies needed to sign in and stay safe."
      introduction="Portyfolio uses a small set of first-party, essential cookies. There is no advertising or analytics cookie layer."
      sections={sections}
    />
  );
}
