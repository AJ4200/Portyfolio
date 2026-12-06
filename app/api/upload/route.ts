import { randomUUID } from "node:crypto";
import { del, list, put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureDatabase, getDatabase } from "@/lib/db";
import { rateLimit, requestFingerprint } from "@/lib/rate-limit";

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const MAX_RESUME_SIZE = 15 * 1024 * 1024;
const STORAGE_QUOTA = 100 * 1024 * 1024;

async function storageUsed(userId: string) {
  let total = 0;
  let cursor: string | undefined;
  do {
    const result = await list({
      prefix: `portyfolio/${userId}/`,
      cursor,
    });
    total += result.blobs.reduce((sum, blob) => sum + blob.size, 0);
    cursor = result.cursor;
  } while (cursor);
  return total;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }

  return NextResponse.json({
    used: await storageUsed(user.id),
    limit: STORAGE_QUOTA,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const bucket = await rateLimit(
    `upload:${user.id}:${requestFingerprint(request)}`,
    30,
    3600,
  );
  if (!bucket.allowed) {
    return NextResponse.json(
      { error: "Too many uploads. Try again later." },
      { status: 429 },
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const kind = String(formData.get("kind") ?? "");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
  }

  const isImage =
    ["profile", "project"].includes(kind) &&
    ["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type);
  const isResume = kind === "resume" && file.type === "application/pdf";
  const isAudio =
    kind === "project-audio" &&
    ["audio/mpeg", "audio/wav", "audio/ogg", "audio/mp4"].includes(file.type);
  const isVideo =
    kind === "project-video" &&
    ["video/mp4", "video/webm", "video/quicktime"].includes(file.type);
  if (!isImage && !isResume && !isAudio && !isVideo) {
    return NextResponse.json(
      {
        error:
          "Use JPG/PNG/WebP/AVIF for images, MP3/WAV/OGG/M4A for audio, MP4/WebM/MOV for video, or PDF for résumés.",
      },
      { status: 400 },
    );
  }

  const limit = isAudio
    ? 30 * 1024 * 1024
    : isVideo
      ? 50 * 1024 * 1024
      : isImage
        ? MAX_IMAGE_SIZE
        : MAX_RESUME_SIZE;
  if (file.size > limit) {
    return NextResponse.json(
      { error: `That file is too large. The limit is ${limit / 1024 / 1024} MB.` },
      { status: 413 },
    );
  }

  const used = await storageUsed(user.id);
  if (used + file.size > STORAGE_QUOTA) {
    return NextResponse.json(
      {
        error: "Your 100 MB file quota is full. Remove an unused file first.",
      },
      { status: 413 },
    );
  }

  const extension = isResume
    ? "pdf"
    : file.type.split("/")[1].replace("jpeg", "jpg");
  const blob = await put(
    `portyfolio/${user.id}/${kind}/${randomUUID()}.${extension}`,
    file,
    {
      access: "public",
      contentType: file.type,
    },
  );

  return NextResponse.json({
    url: blob.url,
    used: used + file.size,
    limit: STORAGE_QUOTA,
  });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }

  const body = (await request.json()) as { url?: string };
  if (!body.url) {
    return NextResponse.json({ error: "No file was provided." }, { status: 400 });
  }

  let pathname: string;
  try {
    pathname = new URL(body.url).pathname;
  } catch {
    return NextResponse.json({ error: "Invalid file URL." }, { status: 400 });
  }
  if (!pathname.startsWith(`/portyfolio/${user.id}/`)) {
    return NextResponse.json({ error: "File is not owned by you." }, { status: 403 });
  }

  await ensureDatabase();
  const sql = getDatabase();
  const rows = await sql`
    SELECT COUNT(*)::int AS usage_count
    FROM portyfolio_sites
    WHERE user_id = ${user.id}::uuid
      AND (
        content->>'profileImageUrl' = ${body.url}
        OR content->>'resumeUrl' = ${body.url}
        OR content->'projects' @> ${JSON.stringify([
          { imageUrl: body.url },
        ])}::jsonb
        OR content->'projects' @> ${JSON.stringify([
          { mediaUrl: body.url },
        ])}::jsonb
      )
  `;
  const usageCount = Number(rows[0]?.usage_count ?? 0);
  if (usageCount > 1) {
    return NextResponse.json(
      { error: "This file is still used by another one of your sites." },
      { status: 409 },
    );
  }
  if (usageCount === 0) {
    return NextResponse.json(
      { error: "This file is not attached to one of your sites." },
      { status: 404 },
    );
  }

  await del(body.url);
  return NextResponse.json({
    deleted: true,
    used: await storageUsed(user.id),
    limit: STORAGE_QUOTA,
  });
}
