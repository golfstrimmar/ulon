import type { HtmlNode } from "@/types/HtmlNode";
import {
  DEFAULT_THEME_MAPPING,
  normalizeThemeMapping,
  type ThemeMapping,
  type ThemeMappingPresetInput,
} from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";

import darkThemeJson from "../../public/themes/dark.json";
import emeraldThemeJson from "../../public/themes/emerald.json";
import glassAuroraThemeJson from "../../public/themes/glass-aurora.json";
import lightBlueThemeJson from "../../public/themes/light-blue.json";
import luxuryNoirThemeJson from "../../public/themes/luxury-noir.json";
import materialDesignThemeJson from "../../public/themes/material-design.json";
import neoBrutalThemeJson from "../../public/themes/neo-brutal.json";
import nordicMonoThemeJson from "../../public/themes/nordic-mono.json";
import pastelClayThemeJson from "../../public/themes/pastel-clay.json";
import purpleThemeJson from "../../public/themes/purple.json";
import sunsetCoralThemeJson from "../../public/themes/sunset-coral.json";
import swissEditorialThemeJson from "../../public/themes/swiss-editorial.json";
import warmOrangeThemeJson from "../../public/themes/warm-orange.json";

export interface CanvasTokenVar {
  name: string;
  value: string;
}

export interface CanvasTextClass {
  className: string;
  fontFamily?: string;
  fontSizePx?: number;
  fontWeight?: number;
  color?: string;
  textAlign?: string;
}

export interface CanvasTokens {
  colors: CanvasTokenVar[];
  fontVars: CanvasTokenVar[];
  defaultFont?: string;
  fontFamilies?: string[];
  textClasses?: CanvasTextClass[];
}

export interface ThemeCssTokenRefs {
  prefix: string;
  rootVarsDecl: string;
  bg: string;
  surface: string;
  surfaceAlt: string;
  overlay: string;
  title: string;
  text: string;
  border: string;
  primary: string;
  primaryHover: string;
  onPrimary: string;
  secondary: string;
  secondaryHover: string;
  accent: string;
  accentHover: string;
  accentSubtle: string;
  radius: string;
  radiusBtn: string;
  borderWidth: string;
  shadow: string;
  backdropCss: string;
  fontDisplay: string;
  fontBody: string;
  fontMono: string;
  sizeDisplay: string;
  sizeH1: string;
  sizeH2: string;
  sizeH3: string;
  sizeBody: string;
  sizeSm: string;
  lhHeading: string;
  lhBody: string;
}

export interface ThemeConfig {
  id: string;
  name: string;
  accent: string;
  accentHover: string;
  accentSubtle: string;
  bg: string;
  cardBg: string;
  surfaceAlt: string;
  overlay: string;
  titleColor: string;
  textColor: string;
  borderColor: string;
  onPrimary: string;
  secondary: string;
  secondaryHover: string;
  secondaryAccent: string;
  secondaryAccentHover: string;
  success: string;
  warning: string;
  error: string;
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
  radius: string;
  radiusBtn: string;
  borderWidth: string;
  isDark: boolean;
  radiusPx: number;
  buttonRadiusPx: number;
  borderWidthPx: number;
  cardShadow: string;
  backdropBlurPx?: number;
  stylePromptHint: string;
  sourceMapping?: ThemeMapping;
  css?: ThemeCssTokenRefs;
}

export const CANDIDATE_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-flash-latest",
];

const THEME_PROMPT_HINTS: Record<string, string> = {
  "material-design":
    "Material Design 3 style: clean white cards, Roboto typography, indigo #4f46e5 primary, 16px card corners and pill buttons.",
  "light-blue":
    "Clean modern SaaS aesthetic, crisp 1px borders, balanced whitespace, sapphire #2563eb primary.",
  dark: "Deep obsidian dark UI with warm amber highlights and refined contrast.",
  emerald:
    "Fresh organic aesthetic, pill-shaped buttons, generous soft corners, emerald #10b981 primary.",
  purple:
    "Futuristic dark neon style with subtle violet glow on cards and CTAs, Oswald display headings.",
  "warm-orange":
    "Warm artisanal studio vibe, friendly rounded cards, terracotta accents and serif display typography.",
  "neo-brutal":
    "Neo-Brutalist design: 0px sharp corners, thick 2px solid #09090b borders, hard offset box-shadow (4px 4px 0 #09090b), bold uppercase badges and high contrast.",
  "glass-aurora":
    "Glassmorphism UI: translucent frosted cards with backdrop-filter: blur(14px), luminous 1px rgba(255,255,255,0.22) borders, 18px corners and cyan accents.",
  "swiss-editorial":
    "Swiss International / Editorial layout: 0px radius, zero box-shadows, crisp 1px architectural divider lines, numbered indices (01, 02, 03) and Merriweather display typography.",
  "luxury-noir":
    "Quiet luxury aesthetic: champagne gold accent, ultra-subtle 2px corners, generous padding, hairline borders and restrained high-fashion tone.",
  "pastel-clay":
    "Soft tactile UI: extra-round 22px cards, pill buttons, airy pastel background and diffused lavender shadows.",
  "nordic-mono":
    "Scandinavian minimalism: calm cool slate surfaces, 8px corners, muted borders and crisp utilitarian clarity.",
  "sunset-coral":
    "Expressive creative agency style: warm blush backdrop, vibrant coral CTA buttons and 18px curved cards.",
  "default-navy-light":
    "Base ULON design system: crisp white cards, navy primary, teal accent, Merriweather + Inter typography.",
};

interface ParsedRgb {
  r: number;
  g: number;
  b: number;
  a: number;
}

