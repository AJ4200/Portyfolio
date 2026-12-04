import { randomUUID } from "node:crypto";
import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const MAX_RESUME_SIZE = 15 * 1024 * 1024;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const kind = String(formData.get("kind") ?? "");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
  }

  const isImage =
    kind === "profile" &&
    ["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type);
  const isResume = kind === "resume" && file.type === "application/pdf";
  if (!isImage && !isResume) {
    return NextResponse.json(
      { error: "Profile images must be JPG, PNG, WebP, or AVIF; résumés must be PDF." },
      { status: 400 },
    );
  }

  const limit = isImage ? MAX_IMAGE_SIZE : MAX_RESUME_SIZE;
  if (file.size > limit) {
    return NextResponse.json(
      { error: `That file is too large. The limit is ${limit / 1024 / 1024} MB.` },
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

  return NextResponse.json({ url: blob.url });
}
