/**
 * @file themeGeneratorModel.ts
 * @description Модели, дефолтные значения, группы полей и генератор палитр для ModalThemeGenerator.
 */

import {
  DEFAULT_THEME_MAPPING,
  type ThemeMapping,
  type ThemeMappingColors,
  type ThemeMappingShape,
  type ThemeMappingTypography,
} from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";

export interface ThemeDraft {
  id: string;
  name: string;
  colors: ThemeMappingColors;
  typography: ThemeMappingTypography;
  shape: ThemeMappingShape;
}

export interface ColorFieldMeta {
  key: keyof ThemeMappingColors;
  label: string;
  group: "surfaces" | "brand" | "status";
  hint: string;
}

export const COLOR_FIELD_GROUPS: {
  id: ColorFieldMeta["group"];
  title: string;
}[] = [
  { id: "surfaces", title: "Surfaces, Text & Borders" },
  { id: "brand", title: "Primary, Secondary & Accent" },
  { id: "status", title: "Semantic Status" },
];

export const COLOR_FIELDS: ColorFieldMeta[] = [
  { key: "bg", label: "bg", group: "surfaces", hint: "Page background (--site-bg)" },
  { key: "surface", label: "surface", group: "surfaces", hint: "Card / panel surface" },
  { key: "surfaceAlt", label: "surfaceAlt", group: "surfaces", hint: "Secondary surface / subtle fill" },
  { key: "overlay", label: "overlay", group: "surfaces", hint: "Modal / backdrop overlay" },
  { key: "text", label: "text", group: "surfaces", hint: "Main foreground text" },
  { key: "textMuted", label: "textMuted", group: "surfaces", hint: "Secondary / caption text" },
  { key: "border", label: "border", group: "surfaces", hint: "Default border color" },

  { key: "primary", label: "primary", group: "brand", hint: "Main brand / CTA color" },
  { key: "primaryHover", label: "primaryHover", group: "brand", hint: "Primary hover state" },
  { key: "onPrimary", label: "onPrimary", group: "brand", hint: "Text/icon on primary" },
  { key: "secondary", label: "secondary", group: "brand", hint: "Secondary action color" },
  { key: "secondaryHover", label: "secondaryHover", group: "brand", hint: "Secondary hover state" },
  { key: "accent", label: "accent", group: "brand", hint: "Highlight / badge accent" },
  { key: "accentHover", label: "accentHover", group: "brand", hint: "Accent hover state" },

  { key: "success", label: "success", group: "status", hint: "Success state" },
  { key: "warning", label: "warning", group: "status", hint: "Warning state" },
  { key: "error", label: "error", group: "status", hint: "Error / danger state" },
];

export interface TypographyOption {
  label: string;
  value: string;
}

export const FONT_FAMILY_OPTIONS: TypographyOption[] = [
  { label: "Inter (--font-inter)", value: "var(--font-inter, 'Inter', sans-serif)" },
  { label: "Roboto (--font-roboto)", value: "var(--font-roboto, 'Roboto', sans-serif)" },
  { label: "Montserrat (--font-montserrat)", value: "var(--font-montserrat, 'Montserrat', sans-serif)" },
  { label: "Lato (--font-lato)", value: "var(--font-lato, 'Lato', sans-serif)" },
  { label: "Open Sans (--font-open-sans)", value: "var(--font-open-sans, 'Open Sans', sans-serif)" },
  { label: "Oswald (--font-oswald)", value: "var(--font-oswald, 'Oswald', sans-serif)" },
  { label: "Archivo Black (--font-archivo-black)", value: "var(--font-archivo-black, 'Archivo Black', sans-serif)" },
  { label: "Merriweather (--font-merriweather)", value: "var(--font-merriweather, 'Merriweather', serif)" },
  { label: "Geist Sans (--font-sans)", value: "var(--font-sans, var(--font-geist-sans), sans-serif)" },
];

export const FONT_MONO_OPTIONS: TypographyOption[] = [
  { label: "Mono (--font-mono)", value: "var(--font-mono, monospace)" },
  { label: "Geist Mono (--font-geist-mono)", value: "var(--font-mono, var(--font-geist-mono), monospace)" },
  { label: "JetBrains Mono", value: "'JetBrains Mono', monospace" },
  { label: "Fira Code", value: "'Fira Code', monospace" },
];

