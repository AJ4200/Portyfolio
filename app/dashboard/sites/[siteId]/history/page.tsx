import Link from "next/link";
import { notFound } from "next/navigation";
import { restoreSiteRevisionAction } from "@/app/dashboard/site-actions";
import { requireUser } from "@/lib/auth";
import { ensureDatabase, getDatabase } from "@/lib/db";
import { getOwnedSite } from "@/lib/sites";

export const instant = false;

export default async function SiteHistoryPage({
  params,
}: {
  params: Promise<{ siteId: string }>;
}) {
  const user = await requireUser();
  const { siteId } = await params;
  const site = await getOwnedSite(user.id, siteId);
  if (!site) notFound();
  await ensureDatabase();
  const sql = getDatabase();
  const revisions = await sql`
    SELECT id, snapshot, created_at
    FROM portyfolio_site_revisions
    WHERE site_id = ${siteId}::uuid AND user_id = ${user.id}::uuid
    ORDER BY created_at DESC
    LIMIT 20
  `;
  return (
    <div className="dashboard-content history-page">
      <div className="history-heading">
        <div>
          <Link href={`/dashboard/sites/${site.id}`}>← Back to editor</Link>
          <h1>Version history</h1>
          <p>Restore a snapshot from the last 20 saved changes.</p>
        </div>
      </div>
      <div className="revision-list">
        {revisions.map((revision, index) => {
          const snapshot = revision.snapshot as {
            title: string;
            isPublished: boolean;
            theme: string;
          };
          return (
            <article key={String(revision.id)}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <strong>{snapshot.title}</strong>
                <small>
                  {new Date(String(revision.created_at)).toLocaleString()} ·{" "}
                  {snapshot.theme} ·{" "}
                  {snapshot.isPublished ? "Published" : "Draft"}
                </small>
              </div>
              <form action={restoreSiteRevisionAction}>
                <input type="hidden" name="siteId" value={site.id} />
                <input
                  type="hidden"
                  name="revisionId"
                  value={String(revision.id)}
                />
                <button className="button button-ghost button-small">
                  Restore
                </button>
              </form>
            </article>
          );
        })}
        {!revisions.length && (
          <p className="empty-inbox">
            Your first version is recorded after the next save.
          </p>
        )}
      </div>
    </div>
  );
}
