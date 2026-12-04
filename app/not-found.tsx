import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <main className="not-found-page pattern-surface">
      <Logo />
      <div>
        <p className="eyebrow">404 · Nothing here yet</p>
        <h1>This page is still taking shape.</h1>
        <p>
          The address may be wrong, or the portfolio might still be a private
          draft.
        </p>
        <Link className="button button-dark" href="/">
          Back to Portyfolio
        </Link>
      </div>
    </main>
  );
}
