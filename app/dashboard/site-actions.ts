"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { ensureDatabase, getDatabase } from "@/lib/db";
import {
  isFont,
  isTheme,
  slugify,
} from "@/lib/site";
import { createSite, deleteSite } from "@/lib/sites";
import type {
  Certification,
  Education,
  Experience,
  Project,
  SiteContent,
  Testimonial,
} from "@/lib/types";
import { cleanUrl, isSiteSlug } from "@/lib/validation";
import { isEmail } from "@/lib/validation";

export type SiteFormState = {
  error?: string;
  message?: string;
};

export async function createSiteAction(
  _previousState: SiteFormState,
  formData: FormData,
): Promise<SiteFormState> {
  const user = await requireUser();
  const title = String(formData.get("title") ?? "").trim();
  const slug = slugify(String(formData.get("slug") || title));

  if (title.length < 2 || title.length > 80) {
    return { error: "Give the site a title between 2 and 80 characters." };
  }
  if (!isSiteSlug(slug)) {
    return {
      error: "Use 3–48 lowercase letters, numbers, or hyphens for the site URL.",
    };
  }

  await ensureDatabase();
  const sql = getDatabase();
  const existing = await sql`
    SELECT id
    FROM portyfolio_sites
    WHERE user_id = ${user.id}::uuid AND slug = ${slug}
    LIMIT 1
  `;
  if (existing.length) {
    return { error: "You already have a site with that address." };
  }

  const site = await createSite(user.id, user.name, slug, title);
  revalidatePath("/dashboard");
  redirect(`/dashboard/sites/${site.id}`);
}

function parseProjects(raw: string): Project[] {
  try {
    const values: unknown = JSON.parse(raw);
    if (!Array.isArray(values)) return [];
    return values
      .filter((value): value is Record<string, unknown> => !!value)
      .slice(0, 12)
      .map((value) => ({
        category: [
          "web",
          "music",
          "image",
          "video",
          "writing",
          "other",
        ].includes(String(value.category))
          ? (String(value.category) as Project["category"])
          : "other",
        name: String(value.name ?? "").slice(0, 100),
        description: String(value.description ?? "").slice(0, 500),
        url: value.url ? cleanUrl(String(value.url)) : "",
        tags: String(value.tags ?? "").slice(0, 200),
        imageUrl: String(value.imageUrl ?? "").slice(0, 1000),
        mediaUrl: value.mediaUrl ? cleanUrl(String(value.mediaUrl)) : "",
      }));
  } catch {
    return [];
  }
}

function parseExperience(raw: string): Experience[] {
  try {
    const values: unknown = JSON.parse(raw);
    if (!Array.isArray(values)) return [];
    return values
      .filter((value): value is Record<string, unknown> => !!value)
      .slice(0, 12)
      .map((value) => ({
        role: String(value.role ?? "").slice(0, 100),
        company: String(value.company ?? "").slice(0, 100),
        period: String(value.period ?? "").slice(0, 100),
        description: String(value.description ?? "").slice(0, 500),
      }));
  } catch {
    return [];
  }
}

function parseTestimonials(raw: string): Testimonial[] {
    const values = JSON.parse(raw) as unknown;
    return Array.isArray(values)
      ? values.slice(0, 12).map((value) => {
          const item = value as Record<string, unknown>;
          return {
            quote: String(item.quote ?? "").slice(0, 700),
            name: String(item.name ?? "").slice(0, 100),
            role: String(item.role ?? "").slice(0, 140),
          };
        })
      : [];
}

function parseEducation(raw: string): Education[] {
    const values = JSON.parse(raw) as unknown;
    return Array.isArray(values)
      ? values.slice(0, 8).map((value) => {
          const item = value as Record<string, unknown>;
          return {
            qualification: String(item.qualification ?? "").slice(0, 140),
            institution: String(item.institution ?? "").slice(0, 140),
            period: String(item.period ?? "").slice(0, 100),
          };
        })
      : [];
}

