import type {
  SectionDisplayMode,
  SectionLayoutVariant,
  SectionType,
} from "@/actions/generateAiSiteAction";
import {
  DEFAULT_HEADER_OPTIONS,
  type HeaderBuilderOptions,
} from "@/actions/ai/builders/header/headerTemplateBuilder";
import {
  DEFAULT_FOOTER_OPTIONS,
  type FooterBuilderOptions,
} from "@/actions/ai/builders/footer/footerTemplateBuilder";
import type {
  BgMediaMode,
  MotionLevel,
  ParallaxScope,
  SiteLanguage,
  SiteTone,
  VisualDensity,
} from "@/actions/generatePageArchitectureAction";
import type { SkeletonZoneRole } from "./skeletons/pageSkeletonPresets";

export type ArchetypeId =
  | "landing"
  | "corporate"
  | "content"
  | "ecommerce"
  | "dashboard"
  | "workspace"
  | "chat"
  | "auth"
  | "community";

export interface ArchetypeOption {
  id: ArchetypeId;
  icon: string;
  label: string;
  desc: string;
  available: boolean;
}

export const ARCHETYPE_OPTIONS: ArchetypeOption[] = [
  {
    id: "landing",
    icon: "🚀",
    label: "Landing Page",
    desc: "Conversion flow & sections",
    available: true,
  },
  {
    id: "corporate",
    icon: "🏢",
    label: "Corporate & Portfolio",
    desc: "Company, cases, team",
    available: true,
  },
  {
    id: "content",
    icon: "📚",
    label: "Content, Blog & Docs",
    desc: "Editorial, wiki, courses",
    available: true,
  },
  {
    id: "ecommerce",
    icon: "🛍️",
    label: "E-commerce & Catalog",
    desc: "Storefront, filters, cart",
    available: true,
  },
  {
    id: "dashboard",
    icon: "📊",
    label: "Dashboard & Admin",
    desc: "KPIs, charts, CRUD tables",
    available: false,
  },
  {
    id: "workspace",
    icon: "📋",
    label: "Workspace & Kanban",
    desc: "Boards, calendar, files",
    available: false,
  },
  {
    id: "chat",
    icon: "💬",
    label: "Chat & Inbox",
    desc: "Messenger, AI, support",
    available: false,
  },
  {
    id: "auth",
    icon: "🔐",
    label: "Auth & Account",
    desc: "Sign in, wizard, billing",
    available: false,
  },
  {
    id: "community",
    icon: "🌐",
    label: "Community & Social",
    desc: "Feed, posts, discussions",
    available: false,
  },
];

export type LandingBlockType =
  | "header"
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
  | "table-schedule-sla"
  | "footer";

export type LandingBlockCategory = "chrome" | "trust" | "offer" | "conversion";

export interface LandingBlockCategoryMeta {
  id: LandingBlockCategory;
  label: string;
}

export const LANDING_BLOCK_CATEGORIES: LandingBlockCategoryMeta[] = [
  { id: "chrome", label: "Header, Hero & Footer" },
  { id: "trust", label: "Trust, Numbers & Reviews" },
  { id: "offer", label: "Offer, Services & Media" },
  { id: "conversion", label: "Pricing, Tools & Conversion" },
];

export interface DisplayModeOption {
  id: SectionDisplayMode;
  label: string;
  desc: string;
  templateHint: string;
  standalone?: boolean;
  hideLayoutPicker?: boolean;
}

export const BLOCK_DISPLAY_MODES: Partial<
  Record<LandingBlockType, DisplayModeOption[]>
