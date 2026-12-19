import type { HtmlNode } from "@/types/HtmlNode";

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

export interface ThemeConfig {
  id: string;
  name: string;
  accent: string;
  accentHover: string;
  accentSubtle: string;
  bg: string;
  cardBg: string;
  titleColor: string;
  textColor: string;
  borderColor: string;
  isDark: boolean;
  radiusPx: number;
  buttonRadiusPx: number;
  borderWidthPx: number;
  cardShadow: string;
  backdropBlurPx?: number;
  stylePromptHint: string;
}

export const CANDIDATE_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-flash-latest",
];

export const THEME_PALETTES: Record<string, ThemeConfig> = {
  "light-blue": {
    id: "light-blue",
    name: "Light Business",
    accent: "#2563eb",
    accentHover: "#1d4ed8",
    accentSubtle: "rgba(37, 99, 235, 0.1)",
    bg: "#f8fafc",
    cardBg: "#ffffff",
    titleColor: "#0f172a",
    textColor: "#475569",
    borderColor: "#e2e8f0",
    isDark: false,
    radiusPx: 12,
    buttonRadiusPx: 8,
    borderWidthPx: 1,
    cardShadow: "0 4px 20px rgba(15, 23, 42, 0.05)",
    stylePromptHint:
      "Clean modern SaaS aesthetic, crisp 1px borders, balanced whitespace.",
  },
  dark: {
    id: "dark",
    name: "Dark Premium",
    accent: "#f59e0b",
    accentHover: "#d97706",
    accentSubtle: "rgba(245, 158, 11, 0.15)",
    bg: "#090d16",
    cardBg: "#131b2e",
    titleColor: "#f8fafc",
    textColor: "#94a3b8",
    borderColor: "#1e293b",
    isDark: true,
    radiusPx: 12,
    buttonRadiusPx: 8,
    borderWidthPx: 1,
    cardShadow: "0 12px 32px rgba(0, 0, 0, 0.35)",
    stylePromptHint:
      "Deep obsidian dark UI with warm amber highlights and refined contrast.",
  },
  emerald: {
    id: "emerald",
    name: "Emerald Eco",
    accent: "#10b981",
    accentHover: "#059669",
    accentSubtle: "rgba(16, 185, 129, 0.12)",
    bg: "#f0fdf4",
    cardBg: "#ffffff",
    titleColor: "#064e3b",
    textColor: "#374151",
    borderColor: "#bbf7d0",
    isDark: false,
    radiusPx: 16,
    buttonRadiusPx: 999,
    borderWidthPx: 1,
    cardShadow: "0 6px 24px rgba(6, 78, 59, 0.06)",
    stylePromptHint:
      "Fresh organic aesthetic, pill-shaped buttons, generous soft corners.",
  },
  purple: {
    id: "purple",
    name: "Neon Cyber",
    accent: "#8b5cf6",
    accentHover: "#7c3aed",
    accentSubtle: "rgba(139, 92, 246, 0.16)",
    bg: "#09090b",
    cardBg: "#141419",
    titleColor: "#fafafa",
    textColor: "#a1a1aa",
    borderColor: "#4c1d95",
    isDark: true,
    radiusPx: 10,
    buttonRadiusPx: 8,
    borderWidthPx: 1,
    cardShadow: "0 0 28px rgba(139, 92, 246, 0.22)",
    stylePromptHint:
      "Futuristic dark neon style with subtle violet glow on cards and CTAs.",
  },
  "warm-orange": {
    id: "warm-orange",
    name: "Warm Craft",
    accent: "#ea580c",
    accentHover: "#c2410c",
    accentSubtle: "rgba(234, 88, 12, 0.12)",
    bg: "#fffbeb",
    cardBg: "#ffffff",
    titleColor: "#78350f",
    textColor: "#92400e",
    borderColor: "#fed7aa",
    isDark: false,
    radiusPx: 14,
    buttonRadiusPx: 10,
    borderWidthPx: 1,
    cardShadow: "0 8px 20px rgba(120, 53, 15, 0.07)",
    stylePromptHint:
      "Warm artisanal studio vibe, friendly rounded cards and terracotta accents.",
  },
  "neo-brutal": {
    id: "neo-brutal",
    name: "Neo-Brutalism",
    accent: "#ff4d00",
    accentHover: "#e04300",
    accentSubtle: "#fde047",
    bg: "#fef9c3",
    cardBg: "#ffffff",
    titleColor: "#09090b",
    textColor: "#18181b",
    borderColor: "#09090b",
    isDark: false,
    radiusPx: 0,
    buttonRadiusPx: 0,
    borderWidthPx: 2,
    cardShadow: "6px 6px 0px #09090b",
    stylePromptHint:
      "Neo-Brutalist design: 0px sharp corners, thick 2px solid #09090b borders, hard offset box-shadow (6px 6px 0 #09090b), bold uppercase badges and high contrast.",
  },
  "glass-aurora": {
    id: "glass-aurora",
    name: "Glass Aurora",
    accent: "#22d3ee",
    accentHover: "#06b6d4",
    accentSubtle: "rgba(34, 211, 238, 0.15)",
    bg: "radial-gradient(circle at 15% 20%, #1e1b4b 0%, #090d16 55%, #06283d 100%)",
    cardBg: "rgba(255, 255, 255, 0.06)",
    titleColor: "#f8fafc",
    textColor: "#cbd5e1",
    borderColor: "rgba(255, 255, 255, 0.18)",
    isDark: true,
    radiusPx: 20,
    buttonRadiusPx: 999,
    borderWidthPx: 1,
    cardShadow: "0 16px 40px rgba(0, 0, 0, 0.35)",
    backdropBlurPx: 14,
    stylePromptHint:
      "Glassmorphism UI: translucent frosted cards with backdrop-filter: blur(14px), luminous 1px rgba(255,255,255,0.18) borders, 20px corners and cyan accents.",
  },
  "swiss-editorial": {
    id: "swiss-editorial",
    name: "Swiss Editorial",
    accent: "#dc2626",
    accentHover: "#b91c1c",
    accentSubtle: "rgba(220, 38, 38, 0.09)",
    bg: "#f5f5f0",
    cardBg: "#f5f5f0",
    titleColor: "#111111",
    textColor: "#404040",
    borderColor: "#111111",
    isDark: false,
    radiusPx: 0,
    buttonRadiusPx: 0,
    borderWidthPx: 1,
    cardShadow: "none",
    stylePromptHint:
      "Swiss International / Editorial layout: 0px radius, zero box-shadows, crisp 1px architectural divider lines, numbered indices (01, 02, 03) and bold typographic hierarchy.",
  },
  "luxury-noir": {
    id: "luxury-noir",
    name: "Luxury Noir",
    accent: "#d4af37",
    accentHover: "#b8962e",
    accentSubtle: "rgba(212, 175, 55, 0.14)",
    bg: "#0c0a09",
    cardBg: "#171412",
    titleColor: "#fafaf9",
    textColor: "#a8a29e",
    borderColor: "#292524",
    isDark: true,
    radiusPx: 2,
    buttonRadiusPx: 2,
    borderWidthPx: 1,
    cardShadow: "0 14px 36px rgba(0, 0, 0, 0.5)",
    stylePromptHint:
      "Quiet luxury aesthetic: champagne gold accent, ultra-subtle 2px corners, generous padding, hairline borders and restrained high-fashion tone.",
  },
  "pastel-clay": {
    id: "pastel-clay",
    name: "Pastel Soft UI",
    accent: "#6366f1",
    accentHover: "#4f46e5",
    accentSubtle: "rgba(99, 102, 241, 0.12)",
    bg: "#f5f3ff",
    cardBg: "#ffffff",
    titleColor: "#1e1b4b",
    textColor: "#5b557a",
    borderColor: "#e0e7ff",
    isDark: false,
    radiusPx: 24,
    buttonRadiusPx: 999,
    borderWidthPx: 1,
    cardShadow: "0 14px 34px rgba(99, 102, 241, 0.12)",
    stylePromptHint:
      "Soft tactile UI: extra-round 24px cards, pill buttons, airy pastel background and diffused lavender shadows.",
  },
  "nordic-mono": {
    id: "nordic-mono",
    name: "Nordic Minimal",
    accent: "#0d9488",
    accentHover: "#0f766e",
    accentSubtle: "rgba(13, 148, 136, 0.1)",
    bg: "#f1f5f9",
    cardBg: "#ffffff",
    titleColor: "#0f172a",
    textColor: "#64748b",
    borderColor: "#cbd5e1",
    isDark: false,
    radiusPx: 8,
    buttonRadiusPx: 6,
    borderWidthPx: 1,
    cardShadow: "0 1px 3px rgba(15, 23, 42, 0.06)",
    stylePromptHint:
      "Scandinavian minimalism: calm cool slate surfaces, 8px corners, muted borders and crisp utilitarian clarity.",
  },
  "sunset-coral": {
    id: "sunset-coral",
    name: "Sunset Studio",
    accent: "#f43f5e",
    accentHover: "#e11d48",
    accentSubtle: "rgba(244, 63, 94, 0.13)",
    bg: "#fff1f2",
    cardBg: "#ffffff",
    titleColor: "#4c0519",
    textColor: "#881337",
    borderColor: "#fecdd3",
    isDark: false,
    radiusPx: 18,
    buttonRadiusPx: 12,
    borderWidthPx: 1,
    cardShadow: "0 10px 28px rgba(244, 63, 94, 0.12)",
    stylePromptHint:
      "Expressive creative agency style: warm blush backdrop, vibrant coral CTA buttons and 18px curved cards.",
  },
};

