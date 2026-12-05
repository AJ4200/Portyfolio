import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-links" aria-label="Legal links">
          <Link href="/eula">EULA</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/cookies">Cookies</Link>
          <Link href="/cache">Cache</Link>
        </div>
        <p>
          Made with
          <svg
            className="heart-icon"
            viewBox="0 0 24 24"
            aria-label="love"
            role="img"
          >
            <path d="M12 21s-7.1-4.4-9.5-8.6C.3 8.5 2.4 4 6.9 4c2.1 0 3.8 1.2 5.1 3 1.3-1.8 3-3 5.1-3 4.5 0 6.6 4.5 4.4 8.4C19.1 16.6 12 21 12 21Z" />
          </svg>
          by
          <a
            className="creator-credit"
            href="https://github.com/AJ4200"
            target="_blank"
            rel="noreferrer"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 .8a11.5 11.5 0 0 0-3.64 22.4c.58.1.78-.25.78-.55v-2.2c-3.2.7-3.87-1.35-3.87-1.35-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.3-5.23-1.27-5.23-5.68 0-1.25.45-2.28 1.19-3.08-.12-.3-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.74.11 3.04.74.8 1.19 1.83 1.19 3.08 0 4.42-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.18c0 .3.2.66.79.55A11.5 11.5 0 0 0 12 .8Z" />
            </svg>
            AJ4200
          </a>
        </p>
      </div>
    </footer>
  );
}
