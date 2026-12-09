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

/**
 * Builds a ThemeConfig whose values reference existing canvas CSS variables (`var(--...)`).
 */
export function buildThemeFromCanvasTokens(colors: CanvasTokenVar[]): ThemeConfig {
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

  const accentHover =
    entries.find((e) => {
      const n = e.name.toLowerCase();
      return n.includes("accent-hover") || n.includes("hover");
    })?.name;

  const accentSubtle =
    entries.find((e) => {
      const n = e.name.toLowerCase();
      return n.includes("subtle") || n.includes("tint");
    })?.name;

  return {
    id: "canvas-tokens",
    name: "Canvas Tokens",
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

export function buildCssVarThemeProxy(vars: CanvasTokenVar[]): ThemeConfig {
  const byName = new Map(vars.map((v) => [v.name, v]));
  const bgRgb = parseCssColorToRgb(byName.get("--section-bg")?.value ?? "");
  return {
    id: "palette-vars",
    name: "Palette Vars",
    bg: "var(--section-bg)",
    cardBg: "var(--card-bg)",
    titleColor: "var(--title-color)",
    textColor: "var(--text-color)",
    borderColor: "var(--border-color)",
    accent: "var(--accent)",
    accentHover: "var(--accent-hover)",
    accentSubtle: "var(--accent-subtle)",
    isDark: bgRgb ? getLuminance(bgRgb) < 0.45 : false,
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
    const dist = colorDistance(targetRgb, c.rgb);
    if (dist < bestDist) {
      bestDist = dist;
      best = `var(${c.name})`;
    }
  }

  return best;
}

const RAW_COLOR_REGEX =
  /#(?:[0-9a-fA-F]{3,8})\b|rgba?\([^)]+\)|hsla?\([^)]+\)/g;

/**
 * Replaces raw color literals outside `var(...)` with matching `var(--...)` tokens,
 * and aligns `font-family` declarations with active canvas font tokens.
 */
function rewriteStyleWithCanvasTokens(
  style: string,
  colorCandidates: Array<{
    name: string;
    rawLower: string;
    rgb: ParsedRgb | null;
  }>,
  tokens: CanvasTokens,
): string {
  if (!style) return style;
  let next = style;

  if (colorCandidates.length > 0) {
    // Protect existing var(...) blocks so fallback values inside var(--x, #fff) aren't rewritten
    const varBlocks: string[] = [];
    next = next.replace(/var\([^)]*\)/g, (m) => {
      const idx = varBlocks.length;
      varBlocks.push(m);
      return `__VAR_BLOCK_${idx}__`;
    });

    next = next.replace(RAW_COLOR_REGEX, (match) => {
      return findClosestColorVar(match, colorCandidates) ?? match;
    });

    next = next.replace(/__VAR_BLOCK_(\d+)__/g, (_, i) => varBlocks[Number(i)]);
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

const DEFAULT_TAG_TYPOGRAPHY: Record<string, { size: number; weight: number }> = {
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
  const bgMatch = style.match(
    /(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/i,
  );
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
    next = next.replace(
      /(?:^|;)\s*color\s*:[^;]*(?=;|$)/gi,
      "",
    );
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
): HtmlNode[] {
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
        ? rewriteStyleWithCanvasTokens(node.style, colorCandidates, tokens)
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
        ? textClasses.find((t) => t.className === existingTextClassName) ?? null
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