function extractConcreteCssColor(raw: string): string {
  const trimmed = raw.trim();
  const varMatch = trimmed.match(/^var\(\s*--[^,)]+\s*,\s*(.+)\)$/);
  if (varMatch) return varMatch[1].trim();
  return trimmed;
}

function parseNumericPx(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (/^\d+(?:\.\d+)?rem$/i.test(trimmed)) {
    return Math.round(parseFloat(trimmed) * 16);
  }
  const n = parseFloat(trimmed);
  return Number.isFinite(n) ? n : fallback;
}

export function parseCssColorToRgb(raw: string): ParsedRgb | null {
  const concrete = extractConcreteCssColor(raw).toLowerCase();

  const hexMatch = concrete.match(/^#([0-9a-f]{3,8})$/);
  if (hexMatch) {
    const hex = hexMatch[1];
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
      return { r, g, b, a };
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      return { r, g, b, a };
    }
  }

  const rgbMatch = concrete.match(
    /^rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/,
  );
  if (rgbMatch) {
    const r = Math.min(255, Number(rgbMatch[1]));
    const g = Math.min(255, Number(rgbMatch[2]));
    const b = Math.min(255, Number(rgbMatch[3]));
    let a = 1;
    if (rgbMatch[4] !== undefined) {
      a = rgbMatch[4].endsWith("%")
        ? parseFloat(rgbMatch[4]) / 100
        : parseFloat(rgbMatch[4]);
    }
    return { r, g, b, a: Number.isFinite(a) ? a : 1 };
  }

  return null;
}

function getLuminance({ r, g, b }: ParsedRgb): number {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function getSaturation({ r, g, b }: ParsedRgb): number {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === min) return 0;
  const l = (max + min) / 2;
  const d = max - min;
  return l > 0.5 ? d / (2 - max - min) : d / (max + min);
}

function colorDistance(a: ParsedRgb, b: ParsedRgb): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  const da = (a.a - b.a) * 255;
  return dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11 + da * da * 0.5;
}

export function themeMappingToThemeConfig(
  rawMapping: ThemeMappingPresetInput | ThemeMapping,
): ThemeConfig {
  const mapping = normalizeThemeMapping(rawMapping);
  const bgRgb =
    parseCssColorToRgb(mapping.colors.bg) ??
    parseCssColorToRgb(mapping.colors.surfaceAlt);
  const textRgb = parseCssColorToRgb(mapping.colors.text);
  const isDark = bgRgb
    ? getLuminance(bgRgb) < 0.45
    : textRgb
      ? getLuminance(textRgb) > 0.65
      : false;

  const surfaceRgb = parseCssColorToRgb(mapping.colors.surface);
  const isTranslucentGlass =
    mapping.id === "glass-aurora" ||
    Boolean(surfaceRgb && surfaceRgb.a > 0 && surfaceRgb.a < 0.9);

  return {
    id: mapping.id,
    name: mapping.name,
    accent: mapping.colors.primary,
    accentHover: mapping.colors.primaryHover,
    accentSubtle: `color-mix(in srgb, ${mapping.colors.primary} 14%, transparent)`,
    bg: mapping.colors.bg,
    cardBg: mapping.colors.surface,
    surfaceAlt: mapping.colors.surfaceAlt,
    overlay: mapping.colors.overlay,
    titleColor: mapping.colors.text,
    textColor: mapping.colors.textMuted,
    borderColor: mapping.colors.border,
    onPrimary: mapping.colors.onPrimary,
    secondary: mapping.colors.secondary,
    secondaryHover: mapping.colors.secondaryHover,
    secondaryAccent: mapping.colors.accent,
    secondaryAccentHover: mapping.colors.accentHover,
    success: mapping.colors.success,
    warning: mapping.colors.warning,
    error: mapping.colors.error,
    fontDisplay: mapping.typography.fontDisplay,
    fontBody: mapping.typography.fontBody,
    fontMono: mapping.typography.fontMono,
    sizeDisplay: mapping.typography.sizeDisplay,
    sizeH1: mapping.typography.sizeH1,
    sizeH2: mapping.typography.sizeH2,
    sizeH3: mapping.typography.sizeH3,
    sizeBody: mapping.typography.sizeBody,
    sizeSm: mapping.typography.sizeSm,
    lineHeightHeading: mapping.typography.lineHeightHeading,
    lineHeightBody: mapping.typography.lineHeightBody,
    radius: mapping.shape.radius,
    radiusBtn: mapping.shape.radiusBtn,
    borderWidth: mapping.shape.borderWidth,
    isDark,
    radiusPx: parseNumericPx(mapping.shape.radius, 12),
    buttonRadiusPx: parseNumericPx(mapping.shape.radiusBtn, 8),
    borderWidthPx: parseNumericPx(mapping.shape.borderWidth, 1),
    cardShadow: mapping.shape.shadow || "none",
    backdropBlurPx: isTranslucentGlass ? 14 : undefined,
    stylePromptHint:
      THEME_PROMPT_HINTS[mapping.id] ||
      `Theme "${mapping.name}": radius ${mapping.shape.radius}, button radius ${mapping.shape.radiusBtn}, border ${mapping.shape.borderWidth}.`,
    sourceMapping: mapping,
  };
}

const RAW_THEME_PRESETS: ThemeMappingPresetInput[] = [
  materialDesignThemeJson,
  lightBlueThemeJson,
  darkThemeJson,
  emeraldThemeJson,
  purpleThemeJson,
  warmOrangeThemeJson,
  neoBrutalThemeJson,
  glassAuroraThemeJson,
  swissEditorialThemeJson,
  luxuryNoirThemeJson,
  pastelClayThemeJson,
  nordicMonoThemeJson,
  sunsetCoralThemeJson,
];