function parseCertifications(raw: string): Certification[] {
    const values = JSON.parse(raw) as unknown;
    return Array.isArray(values)
      ? values.slice(0, 12).map((value) => {
          const item = value as Record<string, unknown>;
          return {
            name: String(item.name ?? "").slice(0, 140),
            issuer: String(item.issuer ?? "").slice(0, 140),
            year: String(item.year ?? "").slice(0, 60),
            url: item.url ? cleanUrl(String(item.url)) : "",
          };
        })
      : [];
}

export async function saveSiteAction(
  _previousState: SiteFormState,
  formData: FormData,
): Promise<SiteFormState> {
  const user = await requireUser();
  const siteId = String(formData.get("siteId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const slug = slugify(String(formData.get("slug") ?? ""));
  const theme = String(formData.get("theme") ?? "Vanilla");
  const font = String(formData.get("font") ?? "Nunito");

  if (!title || title.length > 80 || !isSiteSlug(slug)) {
    return { error: "Check the site title and URL before saving." };
  }
  if (!isTheme(theme) || !isFont(font)) {
    return { error: "Choose a valid theme and font." };
  }

  await ensureDatabase();
  const sql = getDatabase();
  await sql`
    INSERT INTO portyfolio_site_revisions (site_id, user_id, snapshot)
    SELECT
      s.id,
      s.user_id,
      jsonb_build_object(
        'title', s.title,
        'slug', s.slug,
        'description', s.description,
        'isPublished', s.is_published,
        'theme', s.theme,
        'font', s.font,
        'content', s.content
      )
    FROM portyfolio_sites s
    WHERE s.id = ${siteId}::uuid
      AND s.user_id = ${user.id}::uuid
      AND NOT EXISTS (
        SELECT 1
        FROM portyfolio_site_revisions r
        WHERE r.site_id = s.id
          AND r.created_at > NOW() - INTERVAL '5 minutes'
      )
  `;

  let content: SiteContent;
  try {
    content = {
      eyebrow: String(formData.get("eyebrow") ?? "").slice(0, 100),
      headline: String(formData.get("headline") ?? "").slice(0, 180),
      bio: String(formData.get("bio") ?? "").slice(0, 600),
      location: String(formData.get("location") ?? "").slice(0, 100),
      email: String(formData.get("email") ?? "").slice(0, 160),
      website: cleanUrl(String(formData.get("website") ?? "")),
      github: cleanUrl(String(formData.get("github") ?? "")),
      linkedin: cleanUrl(String(formData.get("linkedin") ?? "")),
      x: cleanUrl(String(formData.get("x") ?? "")),
      profileImageUrl: String(
        formData.get("profileImageUrl") ?? "",
      ).slice(0, 1000),
      resumeUrl: String(formData.get("resumeUrl") ?? "").slice(0, 1000),
      about: String(formData.get("about") ?? "").slice(0, 2000),
      skills: String(formData.get("skills") ?? "").slice(0, 500),
      projects: parseProjects(String(formData.get("projects") ?? "[]")),
      experience: parseExperience(
        String(formData.get("experience") ?? "[]"),
      ),
      testimonials: parseTestimonials(
        String(formData.get("testimonials") ?? "[]"),
      ),
      education: parseEducation(String(formData.get("education") ?? "[]")),
      certifications: parseCertifications(
        String(formData.get("certifications") ?? "[]"),
      ),
      navOrder: String(formData.get("navOrder") ?? "")
        .split(",")
        .filter(Boolean)
        .slice(0, 6),
      contactEnabled: formData.get("contactEnabled") === "on",
      seoTitle: String(formData.get("seoTitle") ?? "").slice(0, 70),
      seoDescription: String(formData.get("seoDescription") ?? "").slice(
        0,
        180,
      ),
      socialImageUrl: cleanUrl(String(formData.get("socialImageUrl") ?? "")),
      backgroundAnimation: [
        "none",
        "aurora",
        "orbs",
        "grid",
        "waves",
        "stars",
        "noise",
        "ribbons",
        "hexagons",
        "confetti",
        "bubbles",
        "spotlight",
        "pulse",
        "scanlines",
        "rain",
        "snow",
        "fireflies",
        "topography",
        "marquee",
        "constellation",
        "prism",
        "liquid",
        "squares",
        "rings",
        "streaks",
      ].includes(String(formData.get("backgroundAnimation")))
        ? (String(
            formData.get("backgroundAnimation"),
          ) as SiteContent["backgroundAnimation"])
        : "none",
      animationColorMode:
        formData.get("animationColorMode") === "custom" ? "custom" : "theme",
      animationCustomColor: /^#[0-9a-f]{6}$/i.test(
        String(formData.get("animationCustomColor") ?? ""),
      )
        ? String(formData.get("animationCustomColor"))
        : "#8b5cf6",
      animationSecondaryColor: /^#[0-9a-f]{6}$/i.test(
        String(formData.get("animationSecondaryColor") ?? ""),
      )
        ? String(formData.get("animationSecondaryColor"))
        : "#22d3ee",
      animationSpeed: ["slow", "medium", "fast"].includes(
        String(formData.get("animationSpeed")),
      )
        ? (String(
            formData.get("animationSpeed"),
          ) as SiteContent["animationSpeed"])
        : "medium",
      animationIntensity: Math.min(
        100,
        Math.max(
          10,
          Number.parseInt(
            String(formData.get("animationIntensity") ?? "60"),
            10,
          ) || 60,
        ),
      ),
      profileFramePreset: [
          "arch",
          "circle",
          "rounded",
          "organic",
          "diamond",
          "squircle",
          "custom",
        ].includes(String(formData.get("profileFramePreset")))
          ? (String(
              formData.get("profileFramePreset"),
            ) as SiteContent["profileFramePreset"])
          : "arch",
        profileFrameColorMode:
          formData.get("profileFrameColorMode") === "custom" ? "custom" : "theme",
        profileFrameColor: /^#[0-9a-f]{6}$/i.test(
          String(formData.get("profileFrameColor") ?? ""),
        )
          ? String(formData.get("profileFrameColor"))
          : "#c8f169",
        profileFrameBorderWidth: Math.min(
          24,
          Math.max(
            0,
            Number.parseInt(
              String(formData.get("profileFrameBorderWidth") ?? "0"),
              10,
            ) || 0,
          ),
        ),
        profileFrameRotation: Math.min(
          12,
          Math.max(
            -12,
            Number.parseInt(
              String(formData.get("profileFrameRotation") ?? "0"),
              10,
            ) || 0,
          ),
        ),
        profileFrameShadow: Math.min(
          40,
          Math.max(
            0,
            Number.parseInt(
              String(formData.get("profileFrameShadow") ?? "0"),
              10,
            ) || 0,
          ),
        ),
        profileFrameRadii: String(formData.get("profileFrameRadii") ?? "")
          .split(",")
          .map((value) =>
            Math.min(50, Math.max(0, Number.parseInt(value, 10) || 0)),
          )
          .concat([0, 0, 0, 0])
          .slice(0, 4) as [number, number, number, number],
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Check the links provided.",
    };
  }

  if (formData.get("isPublished") === "on") {
    if (!content.headline.trim() || !content.bio.trim()) {
      return {
        error: "Add a headline and short introduction before publishing.",
      };
    }
    if (content.email && !isEmail(content.email)) {
      return { error: "Enter a valid contact email before publishing." };
    }
  }

  const existing = await sql`
    SELECT id
    FROM portyfolio_sites
    WHERE user_id = ${user.id}::uuid
      AND slug = ${slug}
      AND id <> ${siteId}::uuid
    LIMIT 1
  `;
  if (existing.length) {
    return { error: "Another one of your sites already uses that URL." };
  }

  const rows = await sql`
    UPDATE portyfolio_sites
    SET
      slug = ${slug},
      title = ${title},
      description = ${String(formData.get("description") ?? "").slice(0, 180)},
      is_published = ${formData.get("isPublished") === "on"},
      theme = ${theme},
      font = ${font},
      content = ${JSON.stringify(content)}::jsonb,
      updated_at = NOW()
    WHERE id = ${siteId}::uuid AND user_id = ${user.id}::uuid
    RETURNING id
  `;

  if (!rows.length) return { error: "That site no longer exists." };
  await sql`
    DELETE FROM portyfolio_site_revisions
    WHERE site_id = ${siteId}::uuid
      AND id NOT IN (
        SELECT id
        FROM portyfolio_site_revisions
        WHERE site_id = ${siteId}::uuid
        ORDER BY created_at DESC
        LIMIT 20
      )
  `;

  revalidatePath(`/dashboard/sites/${siteId}`);
  revalidatePath(`/${user.username}/${slug}`);
  return { message: "Changes saved." };
}