> = {
  logos: [
    {
      id: "logos-grid",
      label: "Partners Grid",
      desc: "Balanced responsive grid of client logos",
      templateHint: "i.json",
      hideLayoutPicker: true,
    },
    {
      id: "logos-marquee",
      label: "Ticker Marquee",
      desc: "Smooth infinite horizontal logo ticker",
      templateHint: "css marquee",
      hideLayoutPicker: true,
    },
  ],
  stats: [
    {
      id: "cards",
      label: "KPI Cards",
      desc: "Structured metric cards with icons",
      templateHint: "card.json",
    },
    {
      id: "kpi-strip",
      label: "Big Numbers Row",
      desc: "Editorial full-width numbers with hairlines",
      templateHint: "kpi-strip",
      hideLayoutPicker: true,
    },
    {
      id: "spotlight",
      label: "Spotlight Split",
      desc: "Hero KPI left + stacked metrics right",
      templateHint: "card.json",
      hideLayoutPicker: true,
    },
  ],
  story: [
    {
      id: "story-expand",
      label: "Expandable Story",
      desc: "Founder note with Read More toggle",
      templateHint: "more-text",
      hideLayoutPicker: true,
    },
    {
      id: "story-quote",
      label: "Editorial Quote",
      desc: "High-contrast quote frame with author",
      templateHint: "card.json",
      hideLayoutPicker: true,
    },
  ],
  services: [
    {
      id: "grid",
      label: "Service Grid",
      desc: "Cards with price, bullets & CTA",
      templateHint: "card.json + button.json",
    },
    {
      id: "load-more",
      label: "Load More Grid",
      desc: "Expandable grid with Show More button",
      templateHint: "cards-more.json",
      standalone: true,
      hideLayoutPicker: true,
    },
    {
      id: "carousel",
      label: "Split Carousel",
      desc: "Intro left + Swiper cards right",
      templateHint: "carousel.json",
      standalone: true,
      hideLayoutPicker: true,
    },
  ],
  roadmap: [
    {
      id: "timeline-vertical",
      label: "Vertical Timeline",
      desc: "Chronological milestones with spine",
      templateHint: "card.json",
      hideLayoutPicker: true,
    },
    {
      id: "timeline-horizontal",
      label: "Quarterly Row",
      desc: "Side-by-side release & phase cards",
      templateHint: "card.json",
    },
  ],
  tabs: [
    {
      id: "tabs-top",
      label: "Top Tabs",
      desc: "Horizontal tab bar above content",
      templateHint: "tabs.json",
      hideLayoutPicker: true,
    },
    {
      id: "tabs-side",
      label: "Side Tabs",
      desc: "Vertical left menu + content panel",
      templateHint: "tabs-horisontal.json",
      hideLayoutPicker: true,
    },
  ],
  cases: [
    {
      id: "gallery-filter",
      label: "Filterable Grid",
      desc: "Category filter tabs + project grid",
      templateHint: "gallery.json",
      standalone: true,
      hideLayoutPicker: true,
    },
    {
      id: "gallery-popup",
      label: "Grid + Lightbox",
      desc: "Filterable grid with popup preview",
      templateHint: "gallery-popup.json",
      standalone: true,
      hideLayoutPicker: true,
    },
    {
      id: "gallery-slider",
      label: "Filter Slider",
      desc: "Swiper gallery with filter tabs",
      templateHint: "gallery-slider.json",
      standalone: true,
      hideLayoutPicker: true,
    },
    {
      id: "gallery-slider-popup",
      label: "Slider + Lightbox",
      desc: "Filtered slider with popup modal",
      templateHint: "gallery-slider-popup.json",
      standalone: true,
      hideLayoutPicker: true,
    },
    {
      id: "double-slider",
      label: "Thumbs Gallery",
      desc: "Main image slider + preview strip",
      templateHint: "double-slider.json",
      standalone: true,
      hideLayoutPicker: true,
    },
  ],
  video: [
    {
      id: "video-youtube",
      label: "YouTube Embed",
      desc: "Responsive YouTube player frame",
      templateHint: "video.json",
    },
    {
      id: "video-plyr",
      label: "Plyr Player",
      desc: "Styled local/stream video card",
      templateHint: "look.json",
    },
    {
      id: "video-slider",
      label: "Video Slider",
      desc: "Carousel of video stories/demos",
      templateHint: "video-gallery-slider.json",
      standalone: true,
      hideLayoutPicker: true,
    },
  ],
  pricing: [
    {
      id: "cards",
      label: "Pricing Cards",
      desc: "3-tier cards with featured middle plan",
      templateHint: "card.json",
    },
    {
      id: "feature-matrix",
      label: "Comparison Matrix",
      desc: "Detailed feature-by-feature table",
      templateHint: "table",
      hideLayoutPicker: true,
    },
  ],
  testimonials: [
    {
      id: "grid",
      label: "Cards Grid",
      desc: "Responsive review cards",
      templateHint: "card.json",
    },
    {
      id: "slider",
      label: "Reviews Slider",
      desc: "3-column Swiper reviews slider",
      templateHint: "slider.json",
      hideLayoutPicker: true,
    },
    {
      id: "center-slider",
      label: "Spotlight Slider",
      desc: "Center-scaled active review",
      templateHint: "swiper-center-scale.json",
      standalone: true,
      hideLayoutPicker: true,
    },
    {
      id: "carousel",
      label: "Split Carousel",
      desc: "Intro left + reviews carousel right",
      templateHint: "carousel.json",
      standalone: true,
      hideLayoutPicker: true,
    },
  ],
  faq: [
    {
      id: "accordion",
      label: "Accordion",
      desc: "Classic expandable FAQ list",
      templateHint: "accordion.json",
    },
    {
      id: "tab-uno",
      label: "Single Tabs",
      desc: "Bordered tab-uno items with chevron",
      templateHint: "tab-uno.json",
    },
    {
      id: "tab-hover",
      label: "Hover Reveal",
      desc: "Expand cards smoothly on hover",
      templateHint: "tab-hover.json",
    },
  ],
  countdown: [
    {
      id: "countdown-strip",
      label: "Horizontal Strip",
      desc: "Inline launch/event timer with CTA",
      templateHint: "countdown js",
      hideLayoutPicker: true,
    },
    {
      id: "countdown-card",
      label: "Centered Card",
      desc: "Focused milestone card with live clock",
      templateHint: "countdown js",
      hideLayoutPicker: true,
    },
  ],
  contact: [
    {
      id: "contact-form",
      label: "Contact Form",
      desc: "Native centered section with floating fields",
      templateHint: "contact-form.json",
      standalone: true,
      hideLayoutPicker: true,
    },
    {
      id: "default",
      label: "Floating Form",
      desc: "Floating label fields with selectable layout",
      templateHint: "contact-form.json",
    },
    {
      id: "request-card",
      label: "Request Form",
      desc: "Full inquiry card with phone & email",
      templateHint: "form-request.json",
    },
    {
      id: "split-contacts",
      label: "Form + Contacts",
      desc: "Direct contact details beside form",
      templateHint: "contact-form.json + card.json",
      hideLayoutPicker: true,
    },
  ],
  cta: [
    {
      id: "default",
      label: "Action Buttons",
      desc: "Primary & secondary CTA buttons",
      templateHint: "button.json",
    },
    {
      id: "modal-cta",
      label: "Modal Trigger",
      desc: "Button opening an interactive popup",
      templateHint: "modal.json",
    },
  ],
  calculator: [
    {
      id: "default",
      label: "Выручка / ROI",
      desc: "Слайдеры параметров + итоговая выручка и выгода",
      templateHint: "calculator.json",
    },
    {
      id: "calculator-estimator",
      label: "Смета проекта",
      desc: "Стоимость и сроки с чекбоксами доп. опций (веб-студия, услуги, ремонт)",
      templateHint: "estimator.json",
    },
    {
      id: "calculator-ads",
      label: "Окупаемость рекламы (ROAS)",
      desc: "Бюджет, CPL, конверсия в сделку → лиды, сделки и ROAS",
      templateHint: "adscalc.json",
    },
  ],
};