export const THEME_PALETTES: Record<string, ThemeConfig> = Object.fromEntries([
  ...RAW_THEME_PRESETS.map((p) => [p.id, themeMappingToThemeConfig(p)]),
  [DEFAULT_THEME_MAPPING.id, themeMappingToThemeConfig(DEFAULT_THEME_MAPPING)],
]);

export function resolveTheme(
  themeId?: string,
  promptText: string = "",
  customThemeMapping?: ThemeMapping | null,
): ThemeConfig {
  if (
    customThemeMapping &&
    (!themeId || themeId === "auto" || themeId === customThemeMapping.id)
  ) {
    return themeMappingToThemeConfig(customThemeMapping);
  }

  if (themeId && themeId !== "auto" && THEME_PALETTES[themeId]) {
    return THEME_PALETTES[themeId];
  }

  const p = promptText.toLowerCase();
  if (
    p.includes("материал") ||
    p.includes("material") ||
    p.includes("android")
  ) {
    return THEME_PALETTES["material-design"];
  }
  if (
    p.includes("брутал") ||
    p.includes("brutal") ||
    p.includes("стрит") ||
    p.includes("street")
  ) {
    return THEME_PALETTES["neo-brutal"];
  }
  if (
    p.includes("стекл") ||
    p.includes("glass") ||
    p.includes("web3") ||
    p.includes("космос")
  ) {
    return THEME_PALETTES["glass-aurora"];
  }
  if (
    p.includes("архитек") ||
    p.includes("журнал") ||
    p.includes("editorial") ||
    p.includes("swiss")
  ) {
    return THEME_PALETTES["swiss-editorial"];
  }
  if (
    p.includes("люкс") ||
    p.includes("ювелир") ||
    p.includes("часы") ||
    p.includes("luxury") ||
    p.includes("отель")
  ) {
    return THEME_PALETTES["luxury-noir"];
  }
  if (
    p.includes("детск") ||
    p.includes("образован") ||
    p.includes("pastel") ||
    p.includes("медицин")
  ) {
    return THEME_PALETTES["pastel-clay"];
  }
  if (
    p.includes("барбер") ||
    p.includes("темн") ||
    p.includes("dark") ||
    p.includes("crypto")
  ) {
    return THEME_PALETTES.dark;
  }
  if (
    p.includes("фитнес") ||
    p.includes("эко") ||
    p.includes("зелен") ||
    p.includes("здоров") ||
    p.includes("eco")
  ) {
    return THEME_PALETTES.emerald;
  }
  if (
    p.includes("кофе") ||
    p.includes("еда") ||
    p.includes("пекарн") ||
    p.includes("крафт") ||
    p.includes("coffee")
  ) {
    return THEME_PALETTES["warm-orange"];
  }
  if (
    p.includes("кибер") ||
    p.includes("гейм") ||
    p.includes("неон") ||
    p.includes("ai") ||
    p.includes("saas")
  ) {
    return THEME_PALETTES.purple;
  }
  return THEME_PALETTES["light-blue"];
}

function pickVarByKeywordsOrScore(
  entries: Array<{
    name: string;
    rgb: ParsedRgb | null;
    lum: number;
    sat: number;
  }>,
  keywords: string[],
  scorer: (e: {
    name: string;
    rgb: ParsedRgb | null;
    lum: number;
    sat: number;
  }) => number,
): string {
  for (const kw of keywords) {
    const found = entries.find((e) => e.name.toLowerCase().includes(kw));
    if (found) return `var(${found.name})`;
  }
  const sorted = [...entries].sort((a, b) => scorer(b) - scorer(a));
  return `var(${sorted[0].name})`;
}

export function buildThemeFromCanvasTokens(
  colors: CanvasTokenVar[],
  styleReference?: ThemeConfig,
): ThemeConfig {
  const ref = styleReference ?? THEME_PALETTES["light-blue"];
  if (colors.length === 0) return ref;

  const entries = colors.map((c) => {
    const rgb = parseCssColorToRgb(c.value);
    return {
      name: c.name,
      rgb,
      lum: rgb ? getLuminance(rgb) : 0.5,
      sat: rgb ? getSaturation(rgb) : 0,
    };
  });

  const opaque = entries.filter((e) => !e.rgb || e.rgb.a >= 0.75);
  const pool = opaque.length > 0 ? opaque : entries;

  const avgLum = pool.reduce((sum, e) => sum + e.lum, 0) / pool.length;
  const isDark = avgLum < 0.45;

  const bg = pickVarByKeywordsOrScore(
    pool,
    ["section-bg", "page-bg", "bg", "background", "canvas"],
    (e) => (isDark ? 1 - e.lum : e.lum) - e.sat * 0.4,
  );

  const cardBg = pickVarByKeywordsOrScore(
    pool,
    ["card", "surface", "panel"],
    (e) => (isDark ? 1 - Math.abs(e.lum - 0.14) : e.lum) - e.sat * 0.35,
  );

  const titleColor = pickVarByKeywordsOrScore(
    pool,
    ["title", "heading", "foreground", "ink"],
    (e) => (isDark ? e.lum : 1 - e.lum) - e.sat * 0.3,
  );

  const textColor = pickVarByKeywordsOrScore(
    pool,
    ["text", "body", "muted", "secondary"],
    (e) => (isDark ? e.lum * 0.85 : (1 - e.lum) * 0.85) - e.sat * 0.3,
  );

  const borderColor = pickVarByKeywordsOrScore(
    pool,
    ["border", "stroke", "divider", "line"],
    (e) => 1 - Math.abs(e.lum - (isDark ? 0.22 : 0.85)) - e.sat * 0.3,
  );

  const accent = pickVarByKeywordsOrScore(
    pool,
    ["accent", "primary", "brand", "btn", "button"],
    (e) => e.sat * 2 + (1 - Math.abs(e.lum - 0.5)) * 0.3,
  );

  const accentHover = entries.find((e) => {
    const n = e.name.toLowerCase();
    return n.includes("accent-hover") || n.includes("hover");
  })?.name;

  const accentSubtle = entries.find((e) => {
    const n = e.name.toLowerCase();
    return n.includes("subtle") || n.includes("tint");
  })?.name;

  return {
    ...ref,
    id: styleReference?.id || "canvas-tokens",
    name: styleReference?.name || "Canvas Tokens",
    bg,
    cardBg,
    surfaceAlt: cardBg,
    titleColor,
    textColor,
    borderColor,
    accent,
    accentHover: accentHover ? `var(${accentHover})` : accent,
    accentSubtle: accentSubtle
      ? `var(${accentSubtle})`
      : `color-mix(in srgb, ${accent} 14%, transparent)`,
    isDark,
  };
}

