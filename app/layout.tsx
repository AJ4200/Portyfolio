import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Portyfolio — Your work, beautifully put",
    template: "%s · Portyfolio",
  },
  description:
    "Create polished portfolio websites for every version of your work. One account, unlimited possibilities.",
  icons: {
    icon: "/p-mark.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <div id="main-content" tabIndex={-1}>
          {children}
        </div>
      </body>
    </html>
  );
}