export async function deleteSiteAction(formData: FormData) {
  const user = await requireUser();
  const siteId = String(formData.get("siteId") ?? "");
  await deleteSite(user.id, siteId);
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function restoreSiteRevisionAction(formData: FormData) {
  const user = await requireUser();
  const siteId = String(formData.get("siteId") ?? "");
  const revisionId = String(formData.get("revisionId") ?? "");
  await ensureDatabase();
  const sql = getDatabase();
  const rows = await sql`
    UPDATE portyfolio_sites s
    SET
      title = r.snapshot->>'title',
      slug = r.snapshot->>'slug',
      description = r.snapshot->>'description',
      is_published = (r.snapshot->>'isPublished')::boolean,
      theme = r.snapshot->>'theme',
      font = r.snapshot->>'font',
      content = r.snapshot->'content',
      updated_at = NOW()
    FROM portyfolio_site_revisions r
    WHERE s.id = ${siteId}::uuid
      AND s.user_id = ${user.id}::uuid
      AND r.id = ${revisionId}::uuid
      AND r.site_id = s.id
    RETURNING s.id
  `;
  if (!rows.length) return;
  revalidatePath(`/dashboard/sites/${siteId}`);
  redirect(`/dashboard/sites/${siteId}`);
}

export async function duplicateSiteAction(formData: FormData) {
  const user = await requireUser();
  const siteId = String(formData.get("siteId") ?? "");
  await ensureDatabase();
  const sql = getDatabase();
  const source = await sql`
    SELECT slug
    FROM portyfolio_sites
    WHERE id = ${siteId}::uuid AND user_id = ${user.id}::uuid
    LIMIT 1
  `;
  const sourceSlug = String(source[0]?.slug ?? "site");
  let copiedSlug = `${sourceSlug}-copy`.slice(0, 48);
  let attempt = 2;
  while (true) {
    const used = await sql`
      SELECT id FROM portyfolio_sites
      WHERE user_id = ${user.id}::uuid AND slug = ${copiedSlug}
      LIMIT 1
    `;
    if (!used.length) break;
    copiedSlug = `${sourceSlug}-copy-${attempt++}`.slice(0, 48);
  }
  const rows = await sql`
    INSERT INTO portyfolio_sites (
      user_id, slug, title, description, is_published, theme, font, content
    )
    SELECT
      user_id, ${copiedSlug}, title || ' (copy)', description, FALSE,
      theme, font, content
    FROM portyfolio_sites
    WHERE id = ${siteId}::uuid AND user_id = ${user.id}::uuid
    RETURNING id
  `;
  if (!rows[0]) return;
  redirect(`/dashboard/sites/${rows[0].id}`);
}

export async function transferSiteContentAction(formData: FormData) {
  const user = await requireUser();
  const sourceId = String(formData.get("sourceSiteId") ?? "");
  const targetId = String(formData.get("targetSiteId") ?? "");
  if (sourceId === targetId) return;
  await ensureDatabase();
  const sql = getDatabase();
  await sql`
    UPDATE portyfolio_sites target
    SET
      content = source.content,
      theme = source.theme,
      font = source.font,
      updated_at = NOW()
    FROM portyfolio_sites source
    WHERE target.id = ${targetId}::uuid
      AND target.user_id = ${user.id}::uuid
      AND source.id = ${sourceId}::uuid
      AND source.user_id = ${user.id}::uuid
  `;
  revalidatePath(`/dashboard/sites/${targetId}`);
  redirect(`/dashboard/sites/${targetId}`);
}
