"use client";

import { useEffect } from "react";

export function PortfolioAnalytics({ siteId }: { siteId: string }) {
  useEffect(() => {
    if (navigator.doNotTrack === "1") return;
    let visitorId = localStorage.getItem("portyfolio.visitor");
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      localStorage.setItem("portyfolio.visitor", visitorId);
    }
    const width = window.innerWidth;
    const device = width < 640 ? "mobile" : width < 1024 ? "tablet" : "desktop";
    void fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        siteId,
        visitorId,
        referrer: document.referrer,
        device,
      }),
      keepalive: true,
    });
  }, [siteId]);
  return null;
}
