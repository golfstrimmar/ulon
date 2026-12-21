/**
 * @file themeMappingModel.ts
 * @description Модель активной зоны дизайн-системы (токены --site-*).
 */

export interface ThemeMappingColors {
  bg: string;
  surface: string;
  surfaceAlt: string;
  overlay: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  primaryHover: string;
  onPrimary: string;
  secondary: string;
  secondaryHover: string;
  accent: string;
  accentHover: string;
  success: string;
  warning: string;
  error: string;
}

export interface ThemeMappingTypography {
  fontDisplay: string;
  fontBody: string;
  fontMono: string;
  sizeDisplay: string;
  sizeH1: string;
  sizeH2: string;
  sizeH3: string;
  sizeBody: string;
  sizeSm: string;
  lineHeightHeading: string;
  lineHeightBody: string;
}

export interface ThemeMappingShape {
  radius: string;
  radiusBtn: string;
  borderWidth: string;
  shadow: string;
}

export interface ThemeMapping {
  id: string;
  name: string;
  colors: ThemeMappingColors;
  typography: ThemeMappingTypography;
  shape: ThemeMappingShape;
  updatedAt: number;
}

export interface ThemeMappingPresetInput {
  id: string;
  name: string;
  colors?: Partial<ThemeMappingColors>;
  typography?: Partial<ThemeMappingTypography>;
  shape?: Partial<ThemeMappingShape>;
}

export interface ThemeMappingPresetMeta {
  id: string;
  name: string;
  url: string;
  desc: string;
  swatch: {
    bg: string;
    primary: string;
    accent: string;
  };
}

export const THEME_MAPPING_PRESETS: ThemeMappingPresetMeta[] = [
  {
    id: "material-design",
    name: "🔷 Material Design",
    url: "/themes/material-design.json",
    desc: "Roboto, Indigo #4f46e5, 16px & pill buttons",
    swatch: {
      bg: "#f9fafb",
      primary: "#4f46e5",
      accent: "#0891b2",
    },
  },
  {
    id: "light-blue",
    name: "💎 Light Business",
    url: "/themes/light-blue.json",
    desc: "Clean SaaS, sapphire #2563eb & 12px radius",
    swatch: {
      bg: "#f8fafc",
      primary: "#2563eb",
      accent: "#0ea5e9",
    },
  },
  {
    id: "neo-brutal",
    name: "🟨 Neo-Brutalism",
    url: "/themes/neo-brutal.json",
    desc: "0px corners, 2px border & hard shadow",
    swatch: {
      bg: "#fef9c3",
      primary: "#ff4d00",
      accent: "#facc15",
    },
  },
  {
    id: "swiss-editorial",
    name: "🗞️ Swiss Editorial",
    url: "/themes/swiss-editorial.json",
    desc: "Paper #f5f5f0, 1px hairline & Merriweather",
    swatch: {
      bg: "#f5f5f0",
      primary: "#dc2626",
      accent: "#111111",
    },
  },
  {
    id: "pastel-clay",
    name: "🍡 Pastel Soft UI",
    url: "/themes/pastel-clay.json",
    desc: "Lavender #f5f3ff, 22px corners & pill buttons",
    swatch: {
      bg: "#f5f3ff",
      primary: "#6366f1",
      accent: "#f472b6",
    },
  },
  {
    id: "emerald",
    name: "🌿 Emerald Eco",
    url: "/themes/emerald.json",
    desc: "Mint #f0fdf4, emerald #10b981 & pill buttons",
    swatch: {
      bg: "#f0fdf4",
      primary: "#10b981",
      accent: "#2bccaa",
    },
  },
  {
    id: "warm-orange",
    name: "🍂 Warm Craft",
    url: "/themes/warm-orange.json",
    desc: "Warm cream #fffbeb, terracotta #ea580c & serif",
    swatch: {
      bg: "#fffbeb",
      primary: "#ea580c",
      accent: "#f59e0b",
    },
  },
  {
    id: "nordic-mono",
    name: "❄️ Nordic Minimal",
    url: "/themes/nordic-mono.json",
    desc: "Cool alabaster #f1f5f9, teal #0d9488 & crisp lines",
    swatch: {
      bg: "#f1f5f9",
      primary: "#0d9488",
      accent: "#4f5875",
    },
  },
  {
    id: "sunset-coral",
    name: "🌅 Sunset Studio",
    url: "/themes/sunset-coral.json",
    desc: "Blush #fff1f2, deep plum & coral #f43f5e",
    swatch: {
      bg: "#fff1f2",
      primary: "#f43f5e",
      accent: "#f97316",
    },
  },
  {
    id: "dark",
    name: "🌙 Dark Premium",
    url: "/themes/dark.json",
    desc: "Obsidian #090d16, Amber gold & Teal",
    swatch: {
      bg: "#090d16",
      primary: "#f59e0b",
      accent: "#64ffda",
    },
  },
  {
    id: "glass-aurora",
    name: "🫧 Glass Aurora",
    url: "/themes/glass-aurora.json",
    desc: "Frosted glass, deep indigo & cyan #22d3ee",
    swatch: {
      bg: "#090d16",
      primary: "#22d3ee",
      accent: "#818cf8",
    },
  },
  {
    id: "luxury-noir",
    name: "🥂 Luxury Noir",
    url: "/themes/luxury-noir.json",
    desc: "Espresso #0c0a09, champagne gold & 2px edge",
    swatch: {
      bg: "#0c0a09",
      primary: "#d4af37",
      accent: "#fbbf24",
    },
  },
  {
    id: "purple",
    name: "⚡ Neon Cyber",
    url: "/themes/purple.json",
    desc: "Pitch dark #09090b, violet glow & Oswald",
    swatch: {
      bg: "#09090b",
      primary: "#8b5cf6",
      accent: "#22d3ee",
    },
  },
];

