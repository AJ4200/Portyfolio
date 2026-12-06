import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import ReactMarkdown from "react-markdown";
import { PortfolioContactForm } from "@/components/portfolio-contact-form";
import { PortfolioAnalytics } from "@/components/portfolio-analytics";
import { ReportSite } from "@/components/report-site";
import { profileFrameStyle } from "@/lib/profile-frame";
import { fonts, themes } from "@/lib/site";
import type { SiteRecord } from "@/lib/types";

function displayLink(url: string) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

function videoEmbedUrl(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      return `https://www.youtube.com/embed/${parsed.pathname.slice(1)}`;
    }
    if (parsed.hostname.includes("youtube.com")) {
      const id = parsed.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : "";
    }
    if (parsed.hostname.includes("vimeo.com")) {
      const id = parsed.pathname.split("/").filter(Boolean).at(-1);
      return id ? `https://player.vimeo.com/video/${id}` : "";
    }
  } catch {
    return "";
  }
  return "";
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
    "--motion-primary":
      site.content.animationColorMode === "custom"
        ? site.content.animationCustomColor
        : theme.colors.accent,
    "--motion-secondary":
      site.content.animationColorMode === "custom"
        ? site.content.animationSecondaryColor
        : theme.colors.surface,
    "--motion-opacity": site.content.animationIntensity / 100,
    "--motion-duration":
      site.content.animationSpeed === "slow"
        ? "28s"
        : site.content.animationSpeed === "fast"
          ? "9s"
          : "17s",
    fontFamily: font.stack,
  } as CSSProperties;
  const navLabels: Record<string, string> = {
    work: "Work",
    about: "About",
    experience: "Experience",
    contact: "Contact",
  };
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: ownerName,
    description: site.content.bio,
    image: site.content.profileImageUrl || undefined,
    email: site.content.email
      ? `mailto:${site.content.email}`
      : undefined,
    url: site.content.website || undefined,
    sameAs: [
      site.content.github,
      site.content.linkedin,
      site.content.x,
    ].filter(Boolean),
  };

  return (
    <main className={`portfolio-site ${fontClassName ?? ""}`} style={variables}>
      <div
        className={`portfolio-background-motion motion-${site.content.backgroundAnimation} motion-${site.content.animationSpeed}`}
        aria-hidden="true"
      >
        <i />
        <i />
        <i />
        <b />
      </div>
      <PortfolioAnalytics siteId={site.id} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replaceAll("<", "\\u003c"),
        }}
      />
      <nav className="portfolio-nav portfolio-container">
        <Link href="#top" className="portfolio-wordmark">
          {ownerName}
          <span />
        </Link>
        <div>
          {site.content.navOrder.map((section) => (
            <a href={`#${section}`} key={section}>
              {navLabels[section] ?? section}
            </a>
          ))}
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
          <div
            className="profile-frame"
            style={profileFrameStyle(
              site.content,
              theme.colors.accent,
            )}
          >
            <div className="profile-frame-content">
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
            </div>
          </div>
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
            <div className="portfolio-markdown">
              <ReactMarkdown>{site.content.about}</ReactMarkdown>
            </div>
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
                  <span>{project.category || "other"}</span>
                  <span>{project.tags}</span>
                </div>
                <div className="portfolio-project-shape">
                  {project.category === "music" && project.mediaUrl ? (
                    <div className="project-audio-preview">
                      <span>♪</span>
                      <audio
                        controls
                        preload="metadata"
                        src={project.mediaUrl}
                        aria-label={`Play ${project.name}`}
                      />
                    </div>
                  ) : project.category === "video" && project.mediaUrl ? (
                    videoEmbedUrl(project.mediaUrl) ? (
                      <iframe
                        src={videoEmbedUrl(project.mediaUrl)}
                        title={project.name || "Project video"}
                        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        controls
                        preload="metadata"
                        poster={project.imageUrl || undefined}
                        src={project.mediaUrl}
                      />
                    )
                  ) : project.imageUrl || (project.category === "image" && project.mediaUrl) ? (
                    <Image
                      src={
                        project.imageUrl ||
                        (project.category === "image" ? project.mediaUrl : "")
                      }
                      alt=""
                      fill
                      sizes="(max-width: 800px) 90vw, 520px"
                      unoptimized
                    />
                  ) : (
                    <span>{project.name.slice(0, 1) || "P"}</span>
                  )}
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
        <section className="portfolio-experience portfolio-container" id="experience">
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

      {site.content.testimonials.length > 0 && (
        <section className="portfolio-testimonials portfolio-container">
          <div className="portfolio-section-label">
            <span>04</span>
            <h2>Kind words</h2>
          </div>
          <div>
            {site.content.testimonials.map((testimonial, index) => (
              <blockquote key={`${testimonial.name}-${index}`}>
                <p>“{testimonial.quote}”</p>
                <footer>
                  <strong>{testimonial.name}</strong>
                  <span>{testimonial.role}</span>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}

      {(site.content.education.length > 0 ||
        site.content.certifications.length > 0) && (
        <section className="portfolio-credentials portfolio-container">
          <div className="portfolio-section-label">
            <span>05</span>
            <h2>Education & credentials</h2>
          </div>
          <div className="portfolio-credential-list">
            {site.content.education.map((item, index) => (
              <article key={`education-${index}`}>
                <strong>{item.qualification}</strong>
                <span>{item.institution}</span>
                <time>{item.period}</time>
              </article>
            ))}
            {site.content.certifications.map((item, index) => (
              <article key={`certification-${index}`}>
                <strong>
                  {item.url ? (
                    <a href={item.url} target="_blank" rel="noreferrer">
                      {item.name} ↗
                    </a>
                  ) : (
                    item.name
                  )}
                </strong>
                <span>{item.issuer}</span>
                <time>{item.year}</time>
              </article>
            ))}
          </div>
        </section>
      )}

      {site.content.contactEnabled && (
        <section className="portfolio-contact portfolio-container" id="contact">
          <div className="portfolio-section-label">
            <span>06</span>
            <h2>Send a message</h2>
          </div>
          <PortfolioContactForm siteId={site.id} />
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
          <ReportSite siteId={site.id} />
        </div>
      </footer>
    </main>
  );
}