export interface LandingBlockCatalogItem {
  type: LandingBlockType;
  label: string;
  shortDesc: string;
  category: LandingBlockCategory;
  repeatable: boolean;
  defaultLayout: SectionLayoutVariant;
  defaultDisplayMode?: SectionDisplayMode;
}

export const LANDING_BLOCK_CATALOG: LandingBlockCatalogItem[] = [
  {
    type: "header",
    label: "Header",
    shortDesc: "Logo, nav, topbar, search, CTA",
    category: "chrome",
    repeatable: false,
    defaultLayout: "auto",
  },
  {
    type: "hero",
    label: "Hero",
    shortDesc: "Headline, CTAs, UI mockup / slider",
    category: "chrome",
    repeatable: true,
    defaultLayout: "split-left",
  },
  {
    type: "footer",
    label: "Footer",
    shortDesc: "Columns, newsletter, legal",
    category: "chrome",
    repeatable: false,
    defaultLayout: "auto",
  },
  {
    type: "logos",
    label: "Partner Logos",
    shortDesc: "Client brand strip or marquee",
    category: "trust",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "logos-grid",
  },
  {
    type: "stats",
    label: "Counters & Stats",
    shortDesc: "KPI cards or big numbers strip",
    category: "trust",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "kpi-strip",
  },
  {
    type: "ratings",
    label: "Ratings & Trust",
    shortDesc: "5-star badges (G2, Trustpilot)",
    category: "trust",
    repeatable: true,
    defaultLayout: "centered",
  },
  {
    type: "testimonials",
    label: "Reviews",
    shortDesc: "Avatars, Swiper slider or spotlight",
    category: "trust",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "slider",
  },
  {
    type: "story",
    label: "Founder Story",
    shortDesc: "Manifesto, quote or Read More",
    category: "trust",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "story-expand",
  },
  {
    type: "team",
    label: "Team / Experts",
    shortDesc: "Specialists with photo & socials",
    category: "trust",
    repeatable: true,
    defaultLayout: "centered",
  },
  {
    type: "features",
    label: "Features",
    shortDesc: "Benefit cards, bento, rows",
    category: "offer",
    repeatable: true,
    defaultLayout: "bento",
  },
  {
    type: "services",
    label: "Services Grid",
    shortDesc: "Prices, bullets, carousel / more",
    category: "offer",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "grid",
  },
  {
    type: "integrations",
    label: "Integrations",
    shortDesc: "Connected tools, API & webhooks",
    category: "offer",
    repeatable: true,
    defaultLayout: "centered",
  },
  {
    type: "steps",
    label: "How It Works",
    shortDesc: "Numbered 01–04 workflow steps",
    category: "offer",
    repeatable: true,
    defaultLayout: "centered",
  },
  {
    type: "roadmap",
    label: "Roadmap",
    shortDesc: "Timeline milestones & releases",
    category: "offer",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "timeline-vertical",
  },
  {
    type: "tabs",
    label: "Interactive Tabs",
    shortDesc: "Top or side tabbed showcase",
    category: "offer",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "tabs-top",
  },
  {
    type: "cases",
    label: "Cases / Gallery",
    shortDesc: "Filter grid, popup, double slider",
    category: "offer",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "gallery-filter",
  },
  {
    type: "video",
    label: "Video Showcase",
    shortDesc: "YouTube, Plyr or video slider",
    category: "offer",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "video-youtube",
  },
  {
    type: "blog",
    label: "Blog & Guides",
    shortDesc: "Articles with cover, tag & read time",
    category: "offer",
    repeatable: true,
    defaultLayout: "centered",
  },
  {
    type: "pricing",
    label: "Pricing",
    shortDesc: "3-tier cards or comparison matrix",
    category: "conversion",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "cards",
  },
  {
    type: "calculator",
    label: "ROI Calculator",
    shortDesc: "Live range sliders & cost estimate",
    category: "conversion",
    repeatable: true,
    defaultLayout: "centered",
  },
  {
    type: "comparison",
    label: "Comparison",
    shortDesc: "Us (✓) vs traditional approach (✕)",
    category: "conversion",
    repeatable: true,
    defaultLayout: "centered",
  },
  {
    type: "faq",
    label: "FAQ",
    shortDesc: "Accordion, tabs or hover reveal",
    category: "conversion",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "accordion",
  },
  {
    type: "lead-magnet",
    label: "Lead Magnet",
    shortDesc: "Free PDF playbook email capture",
    category: "conversion",
    repeatable: true,
    defaultLayout: "centered",
  },
  {
    type: "countdown",
    label: "Launch Timer",
    shortDesc: "Clean D/H/M/S countdown window",
    category: "conversion",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "countdown-strip",
  },
  {
    type: "cta",
    label: "CTA Banner",
    shortDesc: "Action callout or modal popup",
    category: "conversion",
    repeatable: true,
    defaultLayout: "floating-card",
    defaultDisplayMode: "default",
  },
  {
    type: "contact",
    label: "Contact Form",
    shortDesc: "Floating fields, request or split",
    category: "conversion",
    repeatable: true,
    defaultLayout: "split-left",
    defaultDisplayMode: "contact-form",
  },
  {
    type: "table-kpi-dashboard",
    label: "Grouped Summary & Footer Table",
    shortDesc: "Two-level colspan header, progress bars & tfoot totals",
    category: "offer",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "default",
  },
  {
    type: "table-data-grid",
    label: "Action Grid with Row Controls",
    shortDesc: "Checkboxes left, options middle, Update / Delete right",
    category: "offer",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "default",
  },
  {
    type: "table-finance-ledger",
    label: "Master-Detail Hierarchical Table",
    shortDesc: "Nested sub-rows under each item + Pay / Remove actions",
    category: "conversion",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "default",
  },
  {
    type: "table-pricing-matrix",
    label: "Sticky Key Column Matrix",
    shortDesc: "Fixed left parameter column and action buttons at bottom",
    category: "conversion",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "default",
  },
  {
    type: "table-schedule-sla",
    label: "Rowspan Grouped Table",
    shortDesc: "Left parent cell spans multiple option rows & commands",
    category: "offer",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "default",
  },
];

