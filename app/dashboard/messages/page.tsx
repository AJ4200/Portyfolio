import { markMessageReadAction } from "./message-actions";
import { requireUser } from "@/lib/auth";
import { ensureDatabase, getDatabase } from "@/lib/db";

export const instant = false;
export const metadata = { title: "Contact messages" };

export default async function MessagesPage() {
  const user = await requireUser();
  await ensureDatabase();
  const sql = getDatabase();
  const messages = await sql`
    SELECT m.id, m.name, m.email, m.message, m.read_at, m.created_at, s.title
    FROM portyfolio_contact_messages m
    JOIN portyfolio_sites s ON s.id = m.site_id
    WHERE m.owner_id = ${user.id}::uuid
    ORDER BY m.created_at DESC
    LIMIT 100
  `;
  return (
    <div className="dashboard-content messages-page">
      <section className="settings-heading">
        <p className="eyebrow">Portfolio inbox</p>
        <h1>Messages from your work.</h1>
        <p>Contact forms only deliver for published sites.</p>
      </section>
      <div className="message-list">
        {messages.map((message) => (
          <article
            className={message.read_at ? "read" : ""}
            key={String(message.id)}
          >
            <div>
              <strong>{String(message.name)}</strong>
              <span>{String(message.email)}</span>
              <small>{String(message.title)}</small>
            </div>
            <p>{String(message.message)}</p>
            <div className="message-meta">
              <time>{new Date(String(message.created_at)).toLocaleString()}</time>
              {!message.read_at && (
                <form action={markMessageReadAction}>
                  <input type="hidden" name="messageId" value={String(message.id)} />
                  <button>Mark read</button>
                </form>
              )}
            </div>
          </article>
        ))}
        {!messages.length && <p className="empty-inbox">No messages yet.</p>}
      </div>
    </div>
  );
}
