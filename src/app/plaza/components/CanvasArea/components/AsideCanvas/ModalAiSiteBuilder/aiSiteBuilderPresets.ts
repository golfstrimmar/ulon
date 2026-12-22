import type {
  SectionLayoutVariant,
  SectionType,
} from "@/actions/generateAiSiteAction";

export interface PresetChip {
  label: string;
  sectionType: SectionType;
  layoutVariant?: SectionLayoutVariant;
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
  { id: "features", label: "🧩 Features" },
  { id: "pricing", label: "💳 Pricing" },
  { id: "faq", label: "❓ FAQ" },
  { id: "testimonials", label: "💬 Reviews" },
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
    label: "🎞️ Hero slider",
    sectionType: "hero",
    prompt:
      "Full-width SaaS hero slider with 3 slides, concise headlines, subtitles, and clear CTA buttons.",
  },
  {
    label: "💳 Pricing 3-tier",
    sectionType: "pricing",
    prompt:
      "3-column pricing section (Starter $19/mo, Pro $49/mo highlighted as Most Popular, Enterprise Custom) with 4 bullet features per plan and action buttons.",
  },
  {
    label: "🧩 Services Grid",
    sectionType: "features",
    prompt:
      "Features grid of 4 cards for a digital design studio: UI/UX Design, Web Development, Brand Identity, Motion Design — each with an SVG icon, title, and concise description.",
  },
  {
    label: "❓ FAQ Accordion",
    sectionType: "faq",
    prompt:
      "Interactive FAQ accordion section with 5 common questions and clear answers about onboarding, billing, refunds, and support.",
  },
  {
    label: "📩 Booking Form",
    sectionType: "contact",
    prompt:
      "Clean consultation booking section with a title, short subtitle, and a form containing Name, Email, Message field, and Submit button.",
  },
  {
    label: "💬 Client Reviews",
    sectionType: "testimonials",
    prompt:
      "Testimonials section with 3 client review cards showing quote text, client name, role/company, and 5-star rating badges.",
  },
];