export function resolveTheme(
  themeId?: string,
  promptText: string = "",
): ThemeConfig {
  if (themeId && themeId !== "auto" && THEME_PALETTES[themeId]) {
    return THEME_PALETTES[themeId];
  }

  const p = promptText.toLowerCase();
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

interface ParsedRgb {
  r: number;
  g: number;
  b: number;
  a: number;
}

export function parseCssColorToRgb(raw: string): ParsedRgb | null {
  const v = raw.trim().toLowerCase();

  const hexMatch = v.match(/^#([0-9a-f]{3,8})$/);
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

  const rgbMatch = v.match(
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
    id: styleReference?.id || "canvas-tokens",
    name: styleReference?.name || "Canvas Tokens",
    bg,
    cardBg,
    titleColor,
    textColor,
    borderColor,
    accent,
    accentHover: accentHover ? `var(${accentHover})` : accent,
    accentSubtle: accentSubtle
      ? `var(${accentSubtle})`
      : `color-mix(in srgb, ${accent} 14%, transparent)`,
    isDark,
    radiusPx: styleReference?.radiusPx ?? 12,
    buttonRadiusPx: styleReference?.buttonRadiusPx ?? 8,
    borderWidthPx: styleReference?.borderWidthPx ?? 1,
    cardShadow: styleReference?.cardShadow ?? "none",
    backdropBlurPx: styleReference?.backdropBlurPx,
    stylePromptHint:
      styleReference?.stylePromptHint ??
      "Follow canvas color tokens with clean balanced spacing.",
  };
}

export function buildDefaultPaletteVars(theme: ThemeConfig): CanvasTokenVar[] {
  return [
    { name: "--section-bg", value: theme.bg },
    { name: "--card-bg", value: theme.cardBg },
    { name: "--title-color", value: theme.titleColor },
    { name: "--text-color", value: theme.textColor },
    { name: "--border-color", value: theme.borderColor },
    { name: "--accent", value: theme.accent },
    { name: "--accent-hover", value: theme.accentHover },
    { name: "--accent-subtle", value: theme.accentSubtle },
  ];
}

export function buildCssVarThemeProxy(theme: ThemeConfig): ThemeConfig {
  return {
    ...theme,
    bg: "var(--section-bg)",
    cardBg: "var(--card-bg)",
    titleColor: "var(--title-color)",
    textColor: "var(--text-color)",
    borderColor: "var(--border-color)",
    accent: "var(--accent)",
    accentHover: "var(--accent-hover)",
    accentSubtle: "var(--accent-subtle)",
  };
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

/**
 * Attaches palette CSS variables onto the first non-script/style root node under
 * a unique theme scope class so the section keeps its own colors without overwriting
 * global `:root` variables of existing sections on the canvas.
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
  return val !== "transparent" && val !== "none" && val !== "inherit";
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
