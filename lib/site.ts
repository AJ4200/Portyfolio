import type {
  FontId,
  SiteContent,
  SiteRecord,
  ThemeId,
} from "@/lib/types";
import { getFonts } from "@/lib/design-fonts";
import { getThemes } from "@/lib/design-themes";

export const RESERVED_USERNAMES = new Set([
  "admin",
  "api",
  "cache",
  "cookies",
  "dashboard",
  "eula",
  "legal",
  "login",
  "logout",
  "privacy",
  "signup",
  "terms",
]);

export const themes: Array<{
  id: ThemeId;
  name: string;
  description: string;
  colors: {
    background: string;
    foreground: string;
    muted: string;
    accent: string;
    surface: string;
    border: string;
    pattern: string;
  };
}> = getThemes().map((theme) => ({
  id: theme.name,
  name: theme.name,
  description: `${theme.primaryColor} · ${theme.secondaryColor}`,
  colors: {
    background: theme.background,
    foreground: theme.foreground,
    muted: theme.foreground,
    accent: theme.secondaryColor,
    surface: theme.primaryColor,
    border: theme.foreground,
    pattern: theme.background_pattern,
  },
}));

export const fonts: Array<{
  id: FontId;
  name: string;
  description: string;
  stack: string;
  sample: string;
}> = getFonts().map((font) => ({
  id: font.name,
  name: font.name,
  description: font.vibe,
  stack: `var(${font.cssVariable}), ${font.fallback}`,
  sample: font.sample,
}));

export function defaultSiteContent(name = ""): SiteContent {
  return {
    eyebrow: "Available for thoughtful work",
    headline: name ? `Hi, I'm ${name}.` : "I make ideas feel inevitable.",
    bio: "Designer, developer, and creative problem solver building useful things for the web.",
    location: "",
    email: "",
    website: "",
    github: "",
    linkedin: "",
    x: "",
    profileImageUrl: "",
    resumeUrl: "",
    about:
      "Share the story behind your work, what you care about, and the kind of problems you want to solve next.",
    skills: "Product design, Creative development, Strategy",
    projects: [],
    experience: [],
    testimonials: [],
    education: [],
    certifications: [],
    navOrder: ["work", "about", "experience", "contact"],
    contactEnabled: true,
    seoTitle: "",
    seoDescription: "",
    socialImageUrl: "",
    backgroundAnimation: "none",
    animationColorMode: "theme",
    animationCustomColor: "#8b5cf6",
    animationSecondaryColor: "#22d3ee",
    animationSpeed: "medium",
    animationIntensity: 60,
    profileFramePreset: "arch",
    profileFrameColorMode: "theme",
    profileFrameColor: "#c8f169",
    profileFrameBorderWidth: 0,
    profileFrameRotation: 0,
    profileFrameShadow: 0,
    profileFrameRadii: [48, 48, 8, 8],
  };
}

export function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function isTheme(value: unknown): value is ThemeId {
  return themes.some((theme) => theme.id === value);
}

export function isFont(value: unknown): value is FontId {
  return fonts.some((font) => font.id === value);
}

export function mergeSiteContent(
  content: Partial<SiteContent> | null | undefined,
  name = "",
): SiteContent {
  const fallback = defaultSiteContent(name);
  return {
    ...fallback,
    ...content,
    projects: Array.isArray(content?.projects)
      ? content.projects.map((project) => ({
          ...project,
          category: project.category ?? "web",
          mediaUrl: project.mediaUrl ?? "",
          imageUrl: project.imageUrl ?? "",
        }))
      : [],
    experience: Array.isArray(content?.experience)
      ? content.experience
      : [],
    testimonials: Array.isArray(content?.testimonials)
      ? content.testimonials
      : [],
    education: Array.isArray(content?.education) ? content.education : [],
    certifications: Array.isArray(content?.certifications)
      ? content.certifications
      : [],
    navOrder: Array.isArray(content?.navOrder)
      ? content.navOrder
      : fallback.navOrder,
    profileFrameRadii:
      Array.isArray(content?.profileFrameRadii) &&
      content.profileFrameRadii.length === 4
        ? (content.profileFrameRadii.slice(0, 4) as [
            number,
            number,
            number,
            number,
          ])
        : fallback.profileFrameRadii,
  };
}

export function normalizeSite(
  row: Record<string, unknown>,
  username?: string,
): SiteRecord & { username?: string } {
  const content =
    typeof row.content === "string"
      ? (JSON.parse(row.content) as Partial<SiteContent>)
      : (row.content as Partial<SiteContent>);

  return {
    id: String(row.id),
    userId: String(row.user_id),
    slug: String(row.slug),
    title: String(row.title),
    description: String(row.description ?? ""),
    isPublished: Boolean(row.is_published),
    theme: isTheme(row.theme) ? row.theme : "Vanilla",
    font: isFont(row.font) ? row.font : "Nunito",
    content: mergeSiteContent(content, username),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    ...(username ? { username } : {}),
  };
}