export interface BlueprintBlockItem {
  uid: string;
  type: LandingBlockType;
  layoutVariant: SectionLayoutVariant;
  displayMode?: SectionDisplayMode;
  zoneRole?: SkeletonZoneRole;
  heroAsSlider?: boolean;
  headerOptions?: HeaderBuilderOptions;
  footerOptions?: FooterBuilderOptions;
  customNote?: string;
}

let uidCounter = 0;

export function createBlueprintBlock(
  type: LandingBlockType,
  overrides: Partial<BlueprintBlockItem> = {},
): BlueprintBlockItem {
  uidCounter += 1;
  const catalogMeta = LANDING_BLOCK_CATALOG.find((b) => b.type === type);
  const uid = `bp-${type}-${Date.now().toString(36)}-${uidCounter}`;

  return {
    uid,
    type,
    layoutVariant:
      overrides.layoutVariant ?? catalogMeta?.defaultLayout ?? "auto",
    displayMode:
      overrides.displayMode ?? catalogMeta?.defaultDisplayMode ?? "default",
    zoneRole: overrides.zoneRole,
    heroAsSlider: type === "hero" ? Boolean(overrides.heroAsSlider) : undefined,
    headerOptions:
      type === "header"
        ? { ...DEFAULT_HEADER_OPTIONS, ...(overrides.headerOptions || {}) }
        : undefined,
    footerOptions:
      type === "footer"
        ? { ...DEFAULT_FOOTER_OPTIONS, ...(overrides.footerOptions || {}) }
        : undefined,
    customNote: overrides.customNote ?? "",
  };
}

