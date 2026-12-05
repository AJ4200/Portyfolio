"use client";

import { useState, type FormEvent } from "react";

export function PortfolioContactForm({ siteId }: { siteId: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form)),
    });
    const result = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(result.error ?? "The message could not be sent.");
      setStatus("error");
      return;
    }
    setStatus("sent");
    event.currentTarget.reset();
  }

  return (
    <form className="portfolio-contact-form" onSubmit={submit}>
      <input type="hidden" name="siteId" value={siteId} />
      <label className="contact-honeypot">
        <span>Company</span>
        <input name="company" tabIndex={-1} autoComplete="off" />
      </label>
      <label>
        <span>Your name</span>
        <input name="name" minLength={2} maxLength={100} required />
      </label>
      <label>
        <span>Email</span>
        <input name="email" type="email" maxLength={160} required />
      </label>
      <label className="contact-message">
        <span>Message</span>
        <textarea name="message" minLength={10} maxLength={3000} rows={5} required />
      </label>
      <button disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : "Send message ↗"}
      </button>
      {status === "sent" && <p role="status">Message sent successfully.</p>}
      {status === "error" && <p role="alert">{error}</p>}
    </form>
  );
}
