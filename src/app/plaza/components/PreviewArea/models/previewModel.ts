import type { HtmlNode } from "@/types/HtmlNode";
import { treeToHtml } from "@/store/htmlTree";
import { prepareScriptsForExecution } from "@/lib/jsCompiler";
import { getFontsSettings, saveFontsSettings } from "@/store/htmlStorage";
import { getColorVariables } from "@/store/figmaColorStorage";
import { extractFontFamiliesFromCss } from "./fontFaceUtils";
import { THEME_MAPPING_STYLE_ID } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import {
  buildUlonMotionScript,
  ULON_MOTION_COMPONENT_NAME,
} from "@/actions/ai/motionPresets";

/* ==========================================================================
   1. СХЕМЫ ДАННЫХ
   ========================================================================== */

export interface PreviewSettings {
  fonts: string[];
  defaultFont: string;
  scriptsJs: Record<string, string>;
  colorVariables: string[];
}

export interface BuildDocumentParams {
  bodyHtml: string;
  fontEntries?: string[];
  defaultFont?: string;
  globalCss?: string;
  globalJs?: string;
  classesCss?: Record<string, string>;
  scriptsJs?: Record<string, string>;
  colorVariables?: string[];
  themeMappingCss?: string;
}

export interface FontMutationResult {
  fonts: string[];
  defaultFont: string;
}

export interface DocumentHeadDependencies {
  usesTailwind: boolean;
  usesSwiper: boolean;
  usesPlyr: boolean;
}

/* ==========================================================================
   2. КОНСТАНТЫ
   ========================================================================== */

export const DB_KEY = "plaza_tree";

const COMPONENT_ALIAS_VAR_RE =
  /^--(?:menu|modal|form|input|textarea|check|btn|banner|field|slider|select|contact|range|gallery)-/i;

const TAILWIND_STANDALONE_TOKENS = new Set([
  "flex",
  "inline-flex",
  "grid",
  "inline-grid",
  "block",
  "inline-block",
  "hidden",
  "relative",
  "absolute",
  "fixed",
  "sticky",
  "truncate",
  "rounded",
  "shadow",
  "border",
  "mx-auto",
  "my-auto",
  "grow",
  "shrink",
  "sr-only",
]);

const TAILWIND_PREFIX_RE =
  /^(?:sm:|md:|lg:|xl:|2xl:|hover:|focus:|active:|group-hover:)*(?:flex-|grid-|items-|justify-|content-|self-|place-|gap-|space-|w-|h-|min-w-|max-w-|min-h-|max-h-|size-|p-|px-|py-|pt-|pr-|pb-|pl-|m-|mx-|my-|mt-|mr-|mb-|ml-|text-|leading-|tracking-|bg-|from-|via-|to-|border-|divide-|rounded-|shadow-|opacity-|overflow-|z-|cursor-|transition|duration-|ease-|animate-|scale-|rotate-|translate-|col-|row-|inset-|top-|right-|bottom-|left-|fill-|stroke-|ring|outline|backdrop-|blur-)/;

/* ==========================================================================
   3. ПАРСИНГ И ТРАНСФОРМАЦИЯ
   ========================================================================== */