export interface TopicPresetChip {
  label: string;
  prompt: string;
  usp?: string;
  audience?: string;
  tone?: SiteTone;
}

export const TOPIC_PRESET_CHIPS: TopicPresetChip[] = [
  {
    label: "🤖 AI Analytics SaaS",
    prompt:
      "Modern AI product analytics SaaS platform 'PulseGrid' for growth teams — automated funnels, real-time alerts, and collaborative dashboards.",
    usp: "Find onboarding drop-offs in 5 minutes without writing SQL",
    audience: "Product Managers, Growth & RevOps Teams",
    tone: "saas",
  },
  {
    label: "🦷 Dental Clinic",
    prompt:
      "Boutique dental clinic 'VitaSmile' in Berlin — cosmetic dentistry, implants, transparent treatment plans, and online appointment booking.",
    usp: "Pain-free aesthetic dentistry with fixed upfront treatment pricing",
    audience: "Adults & families seeking modern aesthetic care",
    tone: "friendly",
  },
  {
    label: "🎨 Design Studio",
    prompt:
      "Digital product & brand design studio 'NorthCraft' specializing in SaaS UX, design systems, web development, and motion.",
    usp: "Senior product design & frontend team shipping in 2-week sprints",
    audience: "Series A–B founders and marketing leads",
    tone: "editorial",
  },
  {
    label: "💳 Fintech Startup",
    prompt:
      "B2B corporate spend & treasury platform 'LedgerFlow' — virtual cards, automated approvals, and multi-currency payouts.",
    usp: "Close monthly books 3x faster with smart corporate cards & auto-receipts",
    audience: "CFOs, Finance Controllers & Global Ops Teams",
    tone: "bold",
  },
  {
    label: "🏋️ Fitness Club",
    prompt:
      "Urban boutique fitness & recovery club 'ApexLab' — personal coaching, group strength classes, and monthly memberships.",
    usp: "Science-backed strength training + recovery lounge under one roof",
    audience: "Busy professionals focused on longevity & performance",
    tone: "luxury",
  },
];

