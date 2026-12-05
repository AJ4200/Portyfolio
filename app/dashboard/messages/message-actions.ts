"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { ensureDatabase, getDatabase } from "@/lib/db";

export async function markMessageReadAction(formData: FormData) {
  const user = await requireUser();
  await ensureDatabase();
  const sql = getDatabase();
  await sql`
    UPDATE portyfolio_contact_messages
    SET read_at = NOW()
    WHERE id = ${String(formData.get("messageId"))}::uuid
      AND owner_id = ${user.id}::uuid
  `;
  revalidatePath("/dashboard/messages");
}