export function renderTree(nodes: HtmlNode[]): string {
  return nodes.map((n) => treeToHtml(n, 0)).join("\n");
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function extractFontFamilies(
  entries: string[],
  cssText: string = "",
): string[] {
  const families: Set<string> = new Set();
  const regex = /family=([^&:'"\s\)]+)/g;

  for (const entry of entries) {
    let match: RegExpExecArray | null;

    while ((match = regex.exec(entry)) !== null) {
      if (match[1]) {
        const rawName = match[1].split(":")[0];
        const cleanName = decodeURIComponent(
          rawName.replace(/\+/g, " ").trim(),
        );

        if (cleanName) {
          families.add(cleanName);
        }
      }
    }
  }

  for (const cssFamily of extractFontFamiliesFromCss(cssText)) {
    families.add(cssFamily);
  }

  return Array.from(families);
}

function collectUsedFontFamilies(
  detectedFamilies: string[],
  params: {
    defaultFont: string;
    themeMappingCss: string;
    compiledClassesStyles: string;
    bodyHtml: string;
  },
): string[] {
  if (detectedFamilies.length === 0) return [];

  const { defaultFont, themeMappingCss, compiledClassesStyles, bodyHtml } =
    params;
  const cssAndTheme = `${themeMappingCss}\n${compiledClassesStyles}`;
  const classAttrs = Array.from(bodyHtml.matchAll(/\bclass=(["'])([^"']*)\1/gi))
    .map((m) => m[2])
    .join(" ");

  return detectedFamilies.filter((name) => {
    if (defaultFont && defaultFont.toLowerCase() === name.toLowerCase()) {
      return true;
    }

    const slug = name.toLowerCase().replace(/\s+/g, "-");
    const escapedName = escapeRegExp(name);
    const escapedSlug = escapeRegExp(slug);

    const cssMatchRe = new RegExp(
      `['"]${escapedName}['"]|--font-${escapedSlug}(?![a-z0-9-])|font-family\\s*:[^;]*\\b${escapedName}\\b`,
      "i",
    );
    if (cssMatchRe.test(cssAndTheme)) {
      return true;
    }

    const htmlClassRe = new RegExp(
      `(?:^|\\s)(?:font-)?${escapedSlug}(?:\\s|$)`,
      "i",
    );
    if (htmlClassRe.test(classAttrs)) {
      return true;
    }

    const htmlInlineStyleRe = new RegExp(
      `font-family\\s*:[^;"']*\\b${escapedName}\\b`,
      "i",
    );
    return htmlInlineStyleRe.test(bodyHtml);
  });
}

function hasTailwindUtilityClasses(bodyHtml: string): boolean {
  if (!bodyHtml) return false;
  const classMatches = bodyHtml.matchAll(/\bclass=(["'])([^"']*)\1/gi);

  for (const m of classMatches) {
    const tokens = m[2].split(/\s+/).filter(Boolean);
    for (const token of tokens) {
      if (token.includes("__") || token.includes("--")) continue;
      if (TAILWIND_STANDALONE_TOKENS.has(token)) return true;
      if (TAILWIND_PREFIX_RE.test(token)) return true;
    }
  }

  return false;
}

export function detectDocumentHeadDependencies(
  bodyHtml: string,
  compiledClassesStyles: string = "",
  rawJs: string = "",
): DocumentHeadDependencies {
  const combinedSource = `${bodyHtml}\n${compiledClassesStyles}\n${rawJs}`;
  const usesSwiper =
    /\/vendor\/swiper\//i.test(combinedSource) || /\bswiper\b/i.test(bodyHtml);
  const usesPlyr =
    /\/vendor\/plyr\//i.test(combinedSource) || /\bplyr\b/i.test(bodyHtml);
  const usesTailwind = hasTailwindUtilityClasses(bodyHtml);

  return { usesTailwind, usesSwiper, usesPlyr };
}

export function parseFontHeaderTag(entry: string): string {
  const trimmed = entry.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("<link")) {
    return trimmed;
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return `<link rel="stylesheet" href="${trimmed}">`;
  }

  if (trimmed.includes("@import")) {
    const urlMatch = /url\(['"]?([^'"\)]+)['"]?\)/.exec(trimmed);

    if (urlMatch && urlMatch[1]) {
      return `<link rel="stylesheet" href="${urlMatch[1]}">`;
    }

    return trimmed.startsWith("<style")
      ? trimmed
      : `<style>\n  ${trimmed}\n</style>`;
  }

  if (trimmed.startsWith("<style")) {
    return trimmed;
  }

  return `<link rel="stylesheet" href="${trimmed}">`;
}

function deduplicateFontHeaderTags(
  entries: string[],
  allowedFamilies?: Set<string>,
): string[] {
  if (!entries.length) return [];

  const googleFamilySpecs = new Map<string, string>();
  const otherTags: string[] = [];
  const seenOther = new Set<string>();

  for (const rawEntry of entries) {
    const parsed = parseFontHeaderTag(rawEntry);
    if (!parsed) continue;

    const chunks = parsed.match(
      /<(?:link|style)\b[\s\S]*?(?:<\/style>|\/?>)/gi,
    ) || [parsed];

    for (const chunk of chunks) {
      const trimmed = chunk.trim();
      if (!trimmed) continue;

      if (
        /<link\b/i.test(trimmed) &&
        /\brel=(["'])preconnect\1/i.test(trimmed) &&
        /fonts\.g(?:oogleapis|static)\.com/i.test(trimmed)
      ) {
        continue;
      }

      if (/fonts\.googleapis\.com\/css/i.test(trimmed)) {
        const hrefMatch = trimmed.match(/\bhref=(["'])([^"']+)\1/i);
        const url = (hrefMatch ? hrefMatch[2] : trimmed)
          .replace(/&amp;/g, "&")
          .trim();

        const familyRe = /[?&]family=([^&#]+)/g;
        let fm: RegExpExecArray | null;
        while ((fm = familyRe.exec(url)) !== null) {
          const spec = fm[1].trim();
          if (!spec) continue;
          const familyName = decodeURIComponent(
            spec.split(":")[0].replace(/\+/g, " "),
          )
            .trim()
            .toLowerCase();

          if (allowedFamilies && !allowedFamilies.has(familyName)) {
            continue;
          }

          const existing = googleFamilySpecs.get(familyName);
          if (!existing || spec.length > existing.length) {
            googleFamilySpecs.set(familyName, spec);
          }
        }
        continue;
      }

      const norm = trimmed.replace(/\s+/g, " ");
      if (!seenOther.has(norm)) {
        seenOther.add(norm);
        otherTags.push(trimmed);
      }
    }
  }

  const result: string[] = [];
  if (googleFamilySpecs.size > 0) {
    const familiesQuery = Array.from(googleFamilySpecs.values())
      .map((spec) => `family=${spec}`)
      .join("&");
    result.push(
      `<link rel="preconnect" href="https://fonts.googleapis.com" />`,
      `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />`,
      `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${familiesQuery}&display=swap" />`,
    );
  }
  result.push(...otherTags);
  return result;
}

/**
 * 🔹 Преобразует массив строк [$color-1: #162D5F;] в валидный блок :root { --color-1: #162D5F; }
 * Отфильтровывает компонентные алиасы (вроде --menu-*, --modal-*, --btn-* -> var(--site-*)) и дубли.
 */
export function formatColorVariablesToCss(variables: any = []): string {
  const targetArray: string[] = Array.isArray(variables)
    ? variables
    : Array.isArray(variables?.variables)
      ? variables.variables
      : [];

  if (targetArray.length === 0) return "";

  const dedupedVars = new Map<string, string>();
  const rawExtras: string[] = [];

  for (const item of targetArray) {
    if (!item || typeof item !== "string") continue;
    const trimmed = item.trim().replace(/;$/, "");
    if (!trimmed) continue;

    const match = trimmed.match(/^(\$[\w-]+|--[\w-]+)\s*:\s*([^;/]+)/);
    if (match) {
      const varName = match[1].replace(/^\$/, "--");
      const val = match[2].trim();

      const isComponentAlias =
        COMPONENT_ALIAS_VAR_RE.test(varName) && /\bvar\(\s*--/i.test(val);
      const isDirectSiteWrapper = /^var\(\s*--site-/i.test(val);

      if (isComponentAlias || isDirectSiteWrapper) {
        continue;
      }

      dedupedVars.set(varName, val);
    } else {
      rawExtras.push(`     ${trimmed};`);
    }
  }

  const lines = [
    ...Array.from(dedupedVars.entries()).map(
      ([varName, val]) => `     ${varName}: ${val};`,
    ),
    ...rawExtras,
  ];

  if (lines.length === 0) return "";

  return `<!-- Переменные цветов из базы (Figma) -->
   <style id="figma-color-tokens">
     :root {
${lines.join("\n")}
     }
   </style>`;
}

export function compileScriptsBundle(
  scriptsJs: Record<string, string> = {},
): string {
  const keys = Object.keys(scriptsJs);
  if (keys.length === 0) return "";

  if (scriptsJs.__bundle__) {
    return scriptsJs.__bundle__;
  }

  const chunks: string[] = [];

  for (const key of keys) {
    const code = (scriptsJs[key] || "").trim();
    if (!code) continue;

    chunks.push(`
  /* --- Скрипт: ${key} --- */
  try {
    (function() {
      ${code}
    })();
  } catch (err) {
    console.error("[Plaza Script Error in ${key}]:", err);
  }`);
  }

  return chunks.join("\n\n");
}

function deduplicateJsComponentBlocks(rawJs: string): string {
  if (!rawJs || !rawJs.trim()) return "";

  const blockRegex =
    /\/\*\s*@component:\s*([^\s*]+)\s*\*\/([\s\S]*?)\/\*\s*@end:\s*\1\s*\*\//g;
  const seenNames = new Set<string>();
  const seenBodies = new Set<string>();

  let hasComponentBlocks = false;
  const cleaned = rawJs.replace(
    blockRegex,
    (full, name: string, body: string) => {
      hasComponentBlocks = true;
      const normName = name.trim();
      const normBody = body.replace(/\s+/g, " ").trim();
      if (seenNames.has(normName) || (normBody && seenBodies.has(normBody))) {
        return "";
      }
      seenNames.add(normName);
      if (normBody) seenBodies.add(normBody);
      return full;
    },
  );

  return hasComponentBlocks ? cleaned.replace(/\n{3,}/g, "\n\n").trim() : rawJs;
}

export function buildDocument({
  bodyHtml,
  fontEntries = [],
  defaultFont = "",
  globalCss = "",
  globalJs = "",
  scriptsJs = {},
  colorVariables = [],
  themeMappingCss = "",
}: BuildDocumentParams): string {
  const compiledClassesStyles = globalCss || "";
  const detectedFamilies = extractFontFamilies(
    fontEntries,
    compiledClassesStyles,
  );
  const usedFamilies = collectUsedFontFamilies(detectedFamilies, {
    defaultFont,
    themeMappingCss,
    compiledClassesStyles,
    bodyHtml,
  });
  const allowedFontSet = new Set(usedFamilies.map((f) => f.toLowerCase()));
  const fontsHtml = deduplicateFontHeaderTags(fontEntries, allowedFontSet).join(
    "\n  ",
  );

  let rawJs =
    globalJs || scriptsJs.__bundle__ || Object.values(scriptsJs).join("\n\n");

  const needsAutoMotion =
    /\bdata-(?:anim|anim-stagger|parallax|countup|scroll-progress)\b/i.test(
      bodyHtml,
    );

  if (
    needsAutoMotion &&
    !rawJs.includes(ULON_MOTION_COMPONENT_NAME) &&
    !rawJs.includes("__ulonMotionReinit")
  ) {
    rawJs = rawJs
      ? `${rawJs}\n\n${buildUlonMotionScript()}`
      : buildUlonMotionScript();
  }

  rawJs = deduplicateJsComponentBlocks(rawJs);
  const compiledBundleScripts = prepareScriptsForExecution(rawJs);

  const { usesTailwind, usesSwiper, usesPlyr } = detectDocumentHeadDependencies(
    bodyHtml,
    compiledClassesStyles,
    rawJs,
  );

  const vendorStylesHtml = [
    usesSwiper && !/id=["']swiper-css["']/i.test(bodyHtml)
      ? `<link id="swiper-css" rel="stylesheet" href="/vendor/swiper/swiper-bundle.min.css" />`
      : "",
    usesPlyr && !/id=["']plyr-css["']/i.test(bodyHtml)
      ? `<link id="plyr-css" rel="stylesheet" href="/vendor/plyr/plyr.css" />`
      : "",
  ]
    .filter(Boolean)
    .join("\n   ");

  const helperClasses = usedFamilies
    .map((name) => {
      const slug = name.toLowerCase().replace(/\s+/g, "-");
      return `
     .${slug}, .font-${slug} {
       font-family: '${name}', sans-serif !important;
     }`;
    })
    .join("\n");

  const tailwindFamiliesObj = usedFamilies
    .map((name) => {
      const slug = name.toLowerCase().replace(/\s+/g, "-");
      return `'${slug}': ["'${name}'", 'sans-serif']`;
    })
    .join(",\n          ");

  const tailwindScriptHtml = usesTailwind
    ? `<script id="plaza-tailwind-cdn" src="/vendor/tailwindcss.js"></script>`
    : "";

  const tailwindConfigHtml =
    usesTailwind && tailwindFamiliesObj
      ? `<script id="plaza-tailwind-config">
     tailwind.config = {
       theme: {
         extend: {
           fontFamily: {
             ${tailwindFamiliesObj}
           }
         }
       }
     }
   </script>`
      : "";

  const hasThemeBodyFont = /--site-font-body\s*:/i.test(themeMappingCss);
  const bodyFontLine = hasThemeBodyFont
    ? `font-family: var(--site-font-body, ${defaultFont ? `'${defaultFont}', ` : ""}sans-serif);`
    : defaultFont
      ? `font-family: '${defaultFont}', sans-serif;`
      : "";

  const figmaColorsStyle = formatColorVariablesToCss(colorVariables);

  return `<!DOCTYPE html>
 <html lang="ru">
 <head>
   <meta charset="UTF-8" />
   <meta name="viewport" content="width=device-width, initial-scale=1.0" />
   ${tailwindScriptHtml}
   <link rel="stylesheet" href="/api/tokens/colors.css" />
   <link rel="stylesheet" href="/api/tokens/typography.css" />
   <link rel="stylesheet" href="/api/tokens/null.css" />

   ${figmaColorsStyle}

   ${
     themeMappingCss
       ? `<!-- Токены активной дизайн-системы (ThemeMapping --site-*) -->
   <style id="${THEME_MAPPING_STYLE_ID}">
${themeMappingCss}
   </style>`
       : ""
   }

   ${fontsHtml}

   ${vendorStylesHtml}

   ${tailwindConfigHtml}

   <style>
     *, *::before, *::after { box-sizing: border-box; }

     html, body {
       margin: 0;
       padding: 0;
       background: var(--site-bg, #ffffff);
       color: var(--site-text, #171717);
       min-height: 100%;
       ${bodyFontLine}
     }
     ${helperClasses}

   </style>

   ${
     compiledClassesStyles
       ? `<!-- Скомпилированный SCSS в чистый CSS -->
   <style id="compiled-classes-styles">
 ${compiledClassesStyles}

   </style>`
       : ""
   }

 </head>

 <body>
 ${bodyHtml}

 ${
   compiledBundleScripts
     ? `<!-- Итоговый бандл скриптов (JS) -->
 <script id="compiled-bundle-scripts">
 ${compiledBundleScripts}
 </script>`
     : ""
 }
 </body>
 </html>`;
}

/* ==========================================================================
   4. РАБОТА С INDEXEDDB
   ========================================================================== */

/**
 * 🔹 Загрузка всех настроек для превью: шрифты + цвета из базы
 */
export async function loadPreviewSettings(): Promise<PreviewSettings> {
  const result: PreviewSettings = {
    fonts: [],
    defaultFont: "",
    scriptsJs: {},
    colorVariables: [],
  };

  try {
    const fontsSettings = await getFontsSettings();
    result.fonts = fontsSettings.fonts || [];
    result.defaultFont = fontsSettings.defaultFont || "";
  } catch (error) {
    console.error("[previewModel] Failed to load fonts settings:", error);
  }

  // 🔹 Достаем массив variables из базы
  try {
    const rawData = await getColorVariables();
    result.colorVariables = Array.isArray(rawData)
      ? rawData
      : rawData &&
          typeof rawData === "object" &&
          Array.isArray((rawData as any).variables)
        ? (rawData as any).variables
        : [];
  } catch (error) {
    console.error(
      "[previewModel] Failed to load figma color variables:",
      error,
    );
  }

  return result;
}

/* ==========================================================================
   5. БИЗНЕС-ПРАВИЛА И МУТАЦИИ
   ========================================================================== */

export async function addFont(
  fonts: string[],
  newFontInput: string,
  currentDefaultFont: string,
): Promise<FontMutationResult> {
  const trimmed = newFontInput.trim();

  if (!trimmed || fonts.includes(trimmed)) {
    return { fonts, defaultFont: currentDefaultFont };
  }

  const nextFonts = [...fonts, trimmed];

  await saveFontsSettings({
    fonts: nextFonts,
    defaultFont: currentDefaultFont,
  });

  return {
    fonts: nextFonts,
    defaultFont: currentDefaultFont,
  };
}

export async function removeFont(
  fonts: string[],
  fontToRemove: string,
  currentDefaultFont: string,
): Promise<FontMutationResult> {
  const nextFonts = fonts.filter((font) => font !== fontToRemove);
  const detected = extractFontFamilies(nextFonts);

  const nextDefault =
    currentDefaultFont && !detected.includes(currentDefaultFont)
      ? ""
      : currentDefaultFont;

  await saveFontsSettings({
    fonts: nextFonts,
    defaultFont: nextDefault,
  });

  return {
    fonts: nextFonts,
    defaultFont: nextDefault,
  };
}

export async function toggleDefaultFont(
  fonts: string[],
  currentDefaultFont: string,
  targetFont: string,
): Promise<string> {
  const nextDefault = currentDefaultFont === targetFont ? "" : targetFont;

  await saveFontsSettings({
    fonts,
    defaultFont: nextDefault,
  });

  return nextDefault;
}