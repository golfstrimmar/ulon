import type { SectionType } from "@/actions/generateAiSiteAction";

export interface PresetChip {
  label: string;
  sectionType: SectionType;
  prompt: string;
}

export interface SectionTypeOption {
  id: SectionType;
  label: string;
}

export interface ThemeOption {
  id: string;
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

export const PRESET_CHIPS: PresetChip[] = [
  {
    label: "🎯 SaaS Hero",
    sectionType: "hero",
    prompt:
      "Hero section for an AI analytics SaaS platform: bold headline, short value proposition, 2 CTA buttons (Start Free Trial, Book Demo), and 3 compact key metrics below.",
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
      "Clean consultation booking section with a title, short subtitle, and a form containing Name, Email/Phone, Service select or message field, and Submit button.",
  },
  {
    label: "💬 Client Reviews",
    sectionType: "testimonials",
    prompt:
      "Testimonials section with 3 client review cards showing quote text, client name, role/company, and 5-star rating badges.",
  },
];

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: "emerald",
    name: "🌿 Emerald Eco",
    desc: "Fresh palette: mint background, emerald accent #10b981, and deep forest green",
  },
  {
    id: "dark",
    name: "🌙 Dark Premium",
    desc: "Deep dark background #090d16 with golden-amber accent #f59e0b",
  },
  {
    id: "light-blue",
    name: "💎 Light Business",
    desc: "Crisp white background, graphite text, and sapphire accent #2563eb",
  },
  {
    id: "purple",
    name: "⚡ Neon Purple",
    desc: "Dark style #09090b with purple neon #8b5cf6",
  },
  {
    id: "warm-orange",
    name: "🍂 Warm Craft",
    desc: "Warm background, coffee headings, and terracotta accent #ea580c",
  },
  {
    id: "auto",
    name: "✨ Auto (by topic)",
    desc: "AI automatically picks colors matching your section topic",
  },
];