/**
 * Produces the 32 standard --site-* tokens from ThemeConfig / ThemeMapping
 * for `:root` or isolated section scoping (.palette-<theme>-<uid>).
 */
export function buildDefaultPaletteVars(theme: ThemeConfig): CanvasTokenVar[] {
  return [
    { name: "--site-bg", value: theme.bg },
    { name: "--site-surface", value: theme.cardBg },
    { name: "--site-surface-alt", value: theme.surfaceAlt },
    { name: "--site-overlay", value: theme.overlay },
    { name: "--site-text", value: theme.titleColor },
    { name: "--site-text-muted", value: theme.textColor },
    { name: "--site-border", value: theme.borderColor },
    { name: "--site-primary", value: theme.accent },
    { name: "--site-primary-hover", value: theme.accentHover },
    { name: "--site-on-primary", value: theme.onPrimary },
    { name: "--site-secondary", value: theme.secondary },
    { name: "--site-secondary-hover", value: theme.secondaryHover },
    { name: "--site-accent", value: theme.secondaryAccent },
    { name: "--site-accent-hover", value: theme.secondaryAccentHover },
    { name: "--site-success", value: theme.success },
    { name: "--site-warning", value: theme.warning },
    { name: "--site-error", value: theme.error },
    { name: "--site-font-display", value: theme.fontDisplay },
    { name: "--site-font-body", value: theme.fontBody },
    { name: "--site-font-mono", value: theme.fontMono },
    { name: "--site-size-display", value: theme.sizeDisplay },
    { name: "--site-size-h1", value: theme.sizeH1 },
    { name: "--site-size-h2", value: theme.sizeH2 },
    { name: "--site-size-h3", value: theme.sizeH3 },
    { name: "--site-size-body", value: theme.sizeBody },
    { name: "--site-size-sm", value: theme.sizeSm },
    { name: "--site-line-height-heading", value: theme.lineHeightHeading },
    { name: "--site-line-height-body", value: theme.lineHeightBody },
    { name: "--site-radius", value: theme.radius },
    { name: "--site-radius-btn", value: theme.radiusBtn },
    { name: "--site-border-width", value: theme.borderWidth },
    { name: "--site-shadow", value: theme.cardShadow },
  ];
}

/**
 * Direct ULON contract proxy:
 * Every token points strictly to var(--site-*, <themeFallback>) without
 * generating intermediate --<prefix>-* variable cascades on section roots.
 */
export function buildDualLayerThemeProxy(
  theme: ThemeConfig,
  _prefix = "site",
  _options?: { directColors?: boolean },
): ThemeConfig {
  const backdropCss = theme.backdropBlurPx
    ? `backdrop-filter: blur(${theme.backdropBlurPx}px); -webkit-backdrop-filter: blur(${theme.backdropBlurPx}px);`
    : "";

  const cssRefs: ThemeCssTokenRefs = {
    prefix: "site",
    rootVarsDecl: "",
    bg: `var(--site-bg, ${theme.bg})`,
    surface: `var(--site-surface, ${theme.cardBg})`,
    surfaceAlt: `var(--site-surface-alt, ${theme.surfaceAlt})`,
    overlay: `var(--site-overlay, ${theme.overlay})`,
    title: `var(--site-text, ${theme.titleColor})`,
    text: `var(--site-text-muted, ${theme.textColor})`,
    border: `var(--site-border, ${theme.borderColor})`,
    primary: `var(--site-primary, ${theme.accent})`,
    primaryHover: `var(--site-primary-hover, ${theme.accentHover})`,
    onPrimary: `var(--site-on-primary, ${theme.onPrimary})`,
    secondary: `var(--site-secondary, ${theme.secondary})`,
    secondaryHover: `var(--site-secondary-hover, ${theme.secondaryHover})`,
    accent: `var(--site-accent, ${theme.secondaryAccent})`,
    accentHover: `var(--site-accent-hover, ${theme.secondaryAccentHover})`,
    accentSubtle: `color-mix(in srgb, var(--site-primary, ${theme.accent}) 14%, transparent)`,
    radius: `var(--site-radius, ${theme.radius})`,
    radiusBtn: `var(--site-radius-btn, ${theme.radiusBtn})`,
    borderWidth: `var(--site-border-width, ${theme.borderWidth})`,
    shadow: `var(--site-shadow, ${theme.cardShadow})`,
    backdropCss,
    fontDisplay: `var(--site-font-display, ${theme.fontDisplay})`,
    fontBody: `var(--site-font-body, ${theme.fontBody})`,
    fontMono: `var(--site-font-mono, ${theme.fontMono})`,
    sizeDisplay: `var(--site-size-display, ${theme.sizeDisplay})`,
    sizeH1: `var(--site-size-h1, ${theme.sizeH1})`,
    sizeH2: `var(--site-size-h2, ${theme.sizeH2})`,
    sizeH3: `var(--site-size-h3, ${theme.sizeH3})`,
    sizeBody: `var(--site-size-body, ${theme.sizeBody})`,
    sizeSm: `var(--site-size-sm, ${theme.sizeSm})`,
    lhHeading: `var(--site-line-height-heading, ${theme.lineHeightHeading})`,
    lhBody: `var(--site-line-height-body, ${theme.lineHeightBody})`,
  };

  return {
    ...theme,
    bg: cssRefs.bg,
    cardBg: cssRefs.surface,
    surfaceAlt: cssRefs.surfaceAlt,
    overlay: cssRefs.overlay,
    titleColor: cssRefs.title,
    textColor: cssRefs.text,
    borderColor: cssRefs.border,
    accent: cssRefs.primary,
    accentHover: cssRefs.primaryHover,
    onPrimary: cssRefs.onPrimary,
    secondary: cssRefs.secondary,
    secondaryHover: cssRefs.secondaryHover,
    secondaryAccent: cssRefs.accent,
    secondaryAccentHover: cssRefs.accentHover,
    accentSubtle: cssRefs.accentSubtle,
    fontDisplay: cssRefs.fontDisplay,
    fontBody: cssRefs.fontBody,
    fontMono: cssRefs.fontMono,
    sizeDisplay: cssRefs.sizeDisplay,
    sizeH1: cssRefs.sizeH1,
    sizeH2: cssRefs.sizeH2,
    sizeH3: cssRefs.sizeH3,
    sizeBody: cssRefs.sizeBody,
    sizeSm: cssRefs.sizeSm,
    lineHeightHeading: cssRefs.lhHeading,
    lineHeightBody: cssRefs.lhBody,
    radius: cssRefs.radius,
    radiusBtn: cssRefs.radiusBtn,
    borderWidth: cssRefs.borderWidth,
    cardShadow: cssRefs.shadow,
    css: cssRefs,
  };
}

