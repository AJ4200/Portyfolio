import { notFound } from "next/navigation";
import {
  dismissReportAction,
  unpublishReportedSiteAction,
} from "./moderation-actions";
import { requireUser } from "@/lib/auth";
import { ensureDatabase, getDatabase } from "@/lib/db";

export const instant = false;
export const metadata = { title: "Moderation queue" };

export default async function ModerationPage() {
  const user = await requireUser();
  if (!process.env.ADMIN_EMAIL || user.email !== process.env.ADMIN_EMAIL) {
    notFound();
  }
  await ensureDatabase();
  const sql = getDatabase();
  const reports = await sql`
    SELECT
      r.id, r.site_id, r.reason, r.details, r.created_at,
      s.title, s.slug, u.username
    FROM portyfolio_site_reports r
    JOIN portyfolio_sites s ON s.id = r.site_id
    JOIN portyfolio_users u ON u.id = s.user_id
    WHERE r.status = 'open'
    ORDER BY r.created_at ASC
  `;
  return (
    <div className="dashboard-content moderation-page">
      <section className="settings-heading">
        <p className="eyebrow">Admin queue</p>
        <h1>Keep published work safe.</h1>
        <p>Open site reports, oldest first.</p>
      </section>
      <div className="moderation-list">
        {reports.map((report) => (
          <article key={String(report.id)}>
            <div>
              <strong>{String(report.title)}</strong>
              <span>/{String(report.username)}/{String(report.slug)}</span>
              <small>{String(report.reason)}</small>
            </div>
            <p>{String(report.details || "No additional details.")}</p>
            <div>
              <form action={dismissReportAction}>
                <input type="hidden" name="reportId" value={String(report.id)} />
                <button className="button button-ghost button-small">Dismiss</button>
              </form>
              <form action={unpublishReportedSiteAction}>
                <input type="hidden" name="siteId" value={String(report.site_id)} />
                <button className="button button-dark button-small">Unpublish</button>
              </form>
            </div>
          </article>
        ))}
        {!reports.length && <p className="empty-inbox">The queue is clear.</p>}
      </div>
    </div>
  );
}