export const FONT_SIZE_OPTIONS: TypographyOption[] = [
  { label: "4XL — 3rem (--font-size-4xl)", value: "var(--font-size-4xl, 3rem)" },
  { label: "3XL — 2.25rem (--font-size-3xl)", value: "var(--font-size-3xl, 2.25rem)" },
  { label: "2XL — 1.875rem (--font-size-2xl)", value: "var(--font-size-2xl, 1.875rem)" },
  { label: "XL — 1.5rem (--font-size-xl)", value: "var(--font-size-xl, 1.5rem)" },
  { label: "LG — 1.125rem (--font-size-lg)", value: "var(--font-size-lg, 1.125rem)" },
  { label: "Base — 1rem (--font-size-base)", value: "var(--font-size-base, 1rem)" },
  { label: "SM — 0.875rem (--font-size-sm)", value: "var(--font-size-sm, 0.875rem)" },
  { label: "XS — 0.75rem (--font-size-xs)", value: "var(--font-size-xs, 0.75rem)" },
];

export const LINE_HEIGHT_OPTIONS: TypographyOption[] = [
  { label: "None — 1 (--line-height-none)", value: "var(--line-height-none, 1)" },
  { label: "Tight — 1.25 (--line-height-tight)", value: "var(--line-height-tight, 1.25)" },
  { label: "Snug — 1.375 (--line-height-snug)", value: "var(--line-height-snug, 1.375)" },
  { label: "Normal — 1.5 (--line-height-normal)", value: "var(--line-height-normal, 1.5)" },
  { label: "Relaxed — 1.625 (--line-height-relaxed)", value: "var(--line-height-relaxed, 1.625)" },
  { label: "Loose — 2 (--line-height-loose)", value: "var(--line-height-loose, 2)" },
];

export type TypographyFieldKind = "font" | "mono" | "size" | "lineHeight";

export const TYPOGRAPHY_FIELDS: {
  key: keyof ThemeMappingTypography;
  label: string;
  hint: string;
  kind: TypographyFieldKind;
}[] = [
  { key: "fontDisplay", label: "fontDisplay", hint: "Display / heading font stack", kind: "font" },
  { key: "fontBody", label: "fontBody", hint: "Body font stack", kind: "font" },
  { key: "fontMono", label: "fontMono", hint: "Monospace font stack", kind: "mono" },
  { key: "sizeDisplay", label: "sizeDisplay", hint: "Hero display size", kind: "size" },
  { key: "sizeH1", label: "sizeH1", hint: "H1 heading size", kind: "size" },
  { key: "sizeH2", label: "sizeH2", hint: "H2 heading size", kind: "size" },
  { key: "sizeH3", label: "sizeH3", hint: "H3 heading size", kind: "size" },
  { key: "sizeBody", label: "sizeBody", hint: "Base body size", kind: "size" },
  { key: "sizeSm", label: "sizeSm", hint: "Small / caption size", kind: "size" },
  { key: "lineHeightHeading", label: "lineHeightHeading", hint: "Heading line-height", kind: "lineHeight" },
  { key: "lineHeightBody", label: "lineHeightBody", hint: "Body line-height", kind: "lineHeight" },
];

export const SHAPE_FIELDS: {
  key: keyof ThemeMappingShape;
  label: string;
  hint: string;
}[] = [
  { key: "radius", label: "radius", hint: "Card / container border-radius" },
  { key: "radiusBtn", label: "radiusBtn", hint: "Button / input border-radius" },
  { key: "borderWidth", label: "borderWidth", hint: "Default border width" },
  { key: "shadow", label: "shadow", hint: "Elevation box-shadow" },
];

export const SHAPE_QUICK_PRESETS: {
  label: string;
  shape: ThemeMappingShape;
}[] = [
  {
    label: "Soft (12px)",
    shape: {
      radius: "12px",
      radiusBtn: "8px",
      borderWidth: "1px",
      shadow: "0 4px 14px rgba(15, 23, 42, 0.08)",
    },
  },
  {
    label: "Pill (20px)",
    shape: {
      radius: "20px",
      radiusBtn: "9999px",
      borderWidth: "1px",
      shadow: "0 10px 25px rgba(15, 23, 42, 0.10)",
    },
  },
  {
    label: "Sharp (2px)",
    shape: {
      radius: "2px",
      radiusBtn: "2px",
      borderWidth: "1px",
      shadow: "none",
    },
  },
  {
    label: "Neo-Brutal",
    shape: {
      radius: "0px",
      radiusBtn: "0px",
      borderWidth: "2px",
      shadow: "4px 4px 0px #111111",
    },
  },
];