export function buildCssVarThemeProxy(
  theme: ThemeConfig,
  prefix = "site",
): ThemeConfig {
  return buildDualLayerThemeProxy(theme, prefix);
}

export function buildRootStyleNode(vars: CanvasTokenVar[]): HtmlNode {
  const body = vars.map((v) => `  ${v.name}: ${v.value};`).join("\n");
  return {
    tag: "style",
    text: `:root {\n${body}\n}`,
    class: "",
    style: "",
    attributes: {},
    children: [],
  };
}
export function getDefaultSiteThemeProxy(): ThemeConfig {
  return buildDualLayerThemeProxy(
    themeMappingToThemeConfig(DEFAULT_THEME_MAPPING),
    "site",
  );
}
/**
 * Attaches --site-* CSS variables onto the first non-script/style root node under
 * a unique theme scope class so ONLY this section keeps its own palette without
 * overwriting global `:root` variables of existing sections on the canvas.
 */
export function applyIsolatedPaletteVars(
  nodes: HtmlNode[],
  vars: CanvasTokenVar[],
  themeId: string,
): HtmlNode[] {
  if (vars.length === 0 || nodes.length === 0) return nodes;

  const safeTheme = (themeId || "custom")
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/^-+|-+$/g, "");
  const scopeUid = `${Date.now().toString(36).slice(-4)}${Math.random()
    .toString(36)
    .slice(2, 5)}`;
  const scopeClass = `palette-${safeTheme}-${scopeUid}`;
  const varsDecl = vars.map((v) => `${v.name}: ${v.value};`).join(" ");

  let applied = false;
  return nodes.map((node) => {
    const tag = (node.tag || "").toLowerCase();
    if (applied || tag === "script" || tag === "style") {
      return node;
    }
    applied = true;
    const existingClass = (node.class || "").trim();
    const nextClass = existingClass
      ? `${scopeClass} ${existingClass}`
      : scopeClass;
    const existingStyle = (node.style || "").trim();
    const nextStyle = existingStyle ? `${varsDecl} ${existingStyle}` : varsDecl;

    return {
      ...node,
      class: nextClass,
      style: nextStyle,
    };
  });
}

export function hasSitePaletteVars(colors: CanvasTokenVar[] = []): boolean {
  const validNames = new Set(
    colors
      .filter((c) => {
        const name = (c.name || "").trim();
        const val = (c.value || "").trim();
        if (!name.startsWith("--site-") || !val) return false;
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return !new RegExp(`var\\(\\s*${escaped}(?:\\s*,|\\s*\\))`, "i").test(
          val,
        );
      })
      .map((c) => c.name.trim().toLowerCase()),
  );
  return (
    validNames.has("--site-bg") &&
    validNames.has("--site-surface") &&
    validNames.has("--site-text") &&
    validNames.has("--site-primary")
  );
}

export function finalizeSectionPaletteNodes(params: {
  nodes: HtmlNode[];
  siteVars: CanvasTokenVar[];
  themeId: string;
  canvasColors?: CanvasTokenVar[];
  isolatePalette?: boolean;
}): HtmlNode[] {
  const {
    nodes,
    siteVars,
    themeId,
    canvasColors = [],
    isolatePalette = false,
  } = params;

  if (isolatePalette) {
    return applyIsolatedPaletteVars(nodes, siteVars, themeId);
  }
  if (!hasSitePaletteVars(canvasColors)) {
    return [buildRootStyleNode(siteVars), ...nodes];
  }
  return nodes;
}

