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

export interface ThemeOption {
  id: string;
  name: string;
  tag: string;
  desc: string;
  preview: {
    bg: string;
    cardBg: string;
    titleColor: string;
    textColor: string;
    borderColor: string;
    accent: string;
    radiusPx: number;
    borderWidthPx: number;
    shadow: string;
    backdropBlur?: string;
  };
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
      "Build a SaaS hero with content on the left and a polished product image visual on the right, based on the ULON hero, container, heading, paragraph, button, image, and card JSON templates. Use a bold headline, 2 CTA buttons, and 3 compact performance metrics in the selected theme.",
  },
  {
    label: "🎞️ Hero slider",
    sectionType: "hero",
    prompt:
      "Build a premium full-width SaaS hero slider. The background image in every slide must cover the entire page width and span edge to edge: no outer container, no inset card, no horizontal padding on the root section, and no image inside a narrow split column. Add a responsive 1160px inner content frame for copy only. Keep the headline, subtitle, and 2 outlined CTA buttons positioned consistently in the left content area while slides change. Add a visible Swiper-style previous/next navigation outside the moving swiper-wrapper: 44px or 48px circular glass/accent buttons with inline chevron SVG icons, placed at the left and right edges with 16px to 24px offset and a subtle shadow. Add clean numbered pagination or short progress pills below or near the bottom outside the moving swiper-wrapper. Do not place navigation or pagination inside the swiper-wrapper. Use the selected theme's exact colors, typography, radius, borders, shadows, and cover/blur overlay.",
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
    id: "light-blue",
    name: "💎 Light Business",
    tag: "Clean SaaS",
    desc: "Crisp white surface, sapphire #2563eb, 12px radius & soft depth",
    preview: {
      bg: "#f8fafc",
      cardBg: "#ffffff",
      titleColor: "#0f172a",
      textColor: "#475569",
      borderColor: "#cbd5e1",
      accent: "#2563eb",
      radiusPx: 12,
      borderWidthPx: 1,
      shadow: "0 4px 14px rgba(15, 23, 42, 0.08)",
    },
  },
  {
    id: "material-design",
    name: "🔷 Material Design",
    tag: "M3 + Pill",
    desc: "Clean #f9fafb surface, indigo #4f46e5, 16px cards & pill buttons",
    preview: {
      bg: "#f9fafb",
      cardBg: "#ffffff",
      titleColor: "#171825",
      textColor: "#5e6077",
      borderColor: "#e0e7ff",
      accent: "#4f46e5",
      radiusPx: 16,
      borderWidthPx: 1,
      shadow: "0 4px 12px rgba(23, 24, 37, 0.08)",
    },
  },
  {
    id: "dark",
    name: "🌙 Dark Premium",
    tag: "Obsidian",
    desc: "Midnight #090d16 with warm gold-amber #f59e0b and deep cards",
    preview: {
      bg: "#090d16",
      cardBg: "#131b2e",
      titleColor: "#f8fafc",
      textColor: "#94a3b8",
      borderColor: "#1e293b",
      accent: "#f59e0b",
      radiusPx: 12,
      borderWidthPx: 1,
      shadow: "0 8px 20px rgba(0, 0, 0, 0.45)",
    },
  },
  {
    id: "neo-brutal",
    name: "🟨 Neo-Brutalism",
    tag: "0px + Shadow",
    desc: "Acid yellow #fef9c3, thick 2px #09090b border & hard offset shadow",
    preview: {
      bg: "#fef9c3",
      cardBg: "#ffffff",
      titleColor: "#09090b",
      textColor: "#27272a",
      borderColor: "#09090b",
      accent: "#ff4d00",
      radiusPx: 0,
      borderWidthPx: 2,
      shadow: "4px 4px 0px #09090b",
    },
  },
  {
    id: "glass-aurora",
    name: "🫧 Glass Aurora",
    tag: "Frosted Blur",
    desc: "Cosmic gradient, translucent frosted glass cards & cyan #22d3ee",
    preview: {
      bg: "radial-gradient(circle at 15% 20%, #1e1b4b 0%, #090d16 60%, #083344 100%)",
      cardBg: "rgba(255, 255, 255, 0.08)",
      titleColor: "#f8fafc",
      textColor: "#cbd5e1",
      borderColor: "rgba(255, 255, 255, 0.22)",
      accent: "#22d3ee",
      radiusPx: 18,
      borderWidthPx: 1,
      shadow: "0 10px 24px rgba(0, 0, 0, 0.35)",
      backdropBlur: "blur(10px)",
    },
  },
  {
    id: "swiss-editorial",
    name: "🗞️ Swiss Editorial",
    tag: "Hairline Grid",
    desc: "Paper #f5f5f0, razor-sharp 0px corners, 1px rules & red #dc2626",
    preview: {
      bg: "#f5f5f0",
      cardBg: "#f5f5f0",
      titleColor: "#111111",
      textColor: "#404040",
      borderColor: "#111111",
      accent: "#dc2626",
      radiusPx: 0,
      borderWidthPx: 1,
      shadow: "none",
    },
  },
  {
    id: "luxury-noir",
    name: "🥂 Luxury Noir",
    tag: "Gold + Thin",
    desc: "Espresso dark #0c0a09, champagne gold #d4af37 & ultra-thin 2px edge",
    preview: {
      bg: "#0c0a09",
      cardBg: "#171412",
      titleColor: "#fafaf9",
      textColor: "#a8a29e",
      borderColor: "#3f3832",
      accent: "#d4af37",
      radiusPx: 2,
      borderWidthPx: 1,
      shadow: "0 8px 24px rgba(0, 0, 0, 0.55)",
    },
  },
  {
    id: "pastel-clay",
    name: "🍡 Pastel Soft UI",
    tag: "24px + Pill",
    desc: "Airy lavender #f5f3ff, extra-round 24px corners & soft shadow",
    preview: {
      bg: "#f5f3ff",
      cardBg: "#ffffff",
      titleColor: "#1e1b4b",
      textColor: "#5b557a",
      borderColor: "#e0e7ff",
      accent: "#6366f1",
      radiusPx: 22,
      borderWidthPx: 1,
      shadow: "0 10px 24px rgba(99, 102, 241, 0.16)",
    },
  },
  {
    id: "purple",
    name: "⚡ Neon Cyber",
    tag: "Glow",
    desc: "Pitch dark #09090b with glowing purple #8b5cf6 highlights",
    preview: {
      bg: "#09090b",
      cardBg: "#141419",
      titleColor: "#fafafa",
      textColor: "#a1a1aa",
      borderColor: "#4c1d95",
      accent: "#8b5cf6",
      radiusPx: 10,
      borderWidthPx: 1,
      shadow: "0 0 18px rgba(139, 92, 246, 0.28)",
    },
  },
  {
    id: "emerald",
    name: "🌿 Emerald Eco",
    tag: "Organic",
    desc: "Mint palette #f0fdf4, emerald #10b981 & pill buttons",
    preview: {
      bg: "#f0fdf4",
      cardBg: "#ffffff",
      titleColor: "#064e3b",
      textColor: "#374151",
      borderColor: "#86efac",
      accent: "#10b981",
      radiusPx: 16,
      borderWidthPx: 1,
      shadow: "0 6px 18px rgba(16, 185, 129, 0.12)",
    },
  },
  {
    id: "warm-orange",
    name: "🍂 Warm Craft",
    tag: "Artisan",
    desc: "Warm cream #fffbeb, coffee ink & terracotta #ea580c",
    preview: {
      bg: "#fffbeb",
      cardBg: "#ffffff",
      titleColor: "#78350f",
      textColor: "#92400e",
      borderColor: "#fdba74",
      accent: "#ea580c",
      radiusPx: 14,
      borderWidthPx: 1,
      shadow: "0 6px 16px rgba(234, 88, 12, 0.1)",
    },
  },
  {
    id: "nordic-mono",
    name: "❄️ Nordic Minimal",
    tag: "Slate",
    desc: "Cool alabaster #f1f5f9, teal #0d9488 & crisp utilitarian lines",
    preview: {
      bg: "#f1f5f9",
      cardBg: "#ffffff",
      titleColor: "#0f172a",
      textColor: "#64748b",
      borderColor: "#cbd5e1",
      accent: "#0d9488",
      radiusPx: 8,
      borderWidthPx: 1,
      shadow: "0 2px 6px rgba(15, 23, 42, 0.05)",
    },
  },
  {
    id: "sunset-coral",
    name: "🌅 Sunset Studio",
    tag: "Creative",
    desc: "Blush backdrop #fff1f2, deep plum & vibrant coral #f43f5e",
    preview: {
      bg: "#fff1f2",
      cardBg: "#ffffff",
      titleColor: "#4c0519",
      textColor: "#881337",
      borderColor: "#fda4af",
      accent: "#f43f5e",
      radiusPx: 18,
      borderWidthPx: 1,
      shadow: "0 8px 22px rgba(244, 63, 94, 0.14)",
    },
  },
  {
    id: "auto",
    name: "✨ Auto (by topic)",
    tag: "Smart",
    desc: "AI automatically selects colors, radius & shadows for your niche",
    preview: {
      bg: "linear-gradient(135deg, #18181b 0%, #1e1b4b 55%, #132a24 100%)",
      cardBg: "#27272a",
      titleColor: "#fafafa",
      textColor: "#d4d4d8",
      borderColor: "#4f46e5",
      accent: "#6366f1",
      radiusPx: 12,
      borderWidthPx: 1,
      shadow: "0 6px 18px rgba(99, 102, 241, 0.2)",
    },
  },
];
