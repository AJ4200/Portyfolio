"use client";

import Link from "next/link";
import {
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
} from "react";
import {
  deleteSiteAction,
  duplicateSiteAction,
  saveSiteAction,
  transferSiteContentAction,
  type SiteFormState,
} from "@/app/dashboard/site-actions";
import { fonts, themes } from "@/lib/site";
import type {
  Experience,
  FontId,
  Project,
  SiteContent,
  SiteRecord,
  ThemeId,
} from "@/lib/types";
import { profileFrameStyle } from "@/lib/profile-frame";

type Props = {
  site: SiteRecord;
  username: string;
  onboarding?: boolean;
  fontClasses: Record<string, string>;
  ownedSites: SiteRecord[];
};

type EditorSnapshot = {
  title: string;
  slug: string;
  description: string;
  theme: ThemeId;
  font: FontId;
  isPublished: boolean;
  content: SiteContent;
};

const initialState: SiteFormState = {};

async function cropProfileImage(file: File) {
  const bitmap = await createImageBitmap(file);
  const size = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Image processing is unavailable.");
  context.drawImage(
    bitmap,
    (bitmap.width - size) / 2,
    (bitmap.height - size) / 2,
    size,
    size,
    0,
    0,
    512,
    512,
  );
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error("Crop failed."))),
      "image/webp",
      0.88,
    );
  });
  return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.webp`, {
    type: "image/webp",
  });
}

function uploadWithProgress(
  formData: FormData,
  onProgress: (progress: number) => void,
) {
  return new Promise<{ url?: string; used?: number; limit?: number; error?: string }>(
    (resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open("POST", "/api/upload");
      request.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };
      request.onload = () => {
        try {
          resolve(JSON.parse(request.responseText));
        } catch {
          reject(new Error("The upload response was invalid."));
        }
      };
      request.onerror = () => reject(new Error("The upload did not complete."));
      request.send(formData);
    },
  );
}

function contrastRatio(foreground: string, background: string) {
  const luminance = (hex: string) => {
    const channels = hex
      .replace("#", "")
      .match(/.{2}/g)
      ?.map((value) => {
        const channel = Number.parseInt(value, 16) / 255;
        return channel <= 0.03928
          ? channel / 12.92
          : ((channel + 0.055) / 1.055) ** 2.4;
      }) ?? [1, 1, 1];
    return (
      channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
    );
  };
  const light = Math.max(luminance(foreground), luminance(background));
  const dark = Math.min(luminance(foreground), luminance(background));
  return (light + 0.05) / (dark + 0.05);
}

export function SiteEditor({
  site,
  username,
  onboarding = false,
  fontClasses,
  ownedSites,
}: Props) {
  const [state, action, pending] = useActionState(
    saveSiteAction,
    initialState,
  );
  const [title, setTitle] = useState(site.title);
  const [slug, setSlug] = useState(site.slug);
  const [description, setDescription] = useState(site.description);
  const [theme, setTheme] = useState<ThemeId>(site.theme);
  const [font, setFont] = useState<FontId>(site.font);
  const [isPublished, setIsPublished] = useState(site.isPublished);
  const [content, setContent] = useState<SiteContent>(site.content);
  const [themeSearch, setThemeSearch] = useState("");
  const [themePage, setThemePage] = useState(0);
  const [themeFilter, setThemeFilter] = useState<
    "all" | "favorites" | "recent"
  >("all");
  const [fontSearch, setFontSearch] = useState("");
  const [favoriteThemes, setFavoriteThemes] = useState<string[]>([]);
  const [recentThemes, setRecentThemes] = useState<string[]>([]);
  const [favoriteFonts, setFavoriteFonts] = useState<string[]>([]);
  const [recentFonts, setRecentFonts] = useState<string[]>([]);
  const [uploading, setUploading] = useState<
    | "profile"
    | "resume"
    | "project"
    | "project-audio"
    | "project-video"
    | null
  >(
    null,
  );
  const [uploadError, setUploadError] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [storageUsage, setStorageUsage] = useState({ used: 0, limit: 100 * 1024 * 1024 });
  const [showOnboarding, setShowOnboarding] = useState(onboarding);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [autosaveError, setAutosaveError] = useState("");
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [autosavePending, startAutosave] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const past = useRef<EditorSnapshot[]>([]);
  const future = useRef<EditorSnapshot[]>([]);
  const draggedProject = useRef<number | null>(null);
  const draggedExperience = useRef<number | null>(null);
  const selectedTheme =
    themes.find((option) => option.id === theme) ?? themes[0];
  const visibleThemes = themes.filter((option) => {
    if (!option.name.toLowerCase().includes(themeSearch.toLowerCase())) {
      return false;
    }
    if (themeFilter === "favorites") return favoriteThemes.includes(option.id);
    if (themeFilter === "recent") return recentThemes.includes(option.id);
    return true;
  });
  const themesPerPage = 12;
  const themePageCount = Math.max(
    1,
    Math.ceil(visibleThemes.length / themesPerPage),
  );
  const activeThemePage = Math.min(themePage, themePageCount - 1);
  const paginatedThemes = visibleThemes.slice(
    activeThemePage * themesPerPage,
    (activeThemePage + 1) * themesPerPage,
  );
  const visibleFonts = [...fonts]
    .filter(
      (option) =>
        option.id === font ||
        option.name.toLowerCase().includes(fontSearch.toLowerCase()),
    )
    .sort((left, right) => {
      const leftScore =
        (favoriteFonts.includes(left.id) ? 100 : 0) +
        (recentFonts.includes(left.id) ? 10 : 0);
      const rightScore =
        (favoriteFonts.includes(right.id) ? 100 : 0) +
        (recentFonts.includes(right.id) ? 10 : 0);
      return rightScore - leftScore;
    });
  const themeContrast = contrastRatio(
    selectedTheme.colors.foreground,
    selectedTheme.colors.background,
  );
  const publishChecks = [
    { label: "Site title", valid: Boolean(title.trim()) },
    { label: "Headline", valid: Boolean(content.headline.trim()) },
    { label: "Introduction", valid: Boolean(content.bio.trim()) },
    { label: "Contact email", valid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(content.email) },
    { label: "About story", valid: Boolean(content.about.trim()) },
    { label: "At least one project", valid: content.projects.length > 0 },
  ];
  const publishReady = publishChecks.every((check) => check.valid);
  const [copied, setCopied] = useState(false);

  const snapshot = useMemo<EditorSnapshot>(
    () => ({
      title,
      slug,
      description,
      theme,
      font,
      isPublished,
      content,
    }),
    [content, description, font, isPublished, slug, theme, title],
  );
  const fingerprint = JSON.stringify(snapshot);
  const [savedFingerprint, setSavedFingerprint] = useState(fingerprint);
  const isDirty = fingerprint !== savedFingerprint;
  const saveStatus = autosavePending
    ? "Saving…"
    : autosaveError || state.error || (isDirty ? "Unsaved changes" : "All changes saved");

  useEffect(() => {
    queueMicrotask(() => {
      setFavoriteThemes(
        JSON.parse(localStorage.getItem("portyfolio.favorite-themes") ?? "[]"),
      );
      setRecentThemes(
        JSON.parse(localStorage.getItem("portyfolio.recent-themes") ?? "[]"),
      );
      setFavoriteFonts(
        JSON.parse(localStorage.getItem("portyfolio.favorite-fonts") ?? "[]"),
      );
      setRecentFonts(
        JSON.parse(localStorage.getItem("portyfolio.recent-fonts") ?? "[]"),
      );
    });
  }, []);

  useEffect(() => {
    fetch("/api/upload", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((usage: { used: number; limit: number } | null) => {
        if (usage) setStorageUsage(usage);
      });
  }, []);

  useEffect(() => {
    const protectEdits = (event: BeforeUnloadEvent) => {
      if (!isDirty) return;
      event.preventDefault();
    };
    window.addEventListener("beforeunload", protectEdits);
    return () => window.removeEventListener("beforeunload", protectEdits);
  }, [isDirty]);

  useEffect(() => {
    if (!isDirty || pending || autosavePending) return;
    const timer = window.setTimeout(() => {
      const form = formRef.current;
      if (!form) return;
      startAutosave(async () => {
        const result = await saveSiteAction(
          initialState,
          new FormData(form),
        );
        if (result.message) {
          setSavedFingerprint(fingerprint);
          setAutosaveError("");
        } else {
          setAutosaveError(result.error ?? "Autosave failed");
        }
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [autosavePending, fingerprint, isDirty, pending]);

  useEffect(() => {
    if (state.message) {
      queueMicrotask(() => {
        setSavedFingerprint(fingerprint);
        setAutosaveError("");
      });
    }
  }, [fingerprint, state.message]);

  function rememberChange() {
    past.current = [...past.current.slice(-29), snapshot];
    future.current = [];
    setCanUndo(true);
    setCanRedo(false);
  }

  function savePreference(key: string, values: string[]) {
    localStorage.setItem(key, JSON.stringify(values));
  }

  function chooseTheme(themeId: ThemeId) {
    rememberChange();
    setTheme(themeId);
    const next = [themeId, ...recentThemes.filter((id) => id !== themeId)].slice(
      0,
      8,
    );
    setRecentThemes(next);
    savePreference("portyfolio.recent-themes", next);
  }

  function chooseFont(fontId: FontId) {
    rememberChange();
    setFont(fontId);
    const next = [fontId, ...recentFonts.filter((id) => id !== fontId)].slice(
      0,
      8,
    );
    setRecentFonts(next);
    savePreference("portyfolio.recent-fonts", next);
  }

  function toggleThemeFavorite(themeId: string) {
    const next = favoriteThemes.includes(themeId)
      ? favoriteThemes.filter((id) => id !== themeId)
      : [...favoriteThemes, themeId];
    setFavoriteThemes(next);
    savePreference("portyfolio.favorite-themes", next);
  }

  function toggleFontFavorite() {
    const next = favoriteFonts.includes(font)
      ? favoriteFonts.filter((id) => id !== font)
      : [...favoriteFonts, font];
    setFavoriteFonts(next);
    savePreference("portyfolio.favorite-fonts", next);
  }

  function restoreSnapshot(next: EditorSnapshot) {
    setTitle(next.title);
    setSlug(next.slug);
    setDescription(next.description);
    setTheme(next.theme);
    setFont(next.font);
    setIsPublished(next.isPublished);
    setContent(next.content);
  }

  function undo() {
    const previous = past.current.at(-1);
    if (!previous) return;
    past.current = past.current.slice(0, -1);
    future.current = [...future.current, snapshot];
    restoreSnapshot(previous);
    setCanUndo(past.current.length > 0);
    setCanRedo(future.current.length > 0);
  }

  function redo() {
    const next = future.current.at(-1);
    if (!next) return;
    future.current = future.current.slice(0, -1);
    past.current = [...past.current, snapshot];
    restoreSnapshot(next);
    setCanUndo(past.current.length > 0);
    setCanRedo(future.current.length > 0);
  }

  function updateContent<Key extends keyof SiteContent>(
    key: Key,
    value: SiteContent[Key],
  ) {
    rememberChange();
    setContent((current) => ({ ...current, [key]: value }));
  }

  function updateProject(index: number, field: keyof Project, value: string) {
    rememberChange();
    setContent((current) => ({
      ...current,
      projects: current.projects.map((project, projectIndex) =>
        projectIndex === index ? { ...project, [field]: value } : project,
      ),
    }));
  }

  function updateExperience(
    index: number,
    field: keyof Experience,
    value: string,
  ) {
    rememberChange();
    setContent((current) => ({
      ...current,
      experience: current.experience.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }));
  }

  function updateTestimonial(
    index: number,
    field: "quote" | "name" | "role",
    value: string,
  ) {
    rememberChange();
    setContent((current) => ({
      ...current,
      testimonials: current.testimonials.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }));
  }

  function updateEducation(
    index: number,
    field: "qualification" | "institution" | "period",
    value: string,
  ) {
    rememberChange();
    setContent((current) => ({
      ...current,
      education: current.education.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }));
  }

  function updateCertification(
    index: number,
    field: "name" | "issuer" | "year" | "url",
    value: string,
  ) {
    rememberChange();
    setContent((current) => ({
      ...current,
      certifications: current.certifications.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }));
  }

  function reorderContent(
    key: "projects" | "experience",
    from: number,
    to: number,
  ) {
    if (from === to || to < 0) return;
    rememberChange();
    setContent((current) => {
      const items = [...current[key]];
      const [item] = items.splice(from, 1);
      if (!item) return current;
      items.splice(to, 0, item);
      return { ...current, [key]: items };
    });
  }

  async function upload(
    event: ChangeEvent<HTMLInputElement>,
    kind:
      | "profile"
      | "resume"
      | "project"
      | "project-audio"
      | "project-video",
    projectIndex?: number,
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(kind);
    setUploadProgress(0);
    setUploadError("");
    const formData = new FormData();
    formData.set("kind", kind);
    formData.set("file", file);

    try {
      if (kind === "profile" || kind === "project") {
        formData.set("file", await cropProfileImage(file));
      }
      const previousUrl =
        kind === "profile"
          ? content.profileImageUrl
          : kind === "resume"
            ? content.resumeUrl
            : kind === "project"
              ? content.projects[projectIndex ?? 0]?.imageUrl ?? ""
              : content.projects[projectIndex ?? 0]?.mediaUrl ?? "";
      const result = await uploadWithProgress(formData, setUploadProgress);
      if (!result.url) {
        throw new Error(result.error ?? "The upload did not complete.");
      }
      let updatedUsage =
        result.used && result.limit
          ? { used: result.used, limit: result.limit }
          : null;
      if (previousUrl) {
        const cleanupResponse = await fetch("/api/upload", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: previousUrl }),
        });
        if (cleanupResponse.ok) {
          const cleanup = (await cleanupResponse.json()) as {
            used: number;
            limit: number;
          };
          updatedUsage = cleanup;
        }
      }
      if (kind.startsWith("project") && projectIndex !== undefined) {
        updateProject(
          projectIndex,
          kind === "project" ? "imageUrl" : "mediaUrl",
          result.url,
        );
      } else {
        updateContent(
          kind === "profile" ? "profileImageUrl" : "resumeUrl",
          result.url,
        );
      }
      if (updatedUsage) setStorageUsage(updatedUsage);
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "The upload did not complete.",
      );
    } finally {
      setUploading(null);
      setUploadProgress(0);
      event.target.value = "";
    }
  }

  async function removeUpload(kind: "profile" | "resume") {
    const url =
      kind === "profile" ? content.profileImageUrl : content.resumeUrl;
    if (!url) return;
    const response = await fetch("/api/upload", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    const result = (await response.json()) as {
      error?: string;
      used?: number;
      limit?: number;
    };
    if (!response.ok) {
      setUploadError(result.error ?? "The file could not be removed.");
      return;
    }

    updateContent(
      kind === "profile" ? "profileImageUrl" : "resumeUrl",
      "",
    );
    if (result.used !== undefined && result.limit) {
      setStorageUsage({ used: result.used, limit: result.limit });
    }
  }

  async function removeProjectAsset(
    index: number,
    field: "imageUrl" | "mediaUrl",
  ) {
    const url = content.projects[index]?.[field];
    if (!url) return;
    const response = await fetch("/api/upload", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    if (!response.ok) {
      const result = (await response.json()) as { error?: string };
      setUploadError(result.error ?? "The project image could not be removed.");
      return;
    }
    updateProject(index, field, "");
  }

  async function copyPublicLink() {
    await navigator.clipboard.writeText(
      `${window.location.origin}/${username}/${slug}`,
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="editor-shell">
      <div className="editor-topbar">
        <div>
          <Link href="/dashboard">← All sites</Link>
          <h1>{site.title}</h1>
        </div>
        <div className="editor-topbar-actions">
          <span className={`save-status ${isDirty ? "dirty" : ""}`} role="status">
            {saveStatus}
          </span>
          <button
            className="editor-history-button"
            type="button"
            onClick={undo}
            disabled={!canUndo}
            aria-label="Undo last edit"
          >
            ↶
          </button>
          <button
            className="editor-history-button"
            type="button"
            onClick={redo}
            disabled={!canRedo}
            aria-label="Redo last edit"
          >
            ↷
          </button>
          {site.isPublished && (
            <Link
              className="button button-ghost button-small"
              href={`/${username}/${site.slug}`}
              target="_blank"
            >
              View live ↗
            </Link>
          )}
          <Link
            className="button button-ghost button-small"
            href={`/dashboard/sites/${site.id}/preview`}
            target="_blank"
          >
            Preview draft ↗
          </Link>
          <button
            className="copy-link-button"
            type="button"
            onClick={copyPublicLink}
          >
            {copied ? "Link copied" : "Copy link"}
          </button>
          <button
            className="button button-dark button-small"
            type="submit"
            form="site-editor"
            disabled={pending}
          >
            {pending ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
      {showOnboarding && (
        <section className="onboarding-checklist" aria-label="Setup checklist">
          <div>
            <p className="eyebrow">Your first Portyfolio</p>
            <h2>Three small steps. One site ready to share.</h2>
          </div>
          <ol>
            <li className={content.headline ? "complete" : ""}>
              <span>1</span>
              Make the introduction yours
            </li>
            <li className={content.projects.length ? "complete" : ""}>
              <span>2</span>
              Add one project
            </li>
            <li className={isPublished ? "complete" : ""}>
              <span>3</span>
              Publish when it feels right
            </li>
          </ol>
          <button
            className="onboarding-dismiss"
            type="button"
            onClick={() => setShowOnboarding(false)}
          >
            Hide checklist
          </button>
        </section>
      )}
      <div className="mobile-editor-nav">
        <label>
          Jump to section
          <select
            defaultValue=""
            onChange={(event) => {
              document
                .querySelectorAll<HTMLElement>(".editor-section")
                [Number(event.target.value)]?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
              event.target.value = "";
            }}
          >
            <option value="" disabled>
              Choose…
            </option>
            {[
              "Site details",
              "Look & feel",
              "Introduction",
              "Search & sharing",
              "Profile files",
              "Story & skills",
              "Projects",
              "Experience",
              "Testimonials",
              "Credentials",
              "Navigation & contact",
              "Links",
            ].map((label, index) => (
              <option key={label} value={index}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="editor-workspace">
        <form
          id="site-editor"
          ref={formRef}
          className="editor-form"
          action={action}
        >
          <input type="hidden" name="siteId" value={site.id} />
          <input
            type="hidden"
            name="profileImageUrl"
            value={content.profileImageUrl}
          />
          <input type="hidden" name="resumeUrl" value={content.resumeUrl} />
          <input
            type="hidden"
            name="projects"
            value={JSON.stringify(content.projects)}
          />
          <input
            type="hidden"
            name="experience"
            value={JSON.stringify(content.experience)}
          />
          <input
            type="hidden"
            name="testimonials"
            value={JSON.stringify(content.testimonials)}
          />
          <input
            type="hidden"
            name="education"
            value={JSON.stringify(content.education)}
          />
          <input
            type="hidden"
            name="certifications"
            value={JSON.stringify(content.certifications)}
          />
          <input type="hidden" name="navOrder" value={content.navOrder.join(",")} />

          <section className="editor-section">
            <div className="editor-section-heading">
              <span>01</span>
              <div>
                <h2>Site details</h2>
                <p>The name, address, and search description for this site.</p>
              </div>
            </div>
            <div className="editor-fields">
              <label className="field-label">
                <span>Site title</span>
                <input
                  className="field-input"
                  name="title"
                  value={title}
                  onChange={(event) => {
                    rememberChange();
                    setTitle(event.target.value);
                  }}
                  maxLength={80}
                  required
                />
              </label>
              <label className="field-label">
                <span>Site address</span>
                <div className="input-prefix">
                  <span>/{username}/</span>
                  <input
                    name="slug"
                    value={slug}
                    onChange={(event) => {
                      rememberChange();
                      setSlug(event.target.value);
                    }}
                    pattern="[a-z0-9-]+"
                    minLength={3}
                    maxLength={48}
                    required
                  />
                </div>
              </label>
              <label className="field-label field-wide">
                <span>Search description</span>
                <textarea
                  className="field-textarea"
                  name="description"
                  value={description}
                  onChange={(event) => {
                    rememberChange();
                    setDescription(event.target.value);
                  }}
                  maxLength={180}
                  rows={2}
                />
              </label>
              <label className="publish-toggle field-wide">
                <input
                  name="isPublished"
                  type="checkbox"
                  checked={isPublished}
                  onChange={(event) => {
                    rememberChange();
                    setIsPublished(event.target.checked);
                  }}
                />
                <span>
                  <strong>Publish this site</strong>
                  <small>
                    Published sites are visible at /{username}/{slug}.
                  </small>
                </span>
              </label>
              <div className={`publish-checklist ${publishReady ? "ready" : ""}`}>
                <div>
                  <strong>{publishReady ? "Ready to publish" : "Publish checklist"}</strong>
                  <span>
                    {publishChecks.filter((check) => check.valid).length}/
                    {publishChecks.length} ready
                  </span>
                </div>
                <ul>
                  {publishChecks.map((check) => (
                    <li className={check.valid ? "valid" : ""} key={check.label}>
                      <span>{check.valid ? "✓" : "○"}</span>
                      {check.label}
                    </li>
                  ))}
                </ul>
                {!publishReady && isPublished && (
                  <p>Complete the open items before making this site live.</p>
                )}
              </div>
            </div>
          </section>

          <section className="editor-section">
            <div className="editor-section-heading">
              <span>02</span>
              <div>
                <h2>Look & feel</h2>
                <p>Choose a visual direction and a type personality.</p>
              </div>
            </div>
            <label className="theme-search field-label">
              <span>Find a theme</span>
              <input
                className="field-input"
                type="search"
                value={themeSearch}
                onChange={(event) => {
                  setThemeSearch(event.target.value);
                  setThemePage(0);
                }}
                placeholder={`Search all ${themes.length} themes`}
              />
            </label>
            <div className="design-filter-row">
              {(["all", "favorites", "recent"] as const).map((filter) => (
                <button
                  className={themeFilter === filter ? "active" : ""}
                  type="button"
                  key={filter}
                  onClick={() => {
                    setThemeFilter(filter);
                    setThemePage(0);
                  }}
                >
                  {filter}
                </button>
              ))}
              <span>
                {visibleThemes.length} themes · page {activeThemePage + 1} of{" "}
                {themePageCount}
              </span>
            </div>
            <div className="theme-picker">
              {paginatedThemes.map((option) => (
                <div
                  className={`theme-option ${theme === option.id ? "selected" : ""}`}
                  key={option.id}
                >
                  <button
                    className={`favorite-design ${
                      favoriteThemes.includes(option.id) ? "active" : ""
                    }`}
                    type="button"
                    onClick={() => toggleThemeFavorite(option.id)}
                    aria-label={`${
                      favoriteThemes.includes(option.id) ? "Remove" : "Add"
                    } ${option.name} ${
                      favoriteThemes.includes(option.id) ? "from" : "to"
                    } favourites`}
                  >
                    ★
                  </button>
                  <label className="theme-option-control">
                  <input
                    type="radio"
                    name="theme"
                    value={option.id}
                    checked={theme === option.id}
                    onChange={() => chooseTheme(option.id)}
                  />
                  <span
                    className="theme-swatch"
                    style={{
                      background: option.colors.background,
                      backgroundImage: option.colors.pattern,
                      color: option.colors.foreground,
                    }}
                  >
                    <i style={{ background: option.colors.accent }} />
                    Aa
                  </span>
                  <strong>{option.name}</strong>
                  <small>{option.description}</small>
                  </label>
                </div>
              ))}
            </div>
            <div className="theme-pagination" aria-label="Theme pages">
              <button
                type="button"
                onClick={() =>
                  setThemePage((page) => Math.max(0, page - 1))
                }
                disabled={activeThemePage === 0}
                aria-label="Previous theme page"
              >
                ←
              </button>
              <span>
                {activeThemePage * themesPerPage + 1}–
                {Math.min(
                  (activeThemePage + 1) * themesPerPage,
                  visibleThemes.length,
                )}{" "}
                of {visibleThemes.length}
              </span>
              <div>
                {Array.from({ length: themePageCount }, (_, page) => (
                  <button
                    className={page === activeThemePage ? "active" : ""}
                    type="button"
                    key={page}
                    onClick={() => setThemePage(page)}
                    aria-label={`Theme page ${page + 1}`}
                    aria-current={page === activeThemePage ? "page" : undefined}
                  >
                    {page + 1}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  setThemePage((page) =>
                    Math.min(themePageCount - 1, page + 1),
                  )
                }
                disabled={activeThemePage === themePageCount - 1}
                aria-label="Next theme page"
              >
                →
              </button>
            </div>
            <p
              className={`contrast-result ${
                themeContrast < 4.5 ? "warning" : "pass"
              }`}
            >
              {themeContrast < 4.5
                ? `Low contrast warning: ${themeContrast.toFixed(1)}:1`
                : `Text contrast passes: ${themeContrast.toFixed(1)}:1`}
            </p>
            <div className="font-field-grid">
              <label className="field-label">
                <span>Find a font</span>
                <input
                  className="field-input"
                  type="search"
                  value={fontSearch}
                  onChange={(event) => setFontSearch(event.target.value)}
                  placeholder={`Search ${fonts.length} fonts`}
                />
              </label>
              <label className="field-label">
                <span>Typography</span>
                <div className="font-select-row">
                  <select
                    className="field-select"
                    name="font"
                    value={font}
                    onChange={(event) => {
                      chooseFont(event.target.value as FontId);
                    }}
                  >
                    {visibleFonts.map((option) => (
                      <option key={option.id} value={option.id}>
                        {favoriteFonts.includes(option.id) ? "★ " : ""}
                        {recentFonts.includes(option.id) ? "Recent · " : ""}
                        {option.name} — {option.description}
                      </option>
                    ))}
                  </select>
                  <button
                    className="favorite-font"
                    type="button"
                    onClick={toggleFontFavorite}
                    aria-label={
                      favoriteFonts.includes(font)
                        ? "Remove font from favourites"
                        : "Add font to favourites"
                    }
                  >
                    {favoriteFonts.includes(font) ? "★" : "☆"}
                  </button>
                </div>
              </label>
            </div>
            <p className={`font-sample ${fontClasses[font] ?? ""}`}>
              {fonts.find((option) => option.id === font)?.sample}
            </p>
            <div className="animation-controls">
              <div className="animation-controls-heading">
                <div>
                  <p className="eyebrow">Background motion</p>
                  <h3>Give the whole site a rhythm.</h3>
                </div>
                <span>Motion pauses for reduced-motion visitors</span>
              </div>
              <div className="animation-picker">
                {(
                  [
                    ["none", "Still", "No animation"],
                    ["aurora", "Aurora", "Flowing color fields"],
                    ["orbs", "Orbs", "Floating soft spheres"],
                    ["grid", "Grid", "Moving technical lines"],
                    ["waves", "Waves", "Layered rolling bands"],
                    ["stars", "Stars", "Slow drifting particles"],
                    ["noise", "Grain", "Subtle textured motion"],
                    ["ribbons", "Ribbons", "Soft layered ribbons"],
                    ["hexagons", "Hexagons", "Drifting honeycomb"],
                    ["confetti", "Confetti", "Playful floating shapes"],
                    ["bubbles", "Bubbles", "Rising translucent circles"],
                    ["spotlight", "Spotlight", "Moving pools of light"],
                    ["pulse", "Pulse", "Rhythmic glowing rings"],
                    ["scanlines", "Scanlines", "Retro screen texture"],
                    ["rain", "Rain", "Diagonal falling lines"],
                    ["snow", "Snow", "Soft falling flakes"],
                    ["fireflies", "Fireflies", "Twinkling warm particles"],
                    ["topography", "Topo", "Contour-map movement"],
                    ["marquee", "Marquee", "Bold moving light bars"],
                    ["constellation", "Constellation", "Connected star fields"],
                    ["prism", "Prism", "Color-shifting facets"],
                    ["liquid", "Liquid", "Morphing fluid surface"],
                    ["squares", "Squares", "Rotating geometric tiles"],
                    ["rings", "Rings", "Expanding orbit circles"],
                    ["streaks", "Streaks", "Fast atmospheric lines"],
                  ] as const
                ).map(([id, name, description]) => (
                  <label
                    className={`animation-option ${
                      content.backgroundAnimation === id ? "selected" : ""
                    }`}
                    key={id}
                  >
                    <input
                      name="backgroundAnimation"
                      type="radio"
                      value={id}
                      checked={content.backgroundAnimation === id}
                      onChange={() =>
                        updateContent("backgroundAnimation", id)
                      }
                    />
                    <span className={`animation-sample animation-${id}`}>
                      <i />
                      <b />
                    </span>
                    <strong>{name}</strong>
                    <small>{description}</small>
                  </label>
                ))}
              </div>
              <div className="animation-settings">
                {content.animationColorMode === "theme" && (
                  <>
                    <input
                      type="hidden"
                      name="animationCustomColor"
                      value={content.animationCustomColor}
                    />
                    <input
                      type="hidden"
                      name="animationSecondaryColor"
                      value={content.animationSecondaryColor}
                    />
                  </>
                )}
                <div className="control-group">
                  <span className="control-group-label">Color source</span>
                  <div className="segmented-control">
                    <label
                      className={
                        content.animationColorMode === "theme" ? "active" : ""
                      }
                    >
                      <input
                        name="animationColorMode"
                        type="radio"
                        value="theme"
                        checked={content.animationColorMode === "theme"}
                        onChange={() =>
                          updateContent("animationColorMode", "theme")
                        }
                      />
                      Theme
                    </label>
                    <label
                      className={
                        content.animationColorMode === "custom" ? "active" : ""
                      }
                    >
                      <input
                        name="animationColorMode"
                        type="radio"
                        value="custom"
                        checked={content.animationColorMode === "custom"}
                        onChange={() =>
                          updateContent("animationColorMode", "custom")
                        }
                      />
                      Custom
                    </label>
                  </div>
                </div>
                {content.animationColorMode === "custom" && (
                  <>
                    <label className="field-label animation-color">
                      <span>Primary motion color</span>
                      <input
                        name="animationCustomColor"
                        type="color"
                        value={content.animationCustomColor}
                        onChange={(event) =>
                          updateContent(
                            "animationCustomColor",
                            event.target.value,
                          )
                        }
                      />
                    </label>
                    <label className="field-label animation-color">
                      <span>Secondary motion color</span>
                      <input
                        name="animationSecondaryColor"
                        type="color"
                        value={content.animationSecondaryColor}
                        onChange={(event) =>
                          updateContent(
                            "animationSecondaryColor",
                            event.target.value,
                          )
                        }
                      />
                    </label>
                  </>
                )}
                <div className="control-group">
                  <span className="control-group-label">Motion speed</span>
                  <div className="segmented-control speed-control">
                    {(["slow", "medium", "fast"] as const).map((speed) => (
                      <label
                        className={
                          content.animationSpeed === speed ? "active" : ""
                        }
                        key={speed}
                      >
                        <input
                          name="animationSpeed"
                          type="radio"
                          value={speed}
                          checked={content.animationSpeed === speed}
                          onChange={() =>
                            updateContent("animationSpeed", speed)
                          }
                        />
                        {speed}
                      </label>
                    ))}
                  </div>
                </div>
                <label className="field-label animation-intensity">
                  <span>
                    Intensity <b>{content.animationIntensity}%</b>
                  </span>
                  <input
                    name="animationIntensity"
                    className="app-range-slider"
                    type="range"
                    min={10}
                    max={100}
                    value={content.animationIntensity}
                    onChange={(event) =>
                      updateContent(
                        "animationIntensity",
                        Number(event.target.value),
                      )
                    }
                  />
                  <output>{content.animationIntensity}%</output>
                </label>
              </div>
            </div>
          </section>

          <section className="editor-section">
            <div className="editor-section-heading">
              <span>03</span>
              <div>
                <h2>Introduction</h2>
                <p>Make the first screen specific, personal, and easy to scan.</p>
              </div>
            </div>
            <div className="editor-fields">
              <label className="field-label field-wide">
                <span>Eyebrow</span>
                <input
                  className="field-input"
                  name="eyebrow"
                  value={content.eyebrow}
                  onChange={(event) =>
                    updateContent("eyebrow", event.target.value)
                  }
                />
              </label>
              <label className="field-label field-wide">
                <span>Headline</span>
                <textarea
                  className="field-textarea field-headline"
                  name="headline"
                  value={content.headline}
                  onChange={(event) =>
                    updateContent("headline", event.target.value)
                  }
                  maxLength={180}
                  rows={3}
                />
              </label>
              <label className="field-label field-wide">
                <span>Short introduction</span>
                <textarea
                  className="field-textarea"
                  name="bio"
                  value={content.bio}
                  onChange={(event) => updateContent("bio", event.target.value)}
                  maxLength={600}
                  rows={4}
                />
              </label>
              <label className="field-label">
                <span>Location</span>
                <input
                  className="field-input"
                  name="location"
                  value={content.location}
                  onChange={(event) =>
                    updateContent("location", event.target.value)
                  }
                  placeholder="London, UK"
                />
              </label>
              <label className="field-label">
                <span>Contact email</span>
                <input
                  className="field-input"
                  name="email"
                  type="email"
                  value={content.email}
                  onChange={(event) =>
                    updateContent("email", event.target.value)
                  }
                  placeholder="hello@example.com"
                />
              </label>
            </div>
          </section>

          <section className="editor-section seo-editor-section">
            <div className="editor-section-heading">
              <span>12</span>
              <div>
                <h2>Search & sharing</h2>
                <p>Control how search engines and social previews describe this site.</p>
              </div>
            </div>
            <div className="editor-fields">
              <label className="field-label field-wide">
                <span>Share title</span>
                <input
                  className="field-input"
                  name="seoTitle"
                  value={content.seoTitle}
                  onChange={(event) =>
                    updateContent("seoTitle", event.target.value)
                  }
                  maxLength={70}
                  placeholder={title}
                />
              </label>
              <label className="field-label field-wide">
                <span>Share description</span>
                <textarea
                  className="field-textarea"
                  name="seoDescription"
                  value={content.seoDescription}
                  onChange={(event) =>
                    updateContent("seoDescription", event.target.value)
                  }
                  maxLength={180}
                  rows={3}
                  placeholder={description}
                />
              </label>
              <label className="field-label field-wide">
                <span>Custom social image URL</span>
                <input
                  className="field-input"
                  name="socialImageUrl"
                  value={content.socialImageUrl}
                  onChange={(event) =>
                    updateContent("socialImageUrl", event.target.value)
                  }
                  placeholder="your-domain.com/share-image.png"
                />
              </label>
            </div>
          </section>

          <section className="editor-section">
            <div className="editor-section-heading">
              <span>04</span>
              <div>
                <h2>Profile files</h2>
                <p>
                  Images are center-cropped to a square. Files upload
                  immediately with progress and can be removed safely.
                </p>
              </div>
            </div>
            <div className="storage-meter">
              <div>
                <span>
                  {(storageUsage.used / 1024 / 1024).toFixed(1)} MB used
                </span>
                <span>{(storageUsage.limit / 1024 / 1024).toFixed(0)} MB total</span>
              </div>
              <i>
                <span
                  style={{
                    width: `${Math.min(
                      100,
                      (storageUsage.used / storageUsage.limit) * 100,
                    )}%`,
                  }}
                />
              </i>
            </div>
            <div className="upload-grid">
              <div className="upload-card">
                <span
                  className="upload-icon upload-profile-preview"
                  style={
                    content.profileImageUrl
                      ? {
                          backgroundImage: `url("${content.profileImageUrl}")`,
                        }
                      : undefined
                  }
                >
                  {content.profileImageUrl ? "✓" : "↑"}
                </span>
                <strong>
                  {uploading === "profile" ? "Uploading…" : "Profile image"}
                </strong>
                <small>JPG, PNG, WebP, or AVIF · 8 MB max</small>
                <label className="upload-trigger">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={(event) => upload(event, "profile")}
                    disabled={uploading !== null}
                  />
                  {content.profileImageUrl ? "Replace image" : "Choose image"}
                </label>
                {uploading === "profile" && (
                  <progress max={100} value={uploadProgress}>
                    {uploadProgress}%
                  </progress>
                )}
                {content.profileImageUrl && (
                  <button
                    className="remove-upload"
                    type="button"
                    onClick={() => removeUpload("profile")}
                    disabled={uploading !== null}
                  >
                    Remove image
                  </button>
                )}
              </div>
              <div className="upload-card">
                <span className="upload-icon">{content.resumeUrl ? "✓" : "↑"}</span>
                <strong>
                  {uploading === "resume" ? "Uploading…" : "Résumé / CV"}
                </strong>
                <small>PDF · 15 MB max</small>
                <div className="upload-trigger-row">
                  <label className="upload-trigger">
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={(event) => upload(event, "resume")}
                      disabled={uploading !== null}
                    />
                    {content.resumeUrl ? "Replace PDF" : "Choose PDF"}
                  </label>
                  {content.resumeUrl && (
                    <a href={content.resumeUrl} target="_blank" rel="noreferrer">
                      Preview
                    </a>
                  )}
                </div>
                {uploading === "resume" && (
                  <progress max={100} value={uploadProgress}>
                    {uploadProgress}%
                  </progress>
                )}
                {content.resumeUrl && (
                  <button
                    className="remove-upload"
                    type="button"
                    onClick={() => removeUpload("resume")}
                    disabled={uploading !== null}
                  >
                    Remove PDF
                  </button>
                )}
              </div>
            </div>
            <div className="profile-frame-studio">
              <div className="profile-frame-studio-preview">
                <div
                  className="profile-frame-studio-shape"
                  style={profileFrameStyle(
                    content,
                    selectedTheme.colors.accent,
                  )}
                >
                  <div
                    className="profile-frame-studio-image"
                    style={
                      content.profileImageUrl
                        ? {
                            backgroundImage: `url("${content.profileImageUrl}")`,
                          }
                        : undefined
                    }
                  >
                    {!content.profileImageUrl && (
                      <span>{username.slice(0, 1).toUpperCase()}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="profile-frame-controls">
                <div className="editor-section-heading compact">
                  <span>↳</span>
                  <div>
                    <h3>Profile frame studio</h3>
                    <p>Choose a preset or make the four corners entirely your own.</p>
                  </div>
                </div>
                <div className="frame-preset-grid">
                  {(
                    [
                      ["arch", "Arch"],
                      ["circle", "Circle"],
                      ["rounded", "Soft"],
                      ["organic", "Organic"],
                      ["diamond", "Diamond"],
                      ["squircle", "Squircle"],
                      ["custom", "Custom"],
                    ] as const
                  ).map(([id, name]) => (
                    <label
                      className={`frame-preset ${
                        content.profileFramePreset === id ? "selected" : ""
                      }`}
                      key={id}
                    >
                      <input
                        name="profileFramePreset"
                        type="radio"
                        value={id}
                        checked={content.profileFramePreset === id}
                        onChange={() =>
                          updateContent("profileFramePreset", id)
                        }
                      />
                      <span className={`frame-preset-shape frame-${id}`} />
                      <strong>{name}</strong>
                    </label>
                  ))}
                </div>
                <div className="frame-control-grid">
                  <div className="control-group">
                    <span className="control-group-label">Frame color</span>
                    <div className="segmented-control">
                      <label
                        className={
                          content.profileFrameColorMode === "theme" ? "active" : ""
                        }
                      >
                        <input
                          name="profileFrameColorMode"
                          type="radio"
                          value="theme"
                          checked={content.profileFrameColorMode === "theme"}
                          onChange={() =>
                            updateContent("profileFrameColorMode", "theme")
                          }
                        />
                        Theme
                      </label>
                      <label
                        className={
                          content.profileFrameColorMode === "custom" ? "active" : ""
                        }
                      >
                        <input
                          name="profileFrameColorMode"
                          type="radio"
                          value="custom"
                          checked={content.profileFrameColorMode === "custom"}
                          onChange={() =>
                            updateContent("profileFrameColorMode", "custom")
                          }
                        />
                        Custom
                      </label>
                    </div>
                  </div>
                  {content.profileFrameColorMode === "theme" ? (
                    <input
                      type="hidden"
                      name="profileFrameColor"
                      value={content.profileFrameColor}
                    />
                  ) : (
                    <label className="field-label animation-color">
                      <span>Border color</span>
                      <input
                        name="profileFrameColor"
                        type="color"
                        value={content.profileFrameColor}
                        onChange={(event) =>
                          updateContent("profileFrameColor", event.target.value)
                        }
                      />
                    </label>
                  )}
                  <label className="field-label">
                    <span>Border width</span>
                    <input
                      className="app-range-slider"
                      name="profileFrameBorderWidth"
                      type="range"
                      min={0}
                      max={24}
                      value={content.profileFrameBorderWidth}
                      onChange={(event) =>
                        updateContent(
                          "profileFrameBorderWidth",
                          Number(event.target.value),
                        )
                      }
                    />
                    <small>{content.profileFrameBorderWidth}px</small>
                  </label>
                  <label className="field-label">
                    <span>Tilt</span>
                    <input
                      className="app-range-slider"
                      name="profileFrameRotation"
                      type="range"
                      min={-12}
                      max={12}
                      value={content.profileFrameRotation}
                      onChange={(event) =>
                        updateContent(
                          "profileFrameRotation",
                          Number(event.target.value),
                        )
                      }
                    />
                    <small>{content.profileFrameRotation}°</small>
                  </label>
                  <label className="field-label">
                    <span>Shadow</span>
                    <input
                      className="app-range-slider"
                      name="profileFrameShadow"
                      type="range"
                      min={0}
                      max={40}
                      value={content.profileFrameShadow}
                      onChange={(event) =>
                        updateContent(
                          "profileFrameShadow",
                          Number(event.target.value),
                        )
                      }
                    />
                    <small>{content.profileFrameShadow}px</small>
                  </label>
                </div>
                {content.profileFramePreset === "custom" && (
                  <div className="custom-frame-radius">
                    <input
                      type="hidden"
                      name="profileFrameRadii"
                      value={content.profileFrameRadii.join(",")}
                    />
                    {(
                      [
                        "Top left",
                        "Top right",
                        "Bottom right",
                        "Bottom left",
                      ] as const
                    ).map((label, index) => (
                      <label className="field-label" key={label}>
                        <span>{label}</span>
                        <input
                          className="app-range-slider"
                          type="range"
                          min={0}
                          max={50}
                          value={content.profileFrameRadii[index]}
                          onChange={(event) => {
                            const radii = [...content.profileFrameRadii] as [
                              number,
                              number,
                              number,
                              number,
                            ];
                            radii[index] = Number(event.target.value);
                            updateContent("profileFrameRadii", radii);
                          }}
                        />
                        <small>{content.profileFrameRadii[index]}%</small>
                      </label>
                    ))}
                  </div>
                )}
                {content.profileFramePreset !== "custom" && (
                  <input
                    type="hidden"
                    name="profileFrameRadii"
                    value={content.profileFrameRadii.join(",")}
                  />
                )}
              </div>
            </div>
            {uploadError && (
              <p className="form-error upload-error" role="alert">
                {uploadError}
              </p>
            )}
          </section>

          <section className="editor-section">
            <div className="editor-section-heading">
              <span>05</span>
              <div>
                <h2>Story & skills</h2>
                <p>Add context behind the work and the capabilities you bring.</p>
              </div>
            </div>
            <div className="editor-fields">
              <label className="field-label field-wide">
                <span>About</span>
                <textarea
                  className="field-textarea"
                  name="about"
                  value={content.about}
                  onChange={(event) =>
                    updateContent("about", event.target.value)
                  }
                  maxLength={2000}
                  rows={7}
                />
              </label>
              <label className="field-label field-wide">
                <span>Skills</span>
                <input
                  className="field-input"
                  name="skills"
                  value={content.skills}
                  onChange={(event) =>
                    updateContent("skills", event.target.value)
                  }
                  placeholder="Product design, React, Art direction"
                />
                <small>Separate skills with commas.</small>
              </label>
            </div>
          </section>

          <section className="editor-section">
            <div className="editor-section-heading">
              <span>06</span>
              <div>
                <h2>Selected projects</h2>
                <p>Show up to 12 projects with a useful link and short context.</p>
              </div>
            </div>
            <div className="repeatable-list">
              {content.projects.map((project, index) => (
                <div
                  className="repeatable-item"
                  key={index}
                  draggable
                  onDragStart={() => {
                    draggedProject.current = index;
                  }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => {
                    if (draggedProject.current !== null) {
                      reorderContent("projects", draggedProject.current, index);
                    }
                    draggedProject.current = null;
                  }}
                >
                  <div className="repeatable-heading">
                    <strong>
                      <span className="drag-handle" aria-hidden="true">⋮⋮</span>
                      Project {String(index + 1).padStart(2, "0")}
                    </strong>
                    <div>
                      <button
                        type="button"
                        onClick={() => reorderContent("projects", index, index - 1)}
                        disabled={index === 0}
                        aria-label="Move project up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderContent("projects", index, index + 1)}
                        disabled={index === content.projects.length - 1}
                        aria-label="Move project down"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateContent(
                            "projects",
                            content.projects.filter((_, i) => i !== index),
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="editor-fields">
                    <label className="field-label">
                      <span>Project type</span>
                      <select
                        className="field-select"
                        value={project.category}
                        onChange={(event) =>
                          updateProject(
                            index,
                            "category",
                            event.target.value as Project["category"],
                          )
                        }
                      >
                        <option value="web">Website / app</option>
                        <option value="music">Music / audio</option>
                        <option value="image">Image / photography</option>
                        <option value="video">Video / film</option>
                        <option value="writing">Writing / article</option>
                        <option value="other">Other project</option>
                      </select>
                    </label>
                    <label className="field-label">
                      <span>Name</span>
                      <input
                        className="field-input"
                        value={project.name}
                        onChange={(event) =>
                          updateProject(index, "name", event.target.value)
                        }
                      />
                    </label>
                    <label className="field-label">
                      <span>Project / detail URL</span>
                      <input
                        className="field-input"
                        value={project.url}
                        onChange={(event) =>
                          updateProject(index, "url", event.target.value)
                        }
                        placeholder="example.com"
                      />
                    </label>
                    <label className="field-label field-wide">
                      <span>Description</span>
                      <textarea
                        className="field-textarea"
                        value={project.description}
                        onChange={(event) =>
                          updateProject(index, "description", event.target.value)
                        }
                        rows={3}
                      />
                    </label>
                    <label className="field-label field-wide">
                      <span>Tags</span>
                      <input
                        className="field-input"
                        value={project.tags}
                        onChange={(event) =>
                          updateProject(index, "tags", event.target.value)
                        }
                        placeholder="Strategy, React, Brand"
                      />
                    </label>
                    <div className="project-image-upload field-wide">
                      <div
                        className="project-image-preview"
                        style={
                          project.imageUrl
                            ? { backgroundImage: `url("${project.imageUrl}")` }
                            : undefined
                        }
                      />
                      <label className="upload-trigger">
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          onChange={(event) =>
                            upload(event, "project", index)
                          }
                          disabled={uploading !== null}
                        />
                        {project.imageUrl ? "Replace cover" : "Add cover image"}
                      </label>
                      {project.imageUrl && (
                        <button
                          className="remove-upload"
                          type="button"
                          onClick={() => removeProjectAsset(index, "imageUrl")}
                        >
                          Remove cover
                        </button>
                      )}
                    </div>
                    {(project.category === "music" ||
                      project.category === "video" ||
                      project.category === "other") && (
                      <div className="project-media-upload field-wide">
                        <label className="field-label">
                          <span>
                            {project.category === "music"
                              ? "Audio URL"
                              : project.category === "video"
                                ? "Video URL"
                                : "File / media URL"}
                          </span>
                          <input
                            className="field-input"
                            value={project.mediaUrl}
                            onChange={(event) =>
                              updateProject(
                                index,
                                "mediaUrl",
                                event.target.value,
                              )
                            }
                            placeholder="your-media.com/file"
                          />
                        </label>
                        <label className="upload-trigger">
                          <input
                            type="file"
                            accept={
                              project.category === "music"
                                ? "audio/mpeg,audio/wav,audio/ogg,audio/mp4"
                                : project.category === "video"
                                  ? "video/mp4,video/webm,video/quicktime"
                                  : undefined
                            }
                            onChange={(event) =>
                              upload(
                                event,
                                project.category === "music"
                                  ? "project-audio"
                                  : "project-video",
                                index,
                              )
                            }
                            disabled={
                              uploading !== null || project.category === "other"
                            }
                          />
                          {project.mediaUrl ? "Replace file" : "Upload file"}
                        </label>
                        {uploading?.startsWith("project") && (
                          <progress max={100} value={uploadProgress}>
                            {uploadProgress}%
                          </progress>
                        )}
                        {project.mediaUrl && (
                          <button
                            className="remove-upload"
                            type="button"
                            onClick={() =>
                              removeProjectAsset(index, "mediaUrl")
                            }
                          >
                            Remove media
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {content.projects.length < 12 && (
                <button
                  className="add-repeatable"
                  type="button"
                  onClick={() =>
                    updateContent("projects", [
                      ...content.projects,
                      {
                        category: "web",
                        name: "",
                        description: "",
                        url: "",
                        tags: "",
                        imageUrl: "",
                        mediaUrl: "",
                      },
                    ])
                  }
                >
                  + Add project
                </button>
              )}
            </div>
          </section>

          <section className="editor-section">
            <div className="editor-section-heading">
              <span>07</span>
              <div>
                <h2>Experience</h2>
                <p>Add the roles that explain where your perspective came from.</p>
              </div>
            </div>
            <div className="repeatable-list">
              {content.experience.map((experience, index) => (
                <div
                  className="repeatable-item"
                  key={index}
                  draggable
                  onDragStart={() => {
                    draggedExperience.current = index;
                  }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => {
                    if (draggedExperience.current !== null) {
                      reorderContent(
                        "experience",
                        draggedExperience.current,
                        index,
                      );
                    }
                    draggedExperience.current = null;
                  }}
                >
                  <div className="repeatable-heading">
                    <strong>
                      <span className="drag-handle" aria-hidden="true">⋮⋮</span>
                      Role {String(index + 1).padStart(2, "0")}
                    </strong>
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          reorderContent("experience", index, index - 1)
                        }
                        disabled={index === 0}
                        aria-label="Move experience up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          reorderContent("experience", index, index + 1)
                        }
                        disabled={index === content.experience.length - 1}
                        aria-label="Move experience down"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateContent(
                            "experience",
                            content.experience.filter((_, i) => i !== index),
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="editor-fields">
                    <label className="field-label">
                      <span>Role</span>
                      <input
                        className="field-input"
                        value={experience.role}
                        onChange={(event) =>
                          updateExperience(index, "role", event.target.value)
                        }
                      />
                    </label>
                    <label className="field-label">
                      <span>Company</span>
                      <input
                        className="field-input"
                        value={experience.company}
                        onChange={(event) =>
                          updateExperience(index, "company", event.target.value)
                        }
                      />
                    </label>
                    <label className="field-label field-wide">
                      <span>Period</span>
                      <input
                        className="field-input"
                        value={experience.period}
                        onChange={(event) =>
                          updateExperience(index, "period", event.target.value)
                        }
                        placeholder="2023 — Present"
                      />
                    </label>
                    <label className="field-label field-wide">
                      <span>Description</span>
                      <textarea
                        className="field-textarea"
                        value={experience.description}
                        onChange={(event) =>
                          updateExperience(
                            index,
                            "description",
                            event.target.value,
                          )
                        }
                        rows={3}
                      />
                    </label>
                  </div>
                </div>
              ))}
              {content.experience.length < 12 && (
                <button
                  className="add-repeatable"
                  type="button"
                  onClick={() =>
                    updateContent("experience", [
                      ...content.experience,
                      { role: "", company: "", period: "", description: "" },
                    ])
                  }
                >
                  + Add experience
                </button>
              )}
            </div>
          </section>

          <section className="editor-section">
            <div className="editor-section-heading">
              <span>08</span>
              <div>
                <h2>Testimonials</h2>
                <p>Add trusted voices that explain the experience of working with you.</p>
              </div>
            </div>
            <div className="repeatable-list">
              {content.testimonials.map((testimonial, index) => (
                <div className="repeatable-item" key={index}>
                  <div className="repeatable-heading">
                    <strong>Testimonial {String(index + 1).padStart(2, "0")}</strong>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent(
                          "testimonials",
                          content.testimonials.filter((_, i) => i !== index),
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                  <div className="editor-fields">
                    <label className="field-label field-wide">
                      <span>Quote</span>
                      <textarea
                        className="field-textarea"
                        value={testimonial.quote}
                        onChange={(event) =>
                          updateTestimonial(index, "quote", event.target.value)
                        }
                        rows={3}
                      />
                    </label>
                    <label className="field-label">
                      <span>Name</span>
                      <input
                        className="field-input"
                        value={testimonial.name}
                        onChange={(event) =>
                          updateTestimonial(index, "name", event.target.value)
                        }
                      />
                    </label>
                    <label className="field-label">
                      <span>Role / company</span>
                      <input
                        className="field-input"
                        value={testimonial.role}
                        onChange={(event) =>
                          updateTestimonial(index, "role", event.target.value)
                        }
                      />
                    </label>
                  </div>
                </div>
              ))}
              <button
                className="add-repeatable"
                type="button"
                onClick={() =>
                  updateContent("testimonials", [
                    ...content.testimonials,
                    { quote: "", name: "", role: "" },
                  ])
                }
              >
                + Add testimonial
              </button>
            </div>
          </section>

          <section className="editor-section">
            <div className="editor-section-heading">
              <span>09</span>
              <div>
                <h2>Education & credentials</h2>
                <p>List formal study, awards, certifications, and useful proof links.</p>
              </div>
            </div>
            <div className="repeatable-list">
              {content.education.map((item, index) => (
                <div className="repeatable-item" key={`education-${index}`}>
                  <div className="repeatable-heading">
                    <strong>Education {String(index + 1).padStart(2, "0")}</strong>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent(
                          "education",
                          content.education.filter((_, i) => i !== index),
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                  <div className="editor-fields">
                    <label className="field-label">
                      <span>Qualification</span>
                      <input
                        className="field-input"
                        value={item.qualification}
                        onChange={(event) =>
                          updateEducation(index, "qualification", event.target.value)
                        }
                      />
                    </label>
                    <label className="field-label">
                      <span>Institution</span>
                      <input
                        className="field-input"
                        value={item.institution}
                        onChange={(event) =>
                          updateEducation(index, "institution", event.target.value)
                        }
                      />
                    </label>
                    <label className="field-label field-wide">
                      <span>Period</span>
                      <input
                        className="field-input"
                        value={item.period}
                        onChange={(event) =>
                          updateEducation(index, "period", event.target.value)
                        }
                      />
                    </label>
                  </div>
                </div>
              ))}
              <button
                className="add-repeatable"
                type="button"
                onClick={() =>
                  updateContent("education", [
                    ...content.education,
                    { qualification: "", institution: "", period: "" },
                  ])
                }
              >
                + Add education
              </button>
              {content.certifications.map((item, index) => (
                <div className="repeatable-item" key={`certification-${index}`}>
                  <div className="repeatable-heading">
                    <strong>Credential {String(index + 1).padStart(2, "0")}</strong>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent(
                          "certifications",
                          content.certifications.filter((_, i) => i !== index),
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                  <div className="editor-fields">
                    <label className="field-label">
                      <span>Name</span>
                      <input
                        className="field-input"
                        value={item.name}
                        onChange={(event) =>
                          updateCertification(index, "name", event.target.value)
                        }
                      />
                    </label>
                    <label className="field-label">
                      <span>Issuer</span>
                      <input
                        className="field-input"
                        value={item.issuer}
                        onChange={(event) =>
                          updateCertification(index, "issuer", event.target.value)
                        }
                      />
                    </label>
                    <label className="field-label">
                      <span>Year</span>
                      <input
                        className="field-input"
                        value={item.year}
                        onChange={(event) =>
                          updateCertification(index, "year", event.target.value)
                        }
                      />
                    </label>
                    <label className="field-label">
                      <span>Proof URL</span>
                      <input
                        className="field-input"
                        value={item.url}
                        onChange={(event) =>
                          updateCertification(index, "url", event.target.value)
                        }
                      />
                    </label>
                  </div>
                </div>
              ))}
              <button
                className="add-repeatable"
                type="button"
                onClick={() =>
                  updateContent("certifications", [
                    ...content.certifications,
                    { name: "", issuer: "", year: "", url: "" },
                  ])
                }
              >
                + Add credential
              </button>
            </div>
          </section>

          <section className="editor-section">
            <div className="editor-section-heading">
              <span>10</span>
              <div>
                <h2>Navigation & contact</h2>
                <p>Choose section order and let visitors send a private message.</p>
              </div>
            </div>
            <div className="nav-order-list">
              {content.navOrder.map((section, index) => (
                <div key={section}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <strong>{section}</strong>
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => {
                      const next = [...content.navOrder];
                      [next[index - 1], next[index]] = [next[index], next[index - 1]];
                      updateContent("navOrder", next);
                    }}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={index === content.navOrder.length - 1}
                    onClick={() => {
                      const next = [...content.navOrder];
                      [next[index], next[index + 1]] = [
                        next[index + 1],
                        next[index],
                      ];
                      updateContent("navOrder", next);
                    }}
                  >
                    ↓
                  </button>
                </div>
              ))}
            </div>
            <label className="publish-toggle nav-contact-toggle">
              <input
                name="contactEnabled"
                type="checkbox"
                checked={content.contactEnabled}
                onChange={(event) =>
                  updateContent("contactEnabled", event.target.checked)
                }
              />
              <span>
                <strong>Enable the contact form</strong>
                <small>Messages arrive privately in your dashboard inbox.</small>
              </span>
            </label>
          </section>

          <section className="editor-section">
            <div className="editor-section-heading">
              <span>11</span>
              <div>
                <h2>Links</h2>
                <p>Connect the places where people can learn more or get in touch.</p>
              </div>
            </div>
            <div className="editor-fields">
              {(
                [
                  ["website", "Website"],
                  ["github", "GitHub"],
                  ["linkedin", "LinkedIn"],
                  ["x", "X / Twitter"],
                ] as const
              ).map(([field, label]) => (
                <label className="field-label" key={field}>
                  <span>{label}</span>
                  <input
                    className="field-input"
                    name={field}
                    value={content[field]}
                    onChange={(event) =>
                      updateContent(field, event.target.value)
                    }
                    placeholder="example.com"
                  />
                </label>
              ))}
            </div>
          </section>

          {state.error && (
            <p className="form-error editor-message" role="alert">
              {state.error}
            </p>
          )}
          {state.message && (
            <p className="form-success editor-message" role="status">
              {state.message}
            </p>
          )}
          <button
            className="button button-dark editor-save"
            type="submit"
            disabled={pending}
          >
            {pending ? "Saving your changes…" : "Save all changes"}
          </button>
        </form>

        <aside
          className={`live-preview ${mobilePreviewOpen ? "mobile-preview-open" : ""}`}
        >
          <div className="live-preview-label">
            <span className="status-dot" />
            Live direction
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(false)}
              aria-label="Close mobile preview"
            >
              Close
            </button>
          </div>
          <div
            className={`preview-page ${fontClasses[font] ?? ""}`}
            style={{
              fontFamily: fonts.find((option) => option.id === font)?.stack,
              backgroundColor: selectedTheme.colors.background,
              backgroundImage: selectedTheme.colors.pattern,
              color: selectedTheme.colors.foreground,
              "--motion-primary":
                content.animationColorMode === "custom"
                  ? content.animationCustomColor
                  : selectedTheme.colors.accent,
              "--motion-secondary":
                content.animationColorMode === "custom"
                  ? content.animationSecondaryColor
                  : selectedTheme.colors.surface,
              "--motion-opacity": content.animationIntensity / 100,
            } as React.CSSProperties}
          >
            <div
              className={`portfolio-background-motion preview-motion motion-${content.backgroundAnimation} motion-${content.animationSpeed}`}
              aria-hidden="true"
            >
              <i />
              <i />
              <i />
              <b />
            </div>
            <span>{content.eyebrow}</span>
            <h2>{content.headline || "Your headline goes here."}</h2>
            <p>{content.bio}</p>
            <div className="preview-page-project">
              <small>SELECTED PROJECT</small>
              <strong>{content.projects[0]?.name || "Your next project"}</strong>
              <i />
            </div>
          </div>
          <div className="danger-zone">
            <h3>Versions & copies</h3>
            <Link href={`/dashboard/sites/${site.id}/history`}>
              View version history
            </Link>
            <form action={duplicateSiteAction}>
              <input type="hidden" name="siteId" value={site.id} />
              <button type="submit">Duplicate site</button>
            </form>
            {ownedSites.length > 1 && (
              <form action={transferSiteContentAction}>
                <input type="hidden" name="sourceSiteId" value={site.id} />
                <select name="targetSiteId" aria-label="Site to receive content" required>
                  <option value="">Copy content into…</option>
                  {ownedSites
                    .filter((owned) => owned.id !== site.id)
                    .map((owned) => (
                      <option key={owned.id} value={owned.id}>
                        {owned.title}
                      </option>
                    ))}
                </select>
                <button type="submit">Copy style & content</button>
              </form>
            )}
          </div>
          <div className="danger-zone">
            <h3>Delete this site</h3>
            <p>This permanently removes its content. Uploaded files remain in Blob.</p>
            <form action={deleteSiteAction}>
              <input type="hidden" name="siteId" value={site.id} />
              <button
                className="danger-button"
                type="submit"
                onClick={(event) => {
                  if (!window.confirm(`Delete “${site.title}” permanently?`)) {
                    event.preventDefault();
                  }
                }}
              >
                Delete site
              </button>
            </form>
          </div>
        </aside>
      </div>
      <div className="mobile-editor-bar">
        <button
          type="button"
          className="button button-ghost button-small"
          onClick={() => setMobilePreviewOpen(true)}
        >
          Preview
        </button>
        <button
          type="submit"
          form="site-editor"
          className="button button-dark button-small"
          disabled={pending}
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}