function findClosestColorVar(
  rawColor: string,
  candidates: Array<{ name: string; rawLower: string; rgb: ParsedRgb | null }>,
): string | null {
  if (candidates.length === 0) return null;
  const lower = rawColor.trim().toLowerCase();

  const exact = candidates.find((c) => c.rawLower === lower);
  if (exact) return `var(${exact.name})`;

  const targetRgb = parseCssColorToRgb(lower);
  if (!targetRgb) return null;

  let best: string | null = null;
  let bestDist = Infinity;

  for (const c of candidates) {
    if (!c.rgb) continue;
    if (Math.abs(targetRgb.a - c.rgb.a) > 0.25) continue;

    const dist = colorDistance(targetRgb, c.rgb);
    if (dist < bestDist) {
      bestDist = dist;
      best = `var(${c.name})`;
    }
  }

  return bestDist <= 3500 ? best : null;
}

const RAW_COLOR_REGEX =
  /#(?:[0-9a-fA-F]{3,8})\b|rgba?\([^)]+\)|hsla?\([^)]+\)/g;

function rewriteStyleWithCanvasTokens(
  style: string,
  colorCandidates: Array<{
    name: string;
    rawLower: string;
    rgb: ParsedRgb | null;
  }>,
  tokens: CanvasTokens,
  rewriteColors = true,
): string {
  if (!style) return style;
  let next = style;

  if (rewriteColors && colorCandidates.length > 0) {
    const protectedBlocks: string[] = [];
    const protect = (m: string) => {
      const idx = protectedBlocks.length;
      protectedBlocks.push(m);
      return `__PROTECTED_BLOCK_${idx}__`;
    };

    next = next.replace(/:root\s*\{[\s\S]*?\}/gi, protect);
    next = next.replace(/var\([^)]*\)/g, protect);

    next = next.replace(RAW_COLOR_REGEX, (match) => {
      return findClosestColorVar(match, colorCandidates) ?? match;
    });

    next = next.replace(
      /__PROTECTED_BLOCK_(\d+)__/g,
      (_, i) => protectedBlocks[Number(i)],
    );
  }

  const fontVar = tokens.fontVars[0]?.name;
  const targetFont = fontVar
    ? `var(${fontVar})`
    : tokens.defaultFont
      ? `'${tokens.defaultFont}', sans-serif`
      : tokens.fontFamilies?.[0]
        ? `'${tokens.fontFamilies[0]}', sans-serif`
        : null;

  if (targetFont) {
    const allowedFamilies = new Set(
      [tokens.defaultFont, ...(tokens.fontFamilies ?? [])]
        .filter((f): f is string => Boolean(f))
        .map((f) => f.toLowerCase()),
    );
    const allowedFontVars = new Set(tokens.fontVars.map((v) => v.name));

    next = next.replace(
      /font-family\s*:\s*([^;]+)(;?)/gi,
      (full, val: string, semi: string) => {
        const varMatch = val.match(/var\(\s*(--[a-zA-Z0-9_-]+)/);
        if (varMatch && allowedFontVars.has(varMatch[1])) {
          return full;
        }
        const lowerVal = val.toLowerCase();
        for (const fam of allowedFamilies) {
          if (lowerVal.includes(fam)) return full;
        }
        return `font-family: ${targetFont}${semi}`;
      },
    );
  }

  return next;
}

const TEXT_TAGS = new Set([
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "span",
  "a",
  "button",
  "li",
  "label",
  "strong",
  "em",
  "small",
]);

const DEFAULT_TAG_TYPOGRAPHY: Record<string, { size: number; weight: number }> =
  {
    h1: { size: 42, weight: 700 },
    h2: { size: 32, weight: 700 },
    h3: { size: 20, weight: 600 },
    h4: { size: 18, weight: 600 },
    h5: { size: 16, weight: 600 },
    h6: { size: 14, weight: 600 },
    p: { size: 15, weight: 400 },
    li: { size: 15, weight: 400 },
    button: { size: 15, weight: 600 },
    a: { size: 15, weight: 600 },
    span: { size: 13, weight: 500 },
    label: { size: 13, weight: 500 },
    strong: { size: 15, weight: 700 },
    em: { size: 15, weight: 400 },
    small: { size: 12, weight: 400 },
  };

function hasFilledBackground(style: string): boolean {
  const bgMatch = style.match(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/i);
  if (!bgMatch) return false;
  const val = bgMatch[1].trim().toLowerCase();
  return (
    val !== "transparent" &&
    val !== "none" &&
    val !== "inherit" &&
    !val.includes("-surface") &&
    !val.includes("-bg")
  );
}

function pickBestTextClass(
  tag: string,
  style: string,
  textClasses: CanvasTextClass[],
): CanvasTextClass | null {
  if (textClasses.length === 0) return null;

  const sizeMatch = style.match(/(?:^|;)\s*font-size\s*:\s*([\d.]+)px/i);
  const weightMatch = style.match(/(?:^|;)\s*font-weight\s*:\s*(\d{3})/i);
  const defaults = DEFAULT_TAG_TYPOGRAPHY[tag] ?? { size: 15, weight: 400 };

  const targetSize = sizeMatch ? Number(sizeMatch[1]) : defaults.size;
  const targetWeight = weightMatch ? Number(weightMatch[1]) : defaults.weight;

  let best: CanvasTextClass | null = null;
  let bestScore = Infinity;

  for (const tc of textClasses) {
    const sizeDiff = Math.abs((tc.fontSizePx ?? 16) - targetSize);
    const weightDiff = Math.abs((tc.fontWeight ?? 400) - targetWeight) * 0.025;
    const score = sizeDiff + weightDiff;
    if (score < bestScore) {
      bestScore = score;
      best = tc;
    }
  }

  return best;
}