export const THEME_MAPPING_UPDATED_EVENT = "ulon-theme-mapping-updated";
export const THEME_MAPPING_STYLE_ID = "theme-mapping-tokens";

export const DEFAULT_THEME_MAPPING: ThemeMapping = {
  id: "default-navy-light",
  name: "Base Design System",
  colors: {
    bg: "var(--slate-50, #f8f9fb)",
    surface: "var(--color-white, #ffffff)",
    surfaceAlt: "var(--slate-100, #f1f3f7)",
    overlay: "var(--bg-overlay, rgba(0, 0, 0, 0.8))",
    text: "var(--grey-900, #171825)",
    textMuted: "var(--slate-600, #6b7694)",
    border: "var(--slate-200, #e6e9f0)",
    primary: "var(--navy-800, #294985)",
    primaryHover: "var(--navy-900, #1a3874)",
    onPrimary: "var(--color-white, #ffffff)",
    secondary: "var(--slate-500, #8892b0)",
    secondaryHover: "var(--slate-700, #4f5875)",
    accent: "var(--teal-600, #2bccaa)",
    accentHover: "var(--teal-700, #1fb393)",
    success: "var(--success, #22c55e)",
    warning: "var(--warning, #f59e0b)",
    error: "var(--error, #ef4444)",
  },
  typography: {
    fontDisplay: "var(--font-merriweather, serif)",
    fontBody: "var(--font-inter, sans-serif)",
    fontMono: "var(--font-mono, monospace)",
    sizeDisplay: "var(--font-size-4xl, 3rem)",
    sizeH1: "var(--font-size-3xl, 2.25rem)",
    sizeH2: "var(--font-size-2xl, 1.875rem)",
    sizeH3: "var(--font-size-xl, 1.5rem)",
    sizeBody: "var(--font-size-base, 1rem)",
    sizeSm: "var(--font-size-sm, 0.875rem)",
    lineHeightHeading: "var(--line-height-tight, 1.25)",
    lineHeightBody: "var(--line-height-relaxed, 1.625)",
  },
  shape: {
    radius: "8px",
    radiusBtn: "6px",
    borderWidth: "1px",
    shadow: "0 4px 20px rgba(10, 25, 47, 0.08)",
  },
  updatedAt: 0,
};

