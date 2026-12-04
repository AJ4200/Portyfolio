import Link from "next/link";
import { CreateSiteForm } from "./create-site-form";
import { requireUser } from "@/lib/auth";
import { themes } from "@/lib/site";
import { countPublishedSites, listSites } from "@/lib/sites";

export const instant = false;

export const metadata = {
  title: "Your sites",
};

export default async function DashboardPage() {
  const user = await requireUser();
  const [sites, publishedCount] = await Promise.all([
    listSites(user.id),
    countPublishedSites(user.id),
  ]);

  return (
    <div className="dashboard-content">
      <section className="dashboard-intro">
        <div>
          <p className="eyebrow">Your workspace</p>
          <h1>Make something worth sharing.</h1>
          <p>
            Welcome back, {user.name}. You have {sites.length}{" "}
            {sites.length === 1 ? "site" : "sites"} and {publishedCount}{" "}
            published.
          </p>
        </div>
        <div className="profile-address">
          <small>YOUR PROFILE ADDRESS</small>
          <strong>portyfolio.app/{user.username}</strong>
        </div>
      </section>

      <section className="create-site-panel">
        <div>
          <p className="eyebrow">New direction</p>
          <h2>Create another site.</h2>
          <p>Use a separate site for another audience, role, or collection.</p>
        </div>
        <CreateSiteForm />
      </section>

      <section className="sites-section">
        <div className="sites-heading">
          <h2>Your sites</h2>
          <span>{sites.length.toString().padStart(2, "0")}</span>
        </div>
        {sites.length ? (
          <div className="site-grid">
            {sites.map((site, index) => {
              const selectedTheme =
                themes.find((option) => option.id === site.theme) ?? themes[0];
              return (
              <article className="site-card" key={site.id}>
                <div
                  className="site-card-preview"
                  style={{
                    backgroundColor: selectedTheme.colors.background,
                    backgroundImage: selectedTheme.colors.pattern,
                    color: selectedTheme.colors.foreground,
                  }}
                  aria-hidden="true"
                >
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <strong>{site.title}</strong>
                  <i />
                </div>
                <div className="site-card-body">
                  <div className="site-card-heading">
                    <div>
                      <h3>{site.title}</h3>
                      <p>/{user.username}/{site.slug}</p>
                    </div>
                    <span
                      className={`publish-badge ${site.isPublished ? "published" : ""}`}
                    >
                      {site.isPublished ? "Published" : "Draft"}
                    </span>
                  </div>
                  <div className="site-card-actions">
                    <Link className="button button-dark button-small" href={`/dashboard/sites/${site.id}`}>
                      Edit site
                    </Link>
                    {site.isPublished && (
                      <Link
                        className="button button-ghost button-small"
                        href={`/${user.username}/${site.slug}`}
                        target="_blank"
                      >
                        View ↗
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            ); })}
          </div>
        ) : (
          <div className="empty-sites">
            <span className="empty-sites-mark">P</span>
            <h3>Your first site starts here.</h3>
            <p>Name it above, then shape the content and look in the editor.</p>
          </div>
        )}
      </section>
    </div>
  );
}