function stripTypographyFromStyle(
  style: string,
  matched: CanvasTextClass,
  preserveColor: boolean,
): string {
  if (!style) return style;

  let next = style.replace(
    /(?:^|;)\s*(?:font-family|font-size|font-weight|line-height|letter-spacing)\s*:[^;]*(?=;|$)/gi,
    "",
  );

  if (!preserveColor && matched.color) {
    next = next.replace(/(?:^|;)\s*color\s*:[^;]*(?=;|$)/gi, "");
  }

  if (matched.textAlign) {
    next = next.replace(
      /(?:^|;)\s*text-align\s*:\s*([^;]+)(?=;|$)/gi,
      (full, val: string) =>
        val.trim().toLowerCase() === matched.textAlign?.toLowerCase()
          ? ""
          : full,
    );
  }

  return next
    .replace(/;\s*;+/g, ";")
    .replace(/^\s*;\s*/, "")
    .trim();
}

export function applyCanvasTokensToNodes(
  nodes: HtmlNode[],
  tokens: CanvasTokens,
  options?: { rewriteColors?: boolean },
): HtmlNode[] {
  const rewriteColors = options?.rewriteColors ?? true;
  const colorCandidates = tokens.colors.map((c) => ({
    name: c.name,
    rawLower: c.value.trim().toLowerCase(),
    rgb: parseCssColorToRgb(c.value),
  }));
  const textClasses = tokens.textClasses ?? [];
  const textClassSet = new Set(textClasses.map((t) => t.className));
  let autoClassSeq = 0;

  const visit = (node: HtmlNode): HtmlNode => {
    if (node.tag === "script" || node.tag === "style") {
      return node;
    }

    const tag = (node.tag || "div").toLowerCase();
    let nextClass = (node.class || "").trim();
    let nextStyle =
      typeof node.style === "string"
        ? rewriteStyleWithCanvasTokens(
            node.style,
            colorCandidates,
            tokens,
            rewriteColors,
          )
        : node.style;

    if (
      textClasses.length > 0 &&
      TEXT_TAGS.has(tag) &&
      typeof node.text === "string" &&
      node.text.trim().length > 0 &&
      typeof nextStyle === "string"
    ) {
      const classList = nextClass.split(/\s+/).filter(Boolean);
      const existingTextClassName = classList.find((c) => textClassSet.has(c));
      const matched = existingTextClassName
        ? (textClasses.find((t) => t.className === existingTextClassName) ??
          null)
        : pickBestTextClass(tag, nextStyle, textClasses);

      if (matched) {
        const ownClasses = classList.filter((c) => !textClassSet.has(c));
        const hasPrimaryOwnClass = ownClasses.some(
          (c) =>
            !c.includes(":") && !c.startsWith("flex") && !c.startsWith("grid"),
        );

        if (!hasPrimaryOwnClass) {
          autoClassSeq += 1;
          ownClasses.unshift(`ai-${tag}-${autoClassSeq}`);
        }

        nextClass = [...ownClasses, matched.className].join(" ");
        const isFilledButtonOrBadge =
          tag === "button" ||
          ((tag === "a" || tag === "span") && hasFilledBackground(nextStyle));
        nextStyle = stripTypographyFromStyle(
          nextStyle,
          matched,
          isFilledButtonOrBadge,
        );
      }
    }

    return {
      ...node,
      class: nextClass,
      style: nextStyle,
      children: Array.isArray(node.children)
        ? node.children.map(visit)
        : node.children,
    };
  };

  return nodes.map(visit);
}

/**
 * Normalizes section nodes strictly to ULON `--site-*` contract tokens.
 */