export function normalizeThemeMapping(
  input?: ThemeMappingPresetInput | ThemeMapping | null,
): ThemeMapping {
  if (!input) {
    return {
      ...DEFAULT_THEME_MAPPING,
      colors: { ...DEFAULT_THEME_MAPPING.colors },
      typography: { ...DEFAULT_THEME_MAPPING.typography },
      shape: { ...DEFAULT_THEME_MAPPING.shape },
      updatedAt: Date.now(),
    };
  }

  return {
    id: input.id || DEFAULT_THEME_MAPPING.id,
    name: input.name || DEFAULT_THEME_MAPPING.name,
    colors: {
      ...DEFAULT_THEME_MAPPING.colors,
      ...(input.colors || {}),
    },
    typography: {
      ...DEFAULT_THEME_MAPPING.typography,
      ...(input.typography || {}),
    },
    shape: {
      ...DEFAULT_THEME_MAPPING.shape,
      ...(input.shape || {}),
    },
    updatedAt:
      "updatedAt" in input && typeof input.updatedAt === "number"
        ? input.updatedAt
        : Date.now(),
  };
}

export function themeMappingToCss(
  mapping: ThemeMapping,
  selector = ":root",
): string {
  const lines: string[] = [
    `  /* Colors */`,
    `  --site-bg: ${mapping.colors.bg};`,
    `  --site-surface: ${mapping.colors.surface};`,
    `  --site-surface-alt: ${mapping.colors.surfaceAlt};`,
    `  --site-overlay: ${mapping.colors.overlay};`,
    `  --site-text: ${mapping.colors.text};`,
    `  --site-text-muted: ${mapping.colors.textMuted};`,
    `  --site-border: ${mapping.colors.border};`,
    `  --site-primary: ${mapping.colors.primary};`,
    `  --site-primary-hover: ${mapping.colors.primaryHover};`,
    `  --site-on-primary: ${mapping.colors.onPrimary};`,
    `  --site-secondary: ${mapping.colors.secondary};`,
    `  --site-secondary-hover: ${mapping.colors.secondaryHover};`,
    `  --site-accent: ${mapping.colors.accent};`,
    `  --site-accent-hover: ${mapping.colors.accentHover};`,
    `  --site-success: ${mapping.colors.success};`,
    `  --site-warning: ${mapping.colors.warning};`,
    `  --site-error: ${mapping.colors.error};`,
    ``,
    `  /* Typography */`,
    `  --site-font-display: ${mapping.typography.fontDisplay};`,
    `  --site-font-body: ${mapping.typography.fontBody};`,
    `  --site-font-mono: ${mapping.typography.fontMono};`,
    `  --site-size-display: ${mapping.typography.sizeDisplay};`,
    `  --site-size-h1: ${mapping.typography.sizeH1};`,
    `  --site-size-h2: ${mapping.typography.sizeH2};`,
    `  --site-size-h3: ${mapping.typography.sizeH3};`,
    `  --site-size-body: ${mapping.typography.sizeBody};`,
    `  --site-size-sm: ${mapping.typography.sizeSm};`,
    `  --site-line-height-heading: ${mapping.typography.lineHeightHeading};`,
    `  --site-line-height-body: ${mapping.typography.lineHeightBody};`,
    ``,
    `  /* Shape */`,
    `  --site-radius: ${mapping.shape.radius};`,
    `  --site-radius-btn: ${mapping.shape.radiusBtn};`,
    `  --site-border-width: ${mapping.shape.borderWidth};`,
    `  --site-shadow: ${mapping.shape.shadow};`,
  ];

  return `/* === Theme Mapping (${mapping.name}) === */\n${selector} {\n${lines.join("\n")}\n}`;
}
