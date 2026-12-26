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
  type GlobalSiteBackgroundConfig,
} from "@/actions/ai/motionPresets";
import { buildGlobalSiteFxRenderArtifacts } from "@/store/siteFxStorage";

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
  siteFx?: GlobalSiteBackgroundConfig | null;
}

export interface FontMutationResult {
  fonts: string[];
  defaultFont: string;
}

/* ==========================================================================
   2. КОНСТАНТЫ
   ========================================================================== */

export const DB_KEY = "plaza_tree";
export const SITE_FX_STYLE_ID = "ulon-site-fx-styles";

/* ==========================================================================
   3. ПАРСИНГ И ТРАНСФОРМАЦИЯ
   ========================================================================== */

export function renderTree(nodes: HtmlNode[]): string {
  return nodes.map((n) => treeToHtml(n, 0)).join("\n");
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

/**
 * 🔹 Преобразует массив строк [$color-1: #162D5F;] в валидный блок :root { --color-1: #162D5F; }
 */
export function formatColorVariablesToCss(variables: any = []): string {
  const targetArray: string[] = Array.isArray(variables)
    ? variables
    : Array.isArray(variables?.variables)
      ? variables.variables
      : [];

  if (targetArray.length === 0) return "";

  const lines = targetArray
    .map((item) => {
      if (!item || typeof item !== "string") return null;
      const trimmed = item.trim().replace(/;$/, "");
      if (!trimmed) return null;

      // $color-1: #162D5F -> --color-1: #162D5F;
      const match = trimmed.match(/^(\$[\w-]+|--[\w-]+)\s*:\s*([^;/]+)/);
      if (match) {
        const varName = match[1].replace(/^\$/, "--");
        const val = match[2].trim();
        return `     ${varName}: ${val};`;
      }
      return `     ${trimmed};`;
    })
    .filter(Boolean);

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

export function buildDocument({
  bodyHtml,
  fontEntries = [],
  defaultFont = "",
  globalCss = "",
  globalJs = "",
  scriptsJs = {},
  colorVariables = [],
  themeMappingCss = "",
  siteFx = null,
}: BuildDocumentParams): string {
  const fontsHtml = fontEntries
    .map(parseFontHeaderTag)
    .filter(Boolean)
    .join("\n  ");

  const compiledClassesStyles = globalCss || "";
  const detectedFamilies = extractFontFamilies(
    fontEntries,
    compiledClassesStyles,
  );

  const siteFxArtifacts = siteFx
    ? buildGlobalSiteFxRenderArtifacts(siteFx)
    : { htmlPrefix: "", cssText: "", needsMotionScript: false };

  let rawJs =
    globalJs || scriptsJs.__bundle__ || Object.values(scriptsJs).join("\n\n");

  const needsAutoMotion =
    siteFxArtifacts.needsMotionScript ||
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

  const compiledBundleScripts = prepareScriptsForExecution(rawJs);

  const combinedSource = `${bodyHtml}\n${compiledClassesStyles}\n${rawJs}`;
  const usesSwiper =
    /\/vendor\/swiper\//i.test(combinedSource) || /\bswiper\b/i.test(bodyHtml);
  const usesPlyr =
    /\/vendor\/plyr\//i.test(combinedSource) || /\bplyr\b/i.test(bodyHtml);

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

  const helperClasses = detectedFamilies
    .map((name) => {
      const slug = name.toLowerCase().replace(/\s+/g, "-");
      return `
     .${slug}, .font-${slug} {
       font-family: '${name}', sans-serif !important;
     }`;
    })
    .join("\n");

  const tailwindFamiliesObj = detectedFamilies
    .map((name) => {
      const slug = name.toLowerCase().replace(/\s+/g, "-");
      return `'${slug}': ["'${name}'", 'sans-serif']`;
    })
    .join(",\n          ");

  // Сливаем все переменные цветов в один тег <style>
  const figmaColorsStyle = formatColorVariablesToCss(colorVariables);

  return `<!DOCTYPE html>
 <html lang="ru">
 <head>
   <meta charset="UTF-8" />
   <meta name="viewport" content="width=device-width, initial-scale=1.0" />
   <script src="/vendor/tailwindcss.js"></script>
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

   <script>
     tailwind.config = {
       theme: {
         extend: {
           fontFamily: {
             ${tailwindFamiliesObj}
           }
         }
       }
     }
   </script>

   <style>
     *, *::before, *::after { box-sizing: border-box; }

     html, body {
       margin: 0;
       padding: 0;
       background: #ffffff;
       color: #171717;
       min-height: 100%;
       ${defaultFont ? `font-family: '${defaultFont}', sans-serif;` : ""}
     }
     body > header,
     body > .site-header,
     body > *:has(> header),
     body > *:has(> .site-header) {
       z-index: 100!important;
     }
     ${helperClasses}

   </style>

   ${
     siteFxArtifacts.cssText
       ? `<!-- Глобальный фон и Site FX -->
   <style id="${SITE_FX_STYLE_ID}">
${siteFxArtifacts.cssText}
   </style>`
       : ""
   }

   ${
     compiledClassesStyles
       ? `<!-- Скомпилированный SCSS в чистый CSS -->
   <style id="compiled-classes-styles">
 ${compiledClassesStyles}

   </style>`
       : ""
   }

 </head>

 <body class="bg-white text-zinc-900">
 ${siteFxArtifacts.htmlPrefix ? `${siteFxArtifacts.htmlPrefix}\n ` : ""}${bodyHtml}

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
  const detected = extractFontFamilies(nextFonts);

  let nextDefault = currentDefaultFont;

  if (!nextDefault && detected.length > 0) {
    nextDefault = detected[0];
  }

  await saveFontsSettings({
    fonts: nextFonts,
    defaultFont: nextDefault,
  });

  return {
    fonts: nextFonts,
    defaultFont: nextDefault,
  };
}

export async function removeFont(
  fonts: string[],
  fontToRemove: string,
  currentDefaultFont: string,
): Promise<FontMutationResult> {
  const nextFonts = fonts.filter((font) => font !== fontToRemove);
  const detected = extractFontFamilies(nextFonts);

  let nextDefault = currentDefaultFont;

  if (!detected.includes(currentDefaultFont)) {
    nextDefault = detected.length > 0 ? detected[0] : "";
  }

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
