import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getAnalyticsSummary } from "@/lib/sites";

export const instant = false;
export const metadata = { title: "Portfolio analytics" };

export default async function AnalyticsPage() {
  const user = await requireUser();
  const analytics = await getAnalyticsSummary(user.id);
  const total = analytics.sites.reduce((sum, site) => sum + site.visits, 0);
  return (
    <div className="dashboard-content analytics-page">
      <section className="settings-heading">
        <p className="eyebrow">Last 30 days</p>
        <h1>Know what’s finding an audience.</h1>
        <p>Cookieless, privacy-first daily visitor counts. No IP addresses.</p>
      </section>
      <section className="analytics-total">
        <span>Daily unique visits</span>
        <strong>{total.toLocaleString()}</strong>
        <small>One visitor is counted once per site, per day.</small>
      </section>
      <div className="analytics-grid">
        <section>
          <h2>Portfolio performance</h2>
          <div className="analytics-table">
            {analytics.sites.map((site) => (
              <div key={site.id}>
                <span>{site.title}</span>
                <Link href={`/dashboard/sites/${site.id}`}>/{site.slug}</Link>
                <strong>{site.visits}</strong>
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2>Top referrers</h2>
          <div className="analytics-table">
            {analytics.referrers.map((source) => (
              <div key={source.source}>
                <span>{source.source}</span>
                <strong>{source.visits}</strong>
              </div>
            ))}
            {!analytics.referrers.length && <p>No referral data yet.</p>}
          </div>
          <h2>Devices</h2>
          <div className="analytics-table compact">
            {analytics.devices.map((device) => (
              <div key={device.device}>
                <span>{device.device}</span>
                <strong>{device.visits}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
