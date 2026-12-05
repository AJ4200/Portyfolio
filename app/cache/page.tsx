import { LegalPage } from "@/components/legal-page";

export const metadata = {
  title: "Cache policy",
};

const sections = [
  {
    title: "Application pages",
    content: [
      "Next.js may prerender and cache non-personalized pages such as the landing and legal pages. Authentication pages, dashboards, and database-backed portfolio lookups are rendered dynamically or partially streamed with no cross-user session data included.",
    ],
  },
  {
    title: "Published portfolios",
    content: [
      "A portfolio response may be temporarily cached by the browser, hosting platform, or delivery network for performance. Authenticated dashboards are not treated as public cacheable portfolio pages.",
      "Publishing, unpublishing, or saving a site invalidates the known portfolio route in the app so the next request can resolve the latest stored version.",
    ],
  },
  {
    title: "Files",
    content: [
      "Profile images and résumé PDFs stored in Blob may be cached by browsers or delivery infrastructure. A replaced upload receives a new file URL, while deletion of a database site does not guarantee immediate deletion of a previously distributed file response.",
    ],
  },
  {
    title: "Your browser controls",
    content: [
      "You may clear cached site data in your browser, but clearing cache is not the same as deleting account records or Blob files. Private browsing may reduce local reuse without changing the service's storage behavior.",
    ],
  },
];

export default function CachePage() {
  return (
    <LegalPage
      eyebrow="Caching"
      title="Fast delivery without mixing personal sessions."
      introduction="Caching is used for ordinary public delivery while ownership, authentication, and account-specific responses remain server controlled."
      sections={sections}
    />
  );
}
