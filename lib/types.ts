export type ThemeId = string;

export type FontId = string;

export type BackgroundAnimation =
  | "none"
  | "aurora"
  | "orbs"
  | "grid"
  | "waves"
  | "stars"
  | "noise"
  | "ribbons"
  | "hexagons"
  | "confetti"
  | "bubbles"
  | "spotlight"
  | "pulse"
  | "scanlines"
  | "rain"
  | "snow"
  | "fireflies"
  | "topography"
  | "marquee"
  | "constellation"
  | "prism"
  | "liquid"
  | "squares"
  | "rings"
  | "streaks";

export type ProfileFramePreset =
  | "arch"
  | "circle"
  | "rounded"
  | "organic"
  | "diamond"
  | "squircle"
  | "custom";

export type Project = {
  category: ProjectCategory;
  name: string;
  description: string;
  url: string;
  tags: string;
  imageUrl: string;
  mediaUrl: string;
};

export type ProjectCategory =
  | "web"
  | "music"
  | "image"
  | "video"
  | "writing"
  | "other";

export type Experience = {
  role: string;
  company: string;
  period: string;
  description: string;
};

export type Testimonial = {
  quote: string;
  name: string;
  role: string;
};

export type Education = {
  qualification: string;
  institution: string;
  period: string;
};

export type Certification = {
  name: string;
  issuer: string;
  year: string;
  url: string;
};

export type SiteContent = {
  eyebrow: string;
  headline: string;
  bio: string;
  location: string;
  email: string;
  website: string;
  github: string;
  linkedin: string;
  x: string;
  profileImageUrl: string;
  resumeUrl: string;
  about: string;
  skills: string;
  projects: Project[];
  experience: Experience[];
  testimonials: Testimonial[];
  education: Education[];
  certifications: Certification[];
  navOrder: string[];
  contactEnabled: boolean;
  seoTitle: string;
  seoDescription: string;
  socialImageUrl: string;
  backgroundAnimation: BackgroundAnimation;
  animationColorMode: "theme" | "custom";
  animationCustomColor: string;
  animationSecondaryColor: string;
  animationSpeed: "slow" | "medium" | "fast";
  animationIntensity: number;
  profileFramePreset: ProfileFramePreset;
  profileFrameColorMode: "theme" | "custom";
  profileFrameColor: string;
  profileFrameBorderWidth: number;
  profileFrameRotation: number;
  profileFrameShadow: number;
  profileFrameRadii: [number, number, number, number];
};

export type AuthUser = {
  id: string;
  email: string;
  username: string;
  name: string;
  avatarUrl: string | null;
  emailVerified: boolean;
};

export type SiteRecord = {
  id: string;
  userId: string;
  slug: string;
  title: string;
  description: string;
  isPublished: boolean;
  theme: ThemeId;
  font: FontId;
  content: SiteContent;
  createdAt: string;
  updatedAt: string;
};
