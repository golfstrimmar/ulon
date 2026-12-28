import type { SectionLayoutVariant } from "../../../generateAiSiteAction";
import type {
  SectionAnimPreset,
  SectionSurfaceTone,
  VisualDensity,
} from "../../../generatePageArchitectureAction";
import type { SectionDisplayMode } from "../sections/sectionHelpers";

export type ContentBlockType =
  | "header"
  | "docs-hero"
  | "featured-editorial"
  | "article-reader"
  | "docs-sidebar-guide"
  | "api-reference"
  | "changelog-releases"
  | "course-curriculum"
  | "knowledge-categories"
  | "author-dispatch"
  | "newsletter-archive"
  | "footer";

export type ContentContentBlockType = Exclude<
  ContentBlockType,
  "header" | "footer"
>;

export type ContentDisplayMode =
  | "default"
  | "docs-search-portal"
  | "editorial-masthead"
  | "editorial-banner-slider"
  | "magazine-lead"
  | "topic-filter-feed"
  | "articles-load-more"
  | "editorial-carousel"
  | "sticky-toc-article"
  | "editorial-essay"
  | "paged-chapters"
  | "sidebar-guide"
  | "callout-reference"
  | "docs-accordion-steps"
  | "endpoint-split"
  | "sdk-snippets"
  | "api-endpoint-accordion"
  | "version-timeline"
  | "release-cards"
  | "release-spotlight-slider"
  | "module-syllabus"
  | "learning-tracks"
  | "video-lessons-slider"
  | "hub-directory"
  | "glossary-index"
  | "glossary-hover-cards"
  | "writers-grid"
  | "author-spotlight"
  | "reader-reviews"
  | "dispatch-archive"
  | "reader-banner"
  | "issue-flex-gallery";

export interface ContentItemPlan {
  title: string;
  description: string;
  badge?: string;
  tag?: string;
  category?: string;
  date?: string;
  readTime?: string;
  author?: string;
  role?: string;
  calloutType?: "info" | "tip" | "warning";
  calloutText?: string;
  codeSnippet?: string;
  endpointMethod?: "GET" | "POST" | "PUT" | "DELETE";
  endpointPath?: string;
  bullets?: string[];
  ctaLabel?: string;
  ctaHref?: string;
  svgPaths?: string[];
}

export interface ContentCodeExample {
  lang: string;
  code: string;
}

export interface ContentAiPlan {
  summary: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  primaryButtonLabel: string;
  primaryButtonHref: string;
  secondaryButtonLabel: string;
  secondaryButtonHref: string;
  searchPlaceholder?: string;
  quickTopics?: string[];
  codeSnippet?: string;
  breadcrumb?: string;
  author?: string;
  role?: string;
  date?: string;
  readTime?: string;
  calloutLabel?: string;
  calloutText?: string;
  pullQuote?: string;
  baseUrl?: string;
  endpointMethod?: "GET" | "POST" | "PUT" | "DELETE";
  endpointPath?: string;
  responseStatus?: string;
  responseJson?: string;
  codeExamples?: ContentCodeExample[];
  totalDuration?: string;
  level?: string;
  subscriberCount?: string;
  formEmailLabel?: string;
  formSubmitLabel?: string;
  items: ContentItemPlan[];
}

export interface ContentSectionBuildParams {
  plan: ContentAiPlan;
  sectionType: ContentContentBlockType;
  layoutVariant: SectionLayoutVariant;
  displayMode: ContentDisplayMode | SectionDisplayMode;
  sectionIndex?: number;
  rootCssVars?: string;
  anchorId?: string;
  surfaceTone?: SectionSurfaceTone;
  density?: VisualDensity;
  animPreset?: SectionAnimPreset;
  parallaxSpeed?: number;
  hasBgImage?: boolean;
  bgOverlayOpacity?: number;
}