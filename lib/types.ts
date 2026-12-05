export type ThemeId = string;

export type FontId = string;

export type Project = {
  name: string;
  description: string;
  url: string;
  tags: string;
};

export type Experience = {
  role: string;
  company: string;
  period: string;
  description: string;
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
