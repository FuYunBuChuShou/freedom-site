export type Locale = 'zh' | 'en';

export interface LocalizedText {
  zh: string;
  en: string;
}

export type ProjectCategory = 'all' | '3d' | 'creative' | 'ai';

export interface ProjectMetric {
  label: LocalizedText;
  value: string;
}

export interface ProjectItem {
  id: string;
  index: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  category: Exclude<ProjectCategory, 'all'>;
  year: string;
  role: LocalizedText;
  coverImage: string;
  accentFrom: string;
  accentTo: string;
  summary: LocalizedText;
  description: LocalizedText;
  highlights: LocalizedText[];
  metrics: ProjectMetric[];
  tags: string[];
  liveUrl?: string;
  repoUrl?: string;
}

export interface ManifestoPillar {
  id: string;
  index: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  body: LocalizedText;
  accent: string;
}

export interface ManifestoStat {
  value: number;
  suffix: string;
  decimals?: number;
  label: LocalizedText;
}

export interface AmbientTrackMeta {
  id: string;
  index: string;
  title: LocalizedText;
  mood: LocalizedText;
  keySignature: string;
  bpm: number;
  accent: string;
}

export type EchoColorKey = 'cyan' | 'gold' | 'violet' | 'sky';

export interface EchoMessage {
  id: string;
  author: string;
  message: LocalizedText | string;
  color: EchoColorKey;
  timestamp: string;
  isDefault?: boolean;
}

export interface SocialLink {
  id: string;
  label: string;
  handle: string;
  href: string;
  icon: 'github' | 'twitter' | 'mail' | 'globe' | 'sparkles';
}

export interface SiteConfig {
  brand: {
    code: string;
    name: LocalizedText;
    tagline: LocalizedText;
    location: LocalizedText;
    status: LocalizedText;
    email: string;
    copyright: LocalizedText;
    customizeNote: LocalizedText;
  };
  seo: {
    title: LocalizedText;
    description: LocalizedText;
  };
  hero: {
    eyebrow: LocalizedText;
    titleLine1: string;
    titleLine2: string;
    subtitle: LocalizedText;
    ctaPrimary: LocalizedText;
    ctaSecondary: LocalizedText;
    scrollHint: LocalizedText;
    badgeLabel: LocalizedText;
  };
  manifesto: {
    eyebrow: LocalizedText;
    heading: LocalizedText;
    lines: LocalizedText[];
    pillars: ManifestoPillar[];
    stats: ManifestoStat[];
  };
  projects: {
    eyebrow: LocalizedText;
    heading: LocalizedText;
    subheading: LocalizedText;
    categories: { key: ProjectCategory; label: LocalizedText }[];
    items: ProjectItem[];
  };
  playground: {
    eyebrow: LocalizedText;
    heading: LocalizedText;
    subheading: LocalizedText;
    tracks: AmbientTrackMeta[];
  };
  contact: {
    eyebrow: LocalizedText;
    heading: LocalizedText;
    subheading: LocalizedText;
    availability: LocalizedText;
    socials: SocialLink[];
    defaultEchoes: EchoMessage[];
  };
}
