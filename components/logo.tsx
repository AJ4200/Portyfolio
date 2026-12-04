import Link from "next/link";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link className="brand-logo" href="/" aria-label="Portyfolio home">
      <span className="brand-mark" aria-hidden="true">
        P
        <span />
      </span>
      {!compact && <span className="brand-name">Portyfolio</span>}
    </Link>
  );
}
