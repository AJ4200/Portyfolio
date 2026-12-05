"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { ensureDatabase, getDatabase } from "@/lib/db";

async function requireModerator() {
  const user = await requireUser();
  if (!process.env.ADMIN_EMAIL || user.email !== process.env.ADMIN_EMAIL) {
    notFound();
  }
}

export async function dismissReportAction(formData: FormData) {
  await requireModerator();
  await ensureDatabase();
  const sql = getDatabase();
  await sql`
    UPDATE portyfolio_site_reports
    SET status = 'dismissed', reviewed_at = NOW()
    WHERE id = ${String(formData.get("reportId"))}::uuid
  `;
  revalidatePath("/dashboard/moderation");
}

export async function unpublishReportedSiteAction(formData: FormData) {
  await requireModerator();
  await ensureDatabase();
  const sql = getDatabase();
  await sql`
    UPDATE portyfolio_sites
    SET is_published = FALSE, updated_at = NOW()
    WHERE id = ${String(formData.get("siteId"))}::uuid
  `;
  await sql`
    UPDATE portyfolio_site_reports
    SET status = 'dismissed', reviewed_at = NOW()
    WHERE site_id = ${String(formData.get("siteId"))}::uuid
  `;
  revalidatePath("/dashboard/moderation");
}
