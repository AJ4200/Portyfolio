import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { fonts, themes } from "@/lib/site";
import type { SiteRecord } from "@/lib/types";

function displayLink(url: string) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

export function PortfolioSite({
  site,
  ownerName,
  fontClassName,
}: {
  site: SiteRecord;
  ownerName: string;
  fontClassName?: string;
}) {
  const theme =
    themes.find((option) => option.id === site.theme) ?? themes[0];
  const font = fonts.find((option) => option.id === site.font) ?? fonts[0];
  const skills = site.content.skills
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);
  const socials = [
    ["Website", site.content.website],
    ["GitHub", site.content.github],
    ["LinkedIn", site.content.linkedin],
    ["X", site.content.x],
  ].filter(([, url]) => url);
  const variables = {
    "--portfolio-background": theme.colors.background,
    "--portfolio-foreground": theme.colors.foreground,
    "--portfolio-muted": theme.colors.muted,
    "--portfolio-accent": theme.colors.accent,
    "--portfolio-surface": theme.colors.surface,
    "--portfolio-border": theme.colors.border,
    "--portfolio-pattern": theme.colors.pattern,
    fontFamily: font.stack,
  } as CSSProperties;

  return (
    <main className={`portfolio-site ${fontClassName ?? ""}`} style={variables}>
      <nav className="portfolio-nav portfolio-container">
        <Link href="#top" className="portfolio-wordmark">
          {ownerName}
          <span />
        </Link>
        <div>
          <a href="#work">Work</a>
          <a href="#about">About</a>
          {site.content.email && <a href={`mailto:${site.content.email}`}>Contact</a>}
        </div>
      </nav>

      <section className="portfolio-hero portfolio-container" id="top">
        <div className="portfolio-hero-copy">
          <p className="portfolio-eyebrow">{site.content.eyebrow}</p>
          <h1>{site.content.headline}</h1>
          <p className="portfolio-bio">{site.content.bio}</p>
          <div className="portfolio-hero-actions">
            {site.content.email && (
              <a className="portfolio-button" href={`mailto:${site.content.email}`}>
                Start a conversation <span>↗</span>
              </a>
            )}
            {site.content.resumeUrl && (
              <a
                className="portfolio-text-link"
                href={site.content.resumeUrl}
                target="_blank"
                rel="noreferrer"
              >
                Download résumé ↓
              </a>
            )}
          </div>
        </div>

        <div className="portfolio-portrait">
          {site.content.profileImageUrl ? (
            <Image
              src={site.content.profileImageUrl}
              alt={`${ownerName}'s profile`}
              fill
              sizes="(max-width: 700px) 90vw, 420px"
              unoptimized
            />
          ) : (
            <div className="portfolio-monogram" aria-hidden="true">
              {ownerName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <span className="portrait-orbit" aria-hidden="true" />
        </div>
      </section>

      {(site.content.location || socials.length > 0) && (
        <section className="portfolio-meta portfolio-container">
          <div>
            <small>CURRENTLY</small>
            <strong>{site.content.location || "Available worldwide"}</strong>
          </div>
          <div className="portfolio-socials">
            {socials.map(([label, url]) => (
              <a href={url} target="_blank" rel="noreferrer" key={label}>
                {label} ↗
              </a>
            ))}
          </div>
        </section>
      )}

      {site.content.about && (
        <section className="portfolio-about portfolio-container" id="about">
          <div className="portfolio-section-label">
            <span>01</span>
            <h2>About</h2>
          </div>
          <div className="portfolio-about-content">
            <p>{site.content.about}</p>
            {skills.length > 0 && (
              <div className="portfolio-skills">
                {skills.map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {site.content.projects.length > 0 && (
        <section className="portfolio-work portfolio-container" id="work">
          <div className="portfolio-section-label">
            <span>02</span>
            <h2>Selected work</h2>
          </div>
          <div className="portfolio-projects">
            {site.content.projects.map((project, index) => (
              <article key={`${project.name}-${index}`}>
                <div className="portfolio-project-topline">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <span>{project.tags}</span>
                </div>
                <div className="portfolio-project-shape" aria-hidden="true">
                  <span>{project.name.slice(0, 1)}</span>
                </div>
                <div className="portfolio-project-copy">
                  <h3>
                    {project.url ? (
                      <a href={project.url} target="_blank" rel="noreferrer">
                        {project.name || "Untitled project"} ↗
                      </a>
                    ) : (
                      project.name || "Untitled project"
                    )}
                  </h3>
                  <p>{project.description}</p>
                  {project.url && (
                    <small>{displayLink(project.url)}</small>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {site.content.experience.length > 0 && (
        <section className="portfolio-experience portfolio-container">
          <div className="portfolio-section-label">
            <span>03</span>
            <h2>Experience</h2>
          </div>
          <div className="portfolio-experience-list">
            {site.content.experience.map((experience, index) => (
              <article key={`${experience.company}-${experience.role}-${index}`}>
                <div>
                  <strong>{experience.role}</strong>
                  <span>{experience.company}</span>
                </div>
                <p>{experience.period}</p>
                <div className="portfolio-experience-description">
                  {experience.description}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <footer className="portfolio-footer">
        <div className="portfolio-container">
          <p className="portfolio-eyebrow">Have a good problem?</p>
          <h2>Let’s make something useful.</h2>
          {site.content.email ? (
            <a href={`mailto:${site.content.email}`}>
              {site.content.email} <span>↗</span>
            </a>
          ) : (
            <p>{ownerName}</p>
          )}
          <div className="portfolio-footer-bottom">
            <span>© {new Date().getFullYear()} {ownerName}</span>
            <Link href="/">Made with Portyfolio</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