export const SITE_LANGUAGE_OPTIONS: Array<{ id: SiteLanguage; label: string }> =
  [
    { id: "en", label: "🇬🇧 EN" },
    { id: "ru", label: "🇷🇺 RU" },
  ];

export const VISUAL_DENSITY_OPTIONS: Array<{
  id: VisualDensity;
  label: string;
  desc: string;
}> = [
  { id: "clean", label: "Clean", desc: "Минимализм без лишних деталей" },
  { id: "rich", label: "Rich UI", desc: "Дашборд, аватары, ритм фонов и теги" },
  {
    id: "maximal",
    label: "Maximal",
    desc: "Крупные превью, свечения и акценты",
  },
];

export const MOTION_LEVEL_OPTIONS: Array<{
  id: MotionLevel;
  label: string;
  desc: string;
}> = [
  { id: "none", label: "Off", desc: "Без анимаций при скролле" },
  { id: "subtle", label: "Subtle", desc: "Мягкое появление секций" },
  {
    id: "expressive",
    label: "Expressive",
    desc: "Каскад карточек, счётчики и прогресс-бар",
  },
  {
    id: "showcase",
    label: "Showcase",
    desc: "Максимум динамики: слайды, зум, каскады",
  },
];

export const PARALLAX_SCOPE_OPTIONS: Array<{
  id: ParallaxScope;
  label: string;
  desc: string;
}> = [
  { id: "none", label: "Off", desc: "Без параллакса" },
  { id: "hero-only", label: "Hero", desc: "Лёгкий параллакс только в Hero" },
  { id: "ambient", label: "Ambient", desc: "Hero и акцентные секции" },
  { id: "sections", label: "All", desc: "Параллакс фонов по всей странице" },
];

export const BG_MEDIA_MODE_OPTIONS: Array<{
  id: BgMediaMode;
  label: string;
  desc: string;
}> = [
  { id: "none", label: "Off", desc: "Только чистые цветовые фоны" },
  { id: "hero-only", label: "Hero", desc: "Фоновое фото только в Hero" },
  {
    id: "alternating",
    label: "Rhythm",
    desc: "Чередование секций с фоновыми фото",
  },
  {
    id: "rich",
    label: "Rich",
    desc: "Атмосферные фоновые слои почти везде",
  },
];