export function applyDualLayerThemeToNodes(
  nodes: HtmlNode[],
  theme: ThemeConfig,
  prefix = "site",
  options?: { directColors?: boolean; preserveNodeTypography?: boolean },
): HtmlNode[] {
  if (!Array.isArray(nodes) || nodes.length === 0) return nodes;

  const proxy = buildDualLayerThemeProxy(theme, prefix, {
    directColors: options?.directColors,
  });
  const refs = proxy.css!;

  const varAliases: Array<[RegExp, string]> = [
    [/var\(\s*--site-bg(?:\s*,[^)]*)?\)/gi, refs.bg],
    [/var\(\s*--section-bg(?:\s*,[^)]*)?\)/gi, refs.bg],
    [/var\(\s*--site-surface-alt(?:\s*,[^)]*)?\)/gi, refs.surfaceAlt],
    [/var\(\s*--site-surface(?:\s*,[^)]*)?\)/gi, refs.surface],
    [/var\(\s*--card-bg(?:\s*,[^)]*)?\)/gi, refs.surface],
    [/var\(\s*--site-overlay(?:\s*,[^)]*)?\)/gi, refs.overlay],
    [/var\(\s*--site-text-muted(?:\s*,[^)]*)?\)/gi, refs.text],
    [/var\(\s*--text-color(?:\s*,[^)]*)?\)/gi, refs.text],
    [/var\(\s*--site-text(?:\s*,[^)]*)?\)/gi, refs.title],
    [/var\(\s*--title-color(?:\s*,[^)]*)?\)/gi, refs.title],
    [/var\(\s*--site-border(?:\s*,[^)]*)?\)/gi, refs.border],
    [/var\(\s*--border-color(?:\s*,[^)]*)?\)/gi, refs.border],
    [/var\(\s*--site-primary-hover(?:\s*,[^)]*)?\)/gi, refs.primaryHover],
    [/var\(\s*--accent-hover(?:\s*,[^)]*)?\)/gi, refs.primaryHover],
    [/var\(\s*--site-on-primary(?:\s*,[^)]*)?\)/gi, refs.onPrimary],
    [/var\(\s*--site-primary(?:\s*,[^)]*)?\)/gi, refs.primary],
    [/var\(\s*--accent-subtle(?:\s*,[^)]*)?\)/gi, refs.accentSubtle],
    [/var\(\s*--site-secondary-hover(?:\s*,[^)]*)?\)/gi, refs.secondaryHover],
    [/var\(\s*--site-secondary(?:\s*,[^)]*)?\)/gi, refs.secondary],
    [/var\(\s*--site-accent-hover(?:\s*,[^)]*)?\)/gi, refs.accentHover],
    [/var\(\s*--site-accent(?:\s*,[^)]*)?\)/gi, refs.accent],
    [/var\(\s*--accent(?:\s*,[^)]*)?\)/gi, refs.primary],
  ];

  let rootAttached = false;

  const visit = (node: HtmlNode, isRootCandidate: boolean): HtmlNode => {
    const tag = (node.tag || "div").toLowerCase();
    if (tag === "script" || tag === "style") return node;

    let style = (node.style || "").trim();
    for (const [pattern, target] of varAliases) {
      style = style.replace(pattern, target);
    }

    const isPrimaryAction =
      (tag === "button" || tag === "a") &&
      /(?:background(?:-color)?\s*:[^;]*primary|border-color\s*:[^;]*primary)/i.test(
        style,
      ) &&
      !/(?:background(?:-color)?\s*:\s*transparent)/i.test(style);

    const hasTransparentBg = /background(?:-color)?\s*:\s*transparent\b/i.test(
      style,
    );
    const hasNoBorder = /border\s*:\s*(?:none|0)\b/i.test(style);

    const isSecondaryAction =
      (tag === "button" || (tag === "a" && /padding\s*:/i.test(style))) &&
      !isPrimaryAction &&
      !(hasTransparentBg && hasNoBorder) &&
      /(?:border\s*:|background(?:-color)?\s*:)/i.test(style);

    if (isPrimaryAction) {
      if (!/--btn-bg\s*:/i.test(style)) {
        style = style
          .replace(
            /background(?:-color)?\s*:\s*[^;]+;?/gi,
            "background: var(--btn-bg);",
          )
          .replace(/\bcolor\s*:\s*#fff(?:fff)?\b/gi, "color: var(--btn-color)")
          .replace(/\bcolor\s*:\s*white\b/gi, "color: var(--btn-color)")
          .replace(
            /border-radius\s*:\s*[^;]+;?/gi,
            "border-radius: var(--btn-radius);",
          );
        if (!/color\s*:/i.test(style)) {
          style = `${style} color: var(--btn-color);`;
        } else {
          style = style.replace(
            /(?:^|;)\s*color\s*:\s*[^;]+/gi,
            "; color: var(--btn-color)",
          );
        }
        const btnVars = `--btn-bg: ${refs.primary}; --btn-hover: ${refs.primaryHover}; --btn-color: ${refs.onPrimary}; --btn-radius: ${refs.radiusBtn};`;
        const hoverRule = style.includes("&:hover")
          ? ""
          : " &:hover { background: var(--btn-hover); }";
        style = `${btnVars} ${style}${hoverRule}`
          .replace(/^\s*;\s*/, "")
          .trim();
      }
    } else if (isSecondaryAction) {
      if (!/--btn-bg\s*:/i.test(style)) {
        style = style
          .replace(
            /border-radius\s*:\s*[^;]+;?/gi,
            "border-radius: var(--btn-radius);",
          )
          .replace(
            /background(?:-color)?\s*:\s*[^;]+;?/gi,
            "background: var(--btn-bg);",
          );
        const btnVars = `--btn-bg: ${refs.surface}; --btn-hover: ${refs.surfaceAlt}; --btn-color: ${refs.title}; --btn-radius: ${refs.radiusBtn};`;
        const hoverRule = style.includes("&:hover")
          ? ""
          : " &:hover { background: var(--btn-hover); }";
        style = `${btnVars} ${style}${hoverRule}`
          .replace(/^\s*;\s*/, "")
          .trim();
      }
    } else {
      style = style.replace(
        /border-radius\s*:\s*(\d+(?:\.\d+)?px)\s*;?/gi,
        (full, pxVal: string) => {
          const n = parseFloat(pxVal);
          if (n >= 999 || n <= 1) return full;
          return `border-radius: ${refs.radius};`;
        },
      );

      if (
        /box-shadow\s*:/i.test(style) &&
        !/box-shadow\s*:\s*none/i.test(style)
      ) {
        style = style.replace(
          /box-shadow\s*:\s*[^;]+;?/gi,
          `box-shadow: ${refs.shadow};`,
        );
      }

      if (
        refs.backdropCss &&
        /background(?:-color)?\s*:[^;]*-surface\b/i.test(style) &&
        !/backdrop-filter\s*:/i.test(style)
      ) {
        style = `${style} ${refs.backdropCss}`;
      }
    }

    if (!options?.preserveNodeTypography) {
      if (tag === "h1" || tag === "h2" || tag === "h3" || tag === "h4") {
        if (!/font-family\s*:/i.test(style)) {
          style = `${style} font-family: ${refs.fontDisplay};`;
        }
        if (!/line-height\s*:/i.test(style)) {
          style = `${style} line-height: ${refs.lhHeading};`;
        }
      } else if (tag === "p" || tag === "li" || tag === "label") {
        if (!/font-family\s*:/i.test(style)) {
          style = `${style} font-family: ${refs.fontBody};`;
        }
        if (!/line-height\s*:/i.test(style)) {
          style = `${style} line-height: ${refs.lhBody};`;
        }
      }
    }

    if (isRootCandidate && !rootAttached) {
      rootAttached = true;
      if (!/font-family\s*:/i.test(style)) {
        style = `${style} font-family: ${refs.fontBody};`;
      }
    }

    return {
      ...node,
      style: style.replace(/\s+/g, " ").trim(),
      children: Array.isArray(node.children)
        ? node.children.map((ch) => visit(ch, false))
        : node.children,
    };
  };

  return nodes.map((n) => visit(n, !rootAttached));
}
