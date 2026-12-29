import type { SectionLayoutVariant } from "../../../generateAiSiteAction";
import type {
  SectionAnimPreset,
  SectionSurfaceTone,
  VisualDensity,
} from "../../../generatePageArchitectureAction";
import type { SectionDisplayMode } from "../sections/sectionHelpers";

export type CorporateBlockType =
  | "header"
  | "corp-hero"
  | "about-mission"
  | "portfolio-showcase"
  | "client-impact"
  | "practice-areas"
  | "leadership"
  | "awards-press"
  | "careers-culture"
  | "offices-contact"
  | "footer";

export type CorporateContentBlockType = Exclude<
  CorporateBlockType,
  "header" | "footer"
>;

export type ImportedLandingBlockType =
  | "hero"
  | "logos"
  | "stats"
  | "ratings"
  | "story"
  | "features"
  | "services"
  | "integrations"
  | "steps"
  | "roadmap"
  | "tabs"
  | "cases"
  | "video"
  | "blog"
  | "pricing"
  | "calculator"
  | "comparison"
  | "testimonials"
  | "team"
  | "faq"
  | "lead-magnet"
  | "countdown"
  | "cta"
  | "contact"
  | "table-kpi-dashboard"
  | "table-data-grid"
  | "table-finance-ledger"
  | "table-pricing-matrix"
  | "table-schedule-sla";

export type CorporateWorkspaceBlockType =
  CorporateBlockType | ImportedLandingBlockType;

export type CorporateDisplayMode =
  | "default"
  | "editorial-split"
  | "agency-statement"
  | "narrative-values"
  | "company-timeline"
  | "case-grid"
  | "featured-spotlight"
  | "filter-gallery"
  | "impact-cards"
  | "logo-wall"
  | "pillars-grid"
  | "engagement-rows"
  | "executive-cards"
  | "partner-rows"
  | "awards-grid"
  | "press-quotes"
  | "roles-list"
  | "culture-cards"
  | "offices-form"
  | "rfp-split";

export interface CorporateItemPlan {
  title: string;
  description: string;
  subtitle?: string;
  badge?: string;
  tag?: string;
  category?: string;
  metricValue?: string;
  metricLabel?: string;
  year?: string;
  client?: string;
  location?: string;
  department?: string;
  employmentType?: string;
  deliverables?: string[];
  author?: string;
  role?: string;
  credentials?: string;
  ctaLabel?: string;
  ctaHref?: string;
  svgPaths?: string[];
}

export interface CorporateAiPlan {
  summary: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  narrative?: string;
  foundedYear?: string;
  headquarters?: string;
  primaryButtonLabel: string;
  primaryButtonHref: string;
  secondaryButtonLabel: string;
  secondaryButtonHref: string;
  highlights?: Array<{ value: string; label: string }>;
  items: CorporateItemPlan[];
  contactEmail?: string;
  contactPhone?: string;
  rfpNote?: string;
}

export interface CorporateSectionBuildParams {
  plan: CorporateAiPlan;
  sectionType: CorporateContentBlockType;
  layoutVariant: SectionLayoutVariant;
  displayMode: CorporateDisplayMode | SectionDisplayMode;
  sectionIndex?: number;
  rootCssVars?: string;
  anchorId?: string;
  surfaceTone?: SectionSurfaceTone;
  density?: VisualDensity;
  animPreset?: SectionAnimPreset;
  parallaxSpeed?: number;
  hasBgImage?: boolean;
  bgOverlayOpacity?: number;
  countUpStats?: boolean;
}
