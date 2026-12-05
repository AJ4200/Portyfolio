import { LegalPage } from "@/components/legal-page";

export const metadata = {
  title: "Privacy policy",
};

const sections = [
  {
    title: "Information you provide",
    content: [
      "Portyfolio stores account information including your name, email address, chosen username, encrypted password hash when applicable, and optional profile image. It also stores the content of each portfolio site, project, experience entry, links, publication state, and file URLs you provide.",
      "Profile images and résumé files are stored with Vercel Blob. Portfolio and account records are stored in Neon Postgres. Database passwords are hashed; raw passwords are never stored.",
    ],
  },
  {
    title: "Google account information",
    content: [
      "If you continue with Google, Portyfolio receives the account identifier, verified email, display name, and optional profile image authorized by Google. A Google provider record is linked to your Portyfolio account. Google access tokens are used only to complete sign-in and are not stored by Portyfolio.",
      "The Google flow uses temporary state and PKCE values to help prevent account sign-in attacks.",
    ],
  },
  {
    title: "How information is used",
    content: [
      "Information is used to authenticate you, maintain sessions, save and render your sites, enforce ownership, publish the addresses you choose, and deliver uploaded portfolio files.",
      "Published portfolio content is intentionally public. Draft content is not available through a public portfolio URL, but it is processed and stored so it can be edited later.",
    ],
  },
  {
    title: "Cookies and local browser storage",
    content: [
      "Portyfolio uses HTTP-only session cookies for authenticated access and short-lived HTTP-only cookies to protect Google sign-in state. It does not currently use advertising or analytics cookies.",
      "See the Cookie Policy for cookie purposes and duration, and the Cache Policy for how public pages and files may be reused by browsers and delivery networks.",
    ],
  },
  {
    title: "Privacy-first analytics",
    content: [
      "Published portfolios can record one anonymous daily visit per browser and site. Portyfolio stores a one-way hash, the date, device category, and referrer hostname only; it does not store the visitor's IP address, raw identifier, or browsing history.",
      "A random visitor identifier is kept in local browser storage. The browser's Do Not Track setting suppresses analytics, and clearing site data removes the identifier.",
    ],
  },
  {
    title: "Retention and deletion",
    content: [
      "Account and site records remain stored while needed to operate the service. Expired sessions can be removed automatically, and deleting a site removes its database record and public route.",
      "Uploaded files may remain in Blob storage after a site is deleted unless separately removed. Do not upload sensitive documents you cannot securely retain. Contact the creator through the GitHub link in the footer for account or data requests.",
    ],
  },
  {
    title: "Security",
    content: [
      "Passwords use a salted scrypt hash, session tokens are stored as SHA-256 hashes, authentication cookies are HTTP-only, and provider flows verify Google email status. No storage method is perfect; protect your credentials and use content appropriate for public publication.",
    ],
  },
  {
    title: "Abuse reports and moderation",
    content: [
      "Visitors may report published sites for abuse, impersonation, spam, copyright concerns, or other issues. A report stores the selected reason, optional detail, site, and a one-way network fingerprint used for rate limiting; no raw IP address is included.",
      "Configured moderators can dismiss reports or unpublish a site. Report data is retained only as needed to review and improve service safety.",
    ],
  },
  {
    title: "Changes to this policy",
    content: [
      "This policy may be updated as authentication, storage, publishing, or infrastructure changes. The date at the top of the page identifies the latest revision.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="What Portyfolio stores and why."
      introduction="Portyfolio collects only the account, publishing, and file information needed to run your portfolio workspace and the sites you choose to make public."
      sections={sections}
    />
  );
}