export function createDefaultThemeDraft(): ThemeDraft {
  return {
    id: DEFAULT_THEME_MAPPING.id,
    name: DEFAULT_THEME_MAPPING.name,
    colors: { ...DEFAULT_THEME_MAPPING.colors },
    typography: { ...DEFAULT_THEME_MAPPING.typography },
    shape: { ...DEFAULT_THEME_MAPPING.shape },
  };
}

export function themeMappingToDraft(mapping: ThemeMapping): ThemeDraft {
  return {
    id: mapping.id,
    name: mapping.name,
    colors: { ...mapping.colors },
    typography: { ...mapping.typography },
    shape: { ...mapping.shape },
  };
}

/**
 * Извлекает #hex из строки вида "#2563eb" или "var(--blue-600, #2563eb)" для <input type="color">.
 */
export function extractHexFallback(value: string, fallback = "#3b82f6"): string {
  const match = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/.exec(value || "");
  if (!match) return fallback;
  const raw = match[1];
  if (raw.length === 3) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`.toLowerCase();
  }
  return `#${raw}`.toLowerCase();
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = extractHexFallback(hex, "#000000").slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")
  );
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return rgbToHex(
    r1 + (r2 - r1) * w,
    g1 + (g2 - g1) * w,
    b1 + (b2 - b1) * w,
  );
}

function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isDarkHex(hex: string): boolean {
  return getRelativeLuminance(hex) < 0.35;
}

export function getContrastText(bgHex: string): string {
  return getRelativeLuminance(bgHex) > 0.42 ? "#0f172a" : "#ffffff";
}

export interface PaletteSeeds {
  bg: string;
  primary: string;
  accent: string;
}

/**
 * Генерирует согласованную палитру из 17 цветов темы на основе 3 базовых цветов (bg, primary, accent).
 */
export function generatePaletteFromSeeds(
  seeds: PaletteSeeds,
): ThemeMappingColors {
  const bg = extractHexFallback(seeds.bg, "#f8fafc");
  const primary = extractHexFallback(seeds.primary, "#2563eb");
  const accent = extractHexFallback(seeds.accent, "#0ea5e9");
  const dark = isDarkHex(bg);

  const surface = dark ? mixHex(bg, "#ffffff", 0.06) : "#ffffff";
  const surfaceAlt = dark
    ? mixHex(bg, "#ffffff", 0.11)
    : mixHex(bg, primary, 0.06);
  const overlay = dark ? "rgba(0, 0, 0, 0.82)" : "rgba(15, 23, 42, 0.62)";
  const text = dark ? "#f8fafc" : "#0f172a";
  const textMuted = dark ? mixHex(bg, "#ffffff", 0.62) : mixHex(bg, "#0f172a", 0.58);
  const border = dark ? mixHex(bg, "#ffffff", 0.16) : mixHex(bg, "#0f172a", 0.15);

  const primaryHover = dark
    ? mixHex(primary, "#ffffff", 0.16)
    : mixHex(primary, "#000000", 0.16);
  const onPrimary = getContrastText(primary);

  const secondary = dark ? mixHex(bg, "#ffffff", 0.18) : mixHex(bg, "#0f172a", 0.45);
  const secondaryHover = dark
    ? mixHex(bg, "#ffffff", 0.28)
    : mixHex(bg, "#0f172a", 0.6);

  const accentHover = dark
    ? mixHex(accent, "#ffffff", 0.16)
    : mixHex(accent, "#000000", 0.16);

  return {
    bg,
    surface,
    surfaceAlt,
    overlay,
    text,
    textMuted,
    border,
    primary,
    primaryHover,
    onPrimary,
    secondary,
    secondaryHover,
    accent,
    accentHover,
    success: dark ? "#22c55e" : "#16a34a",
    warning: dark ? "#fbbf24" : "#f59e0b",
    error: dark ? "#ef4444" : "#dc2626",
  };
}