export const SITE_TONE_OPTIONS: Array<{ id: SiteTone; label: string }> = [
  { id: "saas", label: "SaaS / Tech" },
  { id: "bold", label: "Bold / Conversion" },
  { id: "editorial", label: "Editorial" },
  { id: "luxury", label: "Luxury" },
  { id: "friendly", label: "Friendly / Trust" },
];

export interface PresetChip {
  label: string;
  sectionType: SectionType;
  layoutVariant?: SectionLayoutVariant;
  displayMode?: SectionDisplayMode;
  prompt: string;
}

export interface SectionTypeOption {
  id: SectionType;
  label: string;
}

export interface SectionLayoutOption {
  id: SectionLayoutVariant;
  icon: string;
  name: string;
  desc: string;
}

export const SECTION_TYPE_OPTIONS: SectionTypeOption[] = [
  { id: "auto", label: "✨ Auto" },
  { id: "hero", label: "🎯 Hero" },
  { id: "logos", label: "🏢 Logos" },
  { id: "stats", label: "🔢 Stats" },
  { id: "ratings", label: "⭐ Ratings" },
  { id: "story", label: "✒️ Story" },
  { id: "features", label: "🧩 Features" },
  { id: "services", label: "🛠️ Services" },
  { id: "integrations", label: "🔌 Integrations" },
  { id: "steps", label: "🪜 Steps" },
  { id: "roadmap", label: "🗺️ Roadmap" },
  { id: "tabs", label: "📑 Tabs" },
  { id: "cases", label: "🖼️ Cases" },
  { id: "video", label: "🎬 Video" },
  { id: "blog", label: "📰 Blog" },
  { id: "pricing", label: "💳 Pricing" },
  { id: "calculator", label: "🧮 Calculator" },
  { id: "comparison", label: "⚖️ Comparison" },
  { id: "testimonials", label: "💬 Reviews" },
  { id: "team", label: "👥 Team" },
  { id: "faq", label: "❓ FAQ" },
  { id: "lead-magnet", label: "📥 Lead Magnet" },
  { id: "countdown", label: "⏳ Countdown" },
  { id: "contact", label: "📩 Contact Form" },
  { id: "cta", label: "🚀 CTA Banner" },
  { id: "header", label: "🧭 Header" },
  { id: "footer", label: "📌 Footer" },
];

export const SECTION_LAYOUT_OPTIONS: SectionLayoutOption[] = [
  { id: "auto", icon: "✨", name: "Auto", desc: "AI picks optimal structure" },
  {
    id: "centered",
    icon: "🎯",
    name: "Centered",
    desc: "Symmetric stack & grid",
  },
  {
    id: "split-left",
    icon: "◧",
    name: "Split 50/50",
    desc: "Copy left, visual/cards right",
  },
  {
    id: "split-right",
    icon: "◨",
    name: "Split Reversed",
    desc: "Visual/cards left, copy right",
  },
  {
    id: "bento",
    icon: "🍱",
    name: "Bento Grid",
    desc: "Asymmetric mosaic (span-2)",
  },
  {
    id: "sticky-sidebar",
    icon: "📑",
    name: "Sticky Intro",
    desc: "1/3 sticky title + 2/3 list",
  },
  {
    id: "alternating",
    icon: "⇄",
    name: "Editorial Rows",
    desc: "Wide horizontal strips",
  },
  {
    id: "floating-card",
    icon: "🪪",
    name: "Floating Frame",
    desc: "Elevated showcase card",
  },
];

export const HERO_LAYOUT_OPTIONS: SectionLayoutOption[] =
  SECTION_LAYOUT_OPTIONS.filter((opt) =>
    ["auto", "centered", "split-left", "split-right", "floating-card"].includes(
      opt.id,
    ),
  );

export const PRESET_CHIPS: PresetChip[] = [];