import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";
import { getCurrentUser } from "@/lib/auth";

async function HomeAccountActions() {
  const user = await getCurrentUser();
  if (user) {
    return (
      <div className="nav-actions">
        <Link className="text-link" href="/dashboard">
          Hi, {user.name.split(" ")[0]}
        </Link>
        <Link className="button button-dark button-small" href="/dashboard">
          Open dashboard <span aria-hidden="true">↗</span>
        </Link>
      </div>
    );
  }
  return (
    <div className="nav-actions">
      <Link className="text-link" href="/login">
        Sign in
      </Link>
      <Link className="button button-dark button-small" href="/signup">
        Start building <span aria-hidden="true">↗</span>
      </Link>
    </div>
  );
}

export default function Home() {
  return (
    <main className="landing pattern-surface">
      <nav className="landing-nav shell">
        <Logo />
        <Suspense fallback={<span className="nav-loading">Loading account…</span>}>
          <HomeAccountActions />
        </Suspense>
      </nav>

      <section className="hero shell">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="status-dot" />
            A home for every side of your work
          </p>
          <h1>
            Your work,
            <br />
            beautifully <em>put.</em>
          </h1>
          <p className="hero-intro">
            Create a distinct portfolio in minutes—not a generic page that
            looks like everyone else’s. One account, as many sites as you
            need, and a link for every version of you.
          </p>
          <div className="hero-actions">
            <Link className="button button-dark" href="/signup">
              Build your first site <span aria-hidden="true">↗</span>
            </Link>
            <a className="button button-ghost" href="#see-how">
              See how it works
            </a>
          </div>
          <p className="fine-print">Free to start · Publish when you’re ready</p>
        </div>

        <div className="hero-showcase" aria-label="Portyfolio editor preview">
          <div className="showcase-label">
            <span>LIVE PREVIEW</span>
            <span>portyfolio.app/ada/studio</span>
          </div>
          <div className="portfolio-preview">
            <div className="preview-nav">
              <strong>ADA / STUDIO</strong>
              <span>SELECTED WORK&nbsp;&nbsp; 2026</span>
            </div>
            <div className="preview-hero">
              <span className="preview-kicker">PRODUCT DESIGNER / DEVELOPER</span>
              <h2>I turn complex ideas into simple, useful products.</h2>
              <div className="preview-orbit" aria-hidden="true">
                <span>A</span>
              </div>
            </div>
            <div className="preview-projects">
              <article className="preview-card preview-card-purple">
                <small>01 / PRODUCT</small>
                <strong>Clearline</strong>
              </article>
              <article className="preview-card preview-card-lime">
                <small>02 / IDENTITY</small>
                <strong>Openfield</strong>
              </article>
            </div>
          </div>
          <div className="theme-float">
            <span className="theme-chip theme-chip-dark" />
            <span className="theme-chip theme-chip-orange" />
            <span className="theme-chip theme-chip-lilac" />
            <span className="theme-chip theme-chip-cream" />
            <small>8 curated themes</small>
          </div>
        </div>
      </section>

      <section className="credibility shell" aria-label="Product highlights">
        <p>
          Made for <strong>designers</strong>, <strong>developers</strong>,{" "}
          <strong>writers</strong>, and the beautifully in-between.
        </p>
        <div className="credibility-stats">
          <span>
            <strong>01</strong> account
          </span>
          <span>
            <strong>∞</strong> possibilities
          </span>
          <span>
            <strong>0</strong> code required
          </span>
        </div>
      </section>

      <section className="feature-section shell" id="see-how">
        <div className="section-heading">
          <p className="eyebrow">Build it your way</p>
          <h2>Enough structure to start. Enough freedom to make it yours.</h2>
        </div>
        <div className="feature-grid">
          <article>
            <span className="feature-number">01</span>
            <h3>One account. Many identities.</h3>
            <p>
              Create a site for client work, side projects, writing, or
              photography. Each one gets its own content, theme, and address.
            </p>
            <code>/you/design</code>
          </article>
          <article>
            <span className="feature-number">02</span>
            <h3>Aesthetic out of the box.</h3>
            <p>
              Pair curated color stories with considered typography. Switch the
              mood without rebuilding the work.
            </p>
            <div className="mini-palettes" aria-hidden="true">
              <span className="palette-black" />
              <span className="palette-green" />
              <span className="palette-coral" />
              <span className="palette-cream" />
            </div>
          </article>
          <article>
            <span className="feature-number">03</span>
            <h3>Your files, close at hand.</h3>
            <p>
              Upload a profile image and résumé, add projects and experience,
              then publish with a single clear link.
            </p>
            <div className="file-pill">
              <span>PDF</span>
              <span>your-resume.pdf</span>
              <span>✓</span>
            </div>
          </article>
        </div>
      </section>

      <section className="closing-cta shell">
        <p className="eyebrow">Your next chapter</p>
        <h2>Make a portfolio people remember.</h2>
        <Link className="button button-lime" href="/signup">
          Create your Portyfolio <span aria-hidden="true">↗</span>
        </Link>
        <Logo />
      </section>
      <SiteFooter />
    </main>
  );
}
