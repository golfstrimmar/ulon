import type {
  SectionDisplayMode,
  SectionLayoutVariant,
  SectionType,
} from "@/actions/generateAiSiteAction";
import {
  DEFAULT_HEADER_OPTIONS,
  type HeaderBuilderOptions,
} from "@/actions/headerTemplateBuilder";
import {
  DEFAULT_FOOTER_OPTIONS,
  type FooterBuilderOptions,
} from "@/actions/footerTemplateBuilder";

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
    available: false,
  },
  {
    id: "content",
    icon: "📚",
    label: "Content, Blog & Docs",
    desc: "Editorial, wiki, courses",
    available: false,
  },
  {
    id: "ecommerce",
    icon: "🛍️",
    label: "E-commerce & Catalog",
    desc: "Storefront, filters, cart",
    available: false,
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
  | "stats"
  | "ratings"
  | "features"
  | "services"
  | "steps"
  | "tabs"
  | "cases"
  | "video"
  | "pricing"
  | "comparison"
  | "testimonials"
  | "team"
  | "faq"
  | "cta"
  | "contact"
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
  { id: "conversion", label: "Pricing, FAQ & Conversion" },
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
  // Chrome & Hero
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
    shortDesc: "Headline, CTAs, metrics / slider",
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

  // Trust, Numbers & Reviews
  {
    type: "stats",
    label: "Counters & Stats",
    shortDesc: "Big KPI numbers & proof icons",
    category: "trust",
    repeatable: true,
    defaultLayout: "centered",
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
    shortDesc: "Grid, Swiper slider or spotlight",
    category: "trust",
    repeatable: true,
    defaultLayout: "centered",
    defaultDisplayMode: "slider",
  },
  {
    type: "team",
    label: "Team / Experts",
    shortDesc: "Specialists with photo & socials",
    category: "trust",
    repeatable: true,
    defaultLayout: "centered",
  },

  // Offer, Services & Media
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
    type: "steps",
    label: "How It Works",
    shortDesc: "Numbered 01–04 workflow steps",
    category: "offer",
    repeatable: true,
    defaultLayout: "centered",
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

  // Pricing, FAQ & Conversion
  {
    type: "pricing",
    label: "Pricing",
    shortDesc: "3-tier plans & feature bullets",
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
];

export interface BlueprintBlockItem {
  uid: string;
  type: LandingBlockType;
  layoutVariant: SectionLayoutVariant;
  displayMode?: SectionDisplayMode;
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

export interface LandingBlueprintPreset {
  id: string;
  label: string;
  blocks: Array<{
    type: LandingBlockType;
    layoutVariant?: SectionLayoutVariant;
    displayMode?: SectionDisplayMode;
    heroAsSlider?: boolean;
  }>;
}

export const LANDING_BLUEPRINT_PRESETS: LandingBlueprintPreset[] = [
  {
    id: "saas",
    label: "SaaS Full",
    blocks: [
      { type: "header" },
      { type: "hero", layoutVariant: "split-left" },
      { type: "stats", layoutVariant: "centered" },
      { type: "features", layoutVariant: "bento" },
      { type: "tabs", displayMode: "tabs-top" },
      { type: "pricing", layoutVariant: "centered" },
      { type: "testimonials", displayMode: "slider" },
      { type: "faq", displayMode: "accordion" },
      { type: "cta", layoutVariant: "floating-card" },
      { type: "footer" },
    ],
  },
  {
    id: "agency",
    label: "Agency / Services",
    blocks: [
      { type: "header" },
      { type: "hero", layoutVariant: "split-left" },
      { type: "ratings", layoutVariant: "centered" },
      { type: "services", displayMode: "grid" },
      { type: "cases", displayMode: "gallery-filter" },
      { type: "steps", layoutVariant: "centered" },
      { type: "team", layoutVariant: "centered" },
      { type: "testimonials", displayMode: "center-slider" },
      { type: "contact", displayMode: "split-contacts" },
      { type: "footer" },
    ],
  },
  {
    id: "promo-slider",
    label: "Promo + Video",
    blocks: [
      { type: "header" },
      { type: "hero", layoutVariant: "centered", heroAsSlider: true },
      { type: "video", displayMode: "video-youtube" },
      { type: "comparison", layoutVariant: "centered" },
      { type: "testimonials", displayMode: "carousel" },
      { type: "cta", displayMode: "modal-cta", layoutVariant: "floating-card" },
      { type: "footer" },
    ],
  },
  {
    id: "minimal",
    label: "Minimal",
    blocks: [
      { type: "hero", layoutVariant: "centered" },
      { type: "services", displayMode: "carousel" },
      { type: "contact", displayMode: "request-card" },
    ],
  },
];

export interface TopicPresetChip {
  label: string;
  prompt: string;
}

export const TOPIC_PRESET_CHIPS: TopicPresetChip[] = [
  {
    label: "🤖 AI Analytics SaaS",
    prompt:
      "Modern AI product analytics SaaS platform 'PulseGrid' for growth teams — automated funnels, real-time alerts, and collaborative dashboards.",
  },
  {
    label: "🦷 Dental Clinic",
    prompt:
      "Boutique dental clinic 'VitaSmile' in Berlin — cosmetic dentistry, implants, transparent treatment plans, and online appointment booking.",
  },
  {
    label: "🎨 Design Studio",
    prompt:
      "Digital product & brand design studio 'NorthCraft' specializing in SaaS UX, design systems, web development, and motion.",
  },
  {
    label: "💳 Fintech Startup",
    prompt:
      "B2B corporate spend & treasury platform 'LedgerFlow' — virtual cards, automated approvals, and multi-currency payouts.",
  },
  {
    label: "🏋️ Fitness Club",
    prompt:
      "Urban boutique fitness & recovery club 'ApexLab' — personal coaching, group strength classes, and monthly memberships.",
  },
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
  { id: "stats", label: "🔢 Stats" },
  { id: "ratings", label: "⭐ Ratings" },
  { id: "features", label: "🧩 Features" },
  { id: "services", label: "🛠️ Services" },
  { id: "steps", label: "🪜 Steps" },
  { id: "tabs", label: "📑 Tabs" },
  { id: "cases", label: "🖼️ Cases" },
  { id: "video", label: "🎬 Video" },
  { id: "pricing", label: "💳 Pricing" },
  { id: "comparison", label: "⚖️ Comparison" },
  { id: "testimonials", label: "💬 Reviews" },
  { id: "team", label: "👥 Team" },
  { id: "faq", label: "❓ FAQ" },
  { id: "contact", label: "📩 Contact Form" },
  { id: "cta", label: "🚀 CTA Banner" },
  { id: "header", label: "🧭 Header" },
  { id: "footer", label: "📌 Footer" },
];

export const SECTION_LAYOUT_OPTIONS: SectionLayoutOption[] = [
  {
    id: "auto",
    icon: "✨",
    name: "Auto",
    desc: "AI picks optimal structure",
  },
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

export const PRESET_CHIPS: PresetChip[] = [
  {
    label: "🧭 Header",
    sectionType: "header",
    prompt:
      "Header for a modern AI analytics SaaS platform with dropdown product menu, search bar, and Start Free Trial button.",
  },
  {
    label: "📌 Footer",
    sectionType: "footer",
    prompt:
      "Footer for a modern AI analytics SaaS platform with 3 link columns, newsletter email form, contact details, social links, and legal links.",
  },
  {
    label: "🎯 Hero + image",
    sectionType: "hero",
    layoutVariant: "split-left",
    prompt:
      "SaaS hero with bold headline, 2 CTA buttons, and 3 compact performance metrics.",
  },
  {
    label: "🔢 Counters & Stats",
    sectionType: "stats",
    prompt:
      "4 bold KPI counters showcasing active teams, uptime SLA, delivery speed, and client satisfaction.",
  },
  {
    label: "⭐ Trust Ratings",
    sectionType: "ratings",
    prompt:
      "3 verified 5-star platform rating cards for G2 Crowd, Trustpilot, and Capterra.",
  },
  {
    label: "🛠️ Services Grid",
    sectionType: "services",
    displayMode: "load-more",
    prompt:
      "8 digital agency services with starting prices, deliverables bullets, and booking CTA buttons.",
  },
  {
    label: "💬 Reviews Slider",
    sectionType: "testimonials",
    displayMode: "center-slider",
    prompt:
      "Spotlight slider of 5 customer reviews with quotes, client names, and company roles.",
  },
  {
    label: "🖼️ Filterable Cases",
    sectionType: "cases",
    displayMode: "gallery-filter",
    prompt:
      "Filterable portfolio gallery with 6 case studies across SaaS, Web, and Branding categories.",
  },
  {
    label: "💳 Pricing 3-tier",
    sectionType: "pricing",
    prompt:
      "3-column pricing section (Starter $19/mo, Pro $49/mo highlighted as Most Popular, Enterprise Custom) with 4 bullet features per plan and action buttons.",
  },
  {
    label: "❓ FAQ Accordion",
    sectionType: "faq",
    displayMode: "accordion",
    prompt:
      "Interactive FAQ accordion section with 5 common questions and clear answers about onboarding, billing, refunds, and support.",
  },
  {
    label: "📩 Booking Form",
    sectionType: "contact",
    displayMode: "split-contacts",
    prompt:
      "Clean consultation booking section with direct contact card beside a Name, Email, Message form.",
  },
];
