"use client";

import { useState, type FormEvent } from "react";

export function ReportSite({ siteId }: { siteId: string }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form)),
    });
    const result = (await response.json()) as { error?: string };
    setMessage(response.ok ? "Report received. Thank you." : result.error ?? "Report failed.");
    if (response.ok) {
      event.currentTarget.reset();
    }
  }

  return (
    <div className="portfolio-report">
      <button type="button" onClick={() => setOpen((current) => !current)}>
        Report this site
      </button>
      {open && (
        <form onSubmit={submit}>
          <input type="hidden" name="siteId" value={siteId} />
          <select name="reason" required aria-label="Report reason">
            <option value="">Choose a reason</option>
            <option value="abuse">Abuse or harmful content</option>
            <option value="copyright">Copyright concern</option>
            <option value="impersonation">Impersonation</option>
            <option value="spam">Spam or deceptive links</option>
            <option value="other">Other</option>
          </select>
          <textarea name="details" maxLength={1200} placeholder="Optional details" />
          <button type="submit">Send report</button>
          {message && <span role="status">{message}</span>}
        </form>
      )}
    </div>
  );
}
