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
  saveSiteAction,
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

type Props = {
  site: SiteRecord;
  username: string;
  onboarding?: boolean;
  fontClasses: Record<string, string>;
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
  const [themeFilter, setThemeFilter] = useState<
    "all" | "favorites" | "recent"
  >("all");
  const [fontSearch, setFontSearch] = useState("");
  const [favoriteThemes, setFavoriteThemes] = useState<string[]>([]);
  const [recentThemes, setRecentThemes] = useState<string[]>([]);
  const [favoriteFonts, setFavoriteFonts] = useState<string[]>([]);
  const [recentFonts, setRecentFonts] = useState<string[]>([]);
  const [uploading, setUploading] = useState<"profile" | "resume" | null>(
    null,
  );
  const [uploadError, setUploadError] = useState("");
  const [showOnboarding, setShowOnboarding] = useState(onboarding);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [autosaveError, setAutosaveError] = useState("");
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
    kind: "profile" | "resume",
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(kind);
    setUploadError("");
    const formData = new FormData();
    formData.set("kind", kind);
    formData.set("file", file);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const result = (await response.json()) as {
        url?: string;
        error?: string;
      };
      if (!response.ok || !result.url) {
        throw new Error(result.error ?? "The upload did not complete.");
      }
      updateContent(
        kind === "profile" ? "profileImageUrl" : "resumeUrl",
        result.url,
      );
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "The upload did not complete.",
      );
    } finally {
      setUploading(null);
      event.target.value = "";
    }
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
                onChange={(event) => setThemeSearch(event.target.value)}
                placeholder={`Search all ${themes.length} themes`}
              />
            </label>
            <div className="design-filter-row">
              {(["all", "favorites", "recent"] as const).map((filter) => (
                <button
                  className={themeFilter === filter ? "active" : ""}
                  type="button"
                  key={filter}
                  onClick={() => setThemeFilter(filter)}
                >
                  {filter}
                </button>
              ))}
              <span>{visibleThemes.length} themes</span>
            </div>
            <div className="theme-picker">
              {visibleThemes.map((option) => (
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

          <section className="editor-section">
            <div className="editor-section-heading">
              <span>04</span>
              <div>
                <h2>Profile files</h2>
                <p>Add an image and a PDF résumé. Files upload immediately.</p>
              </div>
            </div>
            <div className="upload-grid">
              <label className="upload-card">
                <span className="upload-icon">
                  {content.profileImageUrl ? "✓" : "↑"}
                </span>
                <strong>
                  {uploading === "profile" ? "Uploading…" : "Profile image"}
                </strong>
                <small>JPG, PNG, WebP, or AVIF · 8 MB max</small>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(event) => upload(event, "profile")}
                  disabled={uploading !== null}
                />
                <span>
                  {content.profileImageUrl ? "Replace image" : "Choose image"}
                </span>
              </label>
              <label className="upload-card">
                <span className="upload-icon">{content.resumeUrl ? "✓" : "↑"}</span>
                <strong>
                  {uploading === "resume" ? "Uploading…" : "Résumé / CV"}
                </strong>
                <small>PDF · 15 MB max</small>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(event) => upload(event, "resume")}
                  disabled={uploading !== null}
                />
                <span>{content.resumeUrl ? "Replace PDF" : "Choose PDF"}</span>
              </label>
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
                      <span>Project URL</span>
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
                      { name: "", description: "", url: "", tags: "" },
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

        <aside className="live-preview">
          <div className="live-preview-label">
            <span className="status-dot" />
            Live direction
          </div>
          <div
            className={`preview-page ${fontClasses[font] ?? ""}`}
            style={{
              fontFamily: fonts.find((option) => option.id === font)?.stack,
              backgroundColor: selectedTheme.colors.background,
              backgroundImage: selectedTheme.colors.pattern,
              color: selectedTheme.colors.foreground,
            }}
          >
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
    </div>
  );
}
