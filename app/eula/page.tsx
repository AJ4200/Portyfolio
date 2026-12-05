import { LegalPage } from "@/components/legal-page";

export const metadata = {
  title: "End User License Agreement",
};

export const sections = [
  {
    title: "1. Agreement and service",
    content: [
      "Portyfolio grants you a limited, personal, revocable, non-exclusive right to access and use the service to create and publish portfolio sites. By creating an account or using Portyfolio, you agree to this End User License Agreement and the linked privacy, cookie, and cache policies.",
      "If you do not agree to these terms, do not create an account or use the publishing features.",
    ],
  },
  {
    title: "2. Accounts and security",
    content: [
      "You are responsible for keeping your sign-in credentials secure and for activity performed through your account. You must provide accurate information and promptly protect an account you believe has been accessed without authorization.",
      "You may use email/password authentication or Google authentication. You must not impersonate another person, access another user's account, or interfere with the service's authentication controls.",
    ],
  },
  {
    title: "3. Your portfolio content",
    content: [
      "You retain ownership of text, images, résumés, project details, and other material you submit. You grant Portyfolio only the permissions needed to host, process, display, back up, and transmit that material for operation of your account and published sites.",
      "You confirm that you have the right to publish submitted content and that it does not violate privacy, copyright, trademark, confidentiality, or other rights.",
    ],
  },
  {
    title: "4. Acceptable use",
    content: [
      "You must not use Portyfolio for unlawful content, malware, phishing, fraud, harassment, abuse, unauthorized data collection, or attempts to disrupt or gain unauthorized access to the service or another user.",
      "Portyfolio may restrict a site, account, upload, or public URL when needed to protect users, infrastructure, or legal obligations.",
    ],
  },
  {
    title: "5. Public sites and files",
    content: [
      "Draft sites are not publicly listed. A site becomes available at its username/site URL after you publish it. Anyone with a published URL may view the portfolio and files linked from it.",
      "Removing a site deletes its database record. Uploaded Blob files may require separate cleanup, so do not upload confidential material or a document you do not intend to store.",
    ],
  },
  {
    title: "6. Availability and disclaimers",
    content: [
      "The service is provided on an as-is and as-available basis. To the extent permitted by law, no guarantee is made that the service will be uninterrupted, error-free, or suitable for every purpose. You are responsible for keeping copies of important content.",
    ],
  },
  {
    title: "7. Suspension and termination",
    content: [
      "You may stop using Portyfolio at any time. Portyfolio may suspend or terminate access for a material violation of these terms, security risks, legal requirements, or activity that harms the service.",
    ],
  },
  {
    title: "8. Changes",
    content: [
      "These terms may be updated as the service changes. Material changes will be reflected by the updated date on this page. Continued use after an update means acceptance of the revised terms.",
    ],
  },
];

export default function EulaPage() {
  return (
    <LegalPage
      eyebrow="End User License Agreement"
      title="Terms for making and publishing your work."
      introduction="These terms explain the account, content, publishing, and acceptable-use rules that keep Portyfolio useful and safe."
      sections={sections}
    />
  );
}
