/**
 * @file productionBuilder.ts
 * @description Собирает production-бандл: index.html + styles.css + scripts.js.
 * Всё происходит в браузере (IndexedDB → чистые файлы).
 */

import {
  getHtmlJson,
  getGlobalScss,
  getGlobalJs,
  getFontsSettings,
} from "@/store/htmlStorage";
import { getColorVariables } from "@/store/figmaColorStorage";
import { getActiveThemeMapping } from "@/store/themeMappingStorage";
import { themeMappingToCss } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import { compileScssToCss } from "@/lib/scssCompiler";
import { purgeUnusedCss, type PurgeResult } from "@/lib/cssPurger";
import { deduplicateCss } from "@/lib/cssDeduper";
import {
  renderTree,
  extractFontFamilies,
  parseFontHeaderTag,
} from "@/app/plaza/components/PreviewArea/models/previewModel";
import type { HtmlNode } from "@/types/HtmlNode";

const DB_KEY = "plaza_tree";

/* ============================================================================
   ТИПЫ
   ============================================================================ */

export interface BuildOptions {
  purge: boolean; // удалять неиспользуемые CSS-правила
  dedup: boolean; // дедуплицировать CSS-декларации
}

export interface BundleAsset {
  name: string;
  path: string;
  blob: Blob;
  size: number;
  mimeType: string;
}

export interface ProductionBundle {
  html: string;
  css: string;
  js: string;
  /** Полный HTML для iframe-превью (css + js инлайн) */
  previewDoc: string;
  /** Контейнер SVG-спрайта для встраивания в HTML */
  spriteContainer: string;
  assets: BundleAsset[];
  stats: {
    htmlBytes: number;
    cssBytes: number;
    jsBytes: number;
    assetsBytes: number;
    assetsCount: number;
    htmlLines: number;
    cssLines: number;
    jsLines: number;
    cssRulesKept: number;
    cssRulesRemoved: number;
  };
}

/* ============================================================================
   HTML-ГЕНЕРАТОР
   ============================================================================ */

/**
 * Удаляет служебные атрибуты редактора (data-node-key) из HTML-разметки
 */
export function stripEditorAttributes(html: string): string {
  if (!html) return "";
  return html.replace(/\s+data-node-key=(?:"[^"]*"|'[^']*'|[^\s>]+)/g, "");
}

function getExtensionFromMime(mimeType: string): string {
  const mime = mimeType.toLowerCase();
  if (mime.includes("jpeg") || mime.includes("jpg")) return "jpg";
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("svg")) return "svg";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("avif")) return "avif";
  if (mime.includes("icon") || mime.includes("ico")) return "ico";
  return "png";
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const commaIndex = dataUrl.indexOf(",");
    if (commaIndex === -1) return null;
    const header = dataUrl.slice(0, commaIndex);
    const payload = dataUrl.slice(commaIndex + 1);
    const mimeMatch = header.match(/^data:([^;]+)/);
    const mimeType = mimeMatch ? mimeMatch[1] : "image/png";

    if (!/;base64$/i.test(header)) {
      const decoded = decodeURIComponent(payload);
      return new Blob([decoded], { type: mimeType });
    }

    const binary = atob(payload);
    const len = binary.length;
    const u8 = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      u8[i] = binary.charCodeAt(i);
    }
    return new Blob([u8], { type: mimeType });
  } catch {
    return null;
  }
}

/**
 * Находит все изображения в html (в виде blob: или data:image/),
 * конвертирует их в файлы папки assets/ и заменяет в разметке на относительные ссылки.
 */
export async function extractAndProcessAssets(
  html: string,
): Promise<{ productionHtml: string; assets: BundleAsset[] }> {
  if (!html) return { productionHtml: "", assets: [] };

  // Соответствие src -> alt
  const imageSources = new Map<string, string>();

  // 1. Поиск <img ...>
  const imgTagRegex = /<img\b([^>]*?)>/gi;
  let match: RegExpExecArray | null;
  while ((match = imgTagRegex.exec(html)) !== null) {
    const tagAttrs = match[1];
    const srcMatch = tagAttrs.match(
      /\bsrc=(["'])(blob:[^"']+|data:image\/[^"']+)\1/i,
    );
    if (srcMatch) {
      const src = srcMatch[2];
      const altMatch = tagAttrs.match(/\balt=(["'])(.*?)\1/i);
      const alt = altMatch ? altMatch[2].trim() : "";
      if (!imageSources.has(src)) {
        imageSources.set(src, alt);
      }
    }
  }

  // 2. Поиск inline url('blob:...') или url('data:image/...')
  const cssUrlRegex = /url\((["']?)(blob:[^"')]+|data:image\/[^"')]+)\1\)/gi;
  while ((match = cssUrlRegex.exec(html)) !== null) {
    const src = match[2];
    if (!imageSources.has(src)) {
      imageSources.set(src, "");
    }
  }

  if (imageSources.size === 0) {
    return { productionHtml: html, assets: [] };
  }

  const assets: BundleAsset[] = [];
  const replacements = new Map<string, string>();
  const usedFilenames = new Set<string>();
  let imageCounter = 1;

  for (const [src, alt] of imageSources.entries()) {
    let blob: Blob | null = null;
    let mimeType = "image/png";

    if (src.startsWith("data:")) {
      blob = dataUrlToBlob(src);
      if (blob?.type) mimeType = blob.type;
    }

    if (!blob && (src.startsWith("blob:") || src.startsWith("data:"))) {
      try {
        const response = await fetch(src);
        if (response.ok) {
          blob = await response.blob();
          if (blob.type) mimeType = blob.type;
        }
      } catch (e) {
        console.warn(
          "[productionBuilder] Не удалось получить blob изображения:",
          src,
          e,
        );
      }
    }

    if (!blob) {
      continue;
    }

    const ext = getExtensionFromMime(mimeType);
    let baseName = "";
    if (alt) {
      baseName = alt
        .toLowerCase()
        .replace(/[^a-z0-9а-яё_-]+/gi, "-")
        .replace(/^-+|-+$/g, "");
    }
    if (!baseName) {
      baseName = `image-${imageCounter++}`;
    }

    let filename = `${baseName}.${ext}`;
    let counter = 1;
    while (usedFilenames.has(filename)) {
      filename = `${baseName}-${counter++}.${ext}`;
    }
    usedFilenames.add(filename);

    const assetPath = `assets/${filename}`;
    assets.push({
      name: filename,
      path: assetPath,
      blob,
      size: blob.size,
      mimeType,
    });

    replacements.set(src, assetPath);
  }

  let productionHtml = html;
  for (const [origSrc, newPath] of replacements.entries()) {
    productionHtml = productionHtml.replaceAll(origSrc, newPath);
  }

  return { productionHtml, assets };
}

export interface SvgSpriteResult {
  bodyHtml: string;
  spriteContainer: string;
  standaloneSpriteSvg: string;
  symbolCount: number;
}

/**
 * Находит следующий верхнеуровневый <svg ...>...</svg> с учётом вложенных <svg>.
 */
function findNextTopLevelSvg(
  html: string,
  fromIndex: number,
): {
  index: number;
  endIndex: number;
  fullMatch: string;
  tagAttrs: string;
  innerContent: string;
} | null {
  const openRe = /<svg\b([^>]*)>/gi;
  openRe.lastIndex = fromIndex;
  const openMatch = openRe.exec(html);
  if (!openMatch) return null;

  const startIndex = openMatch.index;
  const tagAttrs = openMatch[1];
  const contentStart = openRe.lastIndex;

  // Самозакрывающийся <svg ... />
  if (/\/\s*$/.test(tagAttrs)) {
    return {
      index: startIndex,
      endIndex: contentStart,
      fullMatch: openMatch[0],
      tagAttrs: tagAttrs.replace(/\/\s*$/, ""),
      innerContent: "",
    };
  }

  const tokenRe = /<svg\b[^>]*>|<\/svg>/gi;
  tokenRe.lastIndex = contentStart;
  let depth = 1;
  let token: RegExpExecArray | null;

  while ((token = tokenRe.exec(html)) !== null) {
    if (token[0].toLowerCase().startsWith("</svg")) {
      depth--;
      if (depth === 0) {
        const endIndex = tokenRe.lastIndex;
        return {
          index: startIndex,
          endIndex,
          fullMatch: html.slice(startIndex, endIndex),
          tagAttrs,
          innerContent: html.slice(contentStart, token.index),
        };
      }
    } else if (!/\/\s*>$/.test(token[0])) {
      depth++;
    }
  }

  return null;
}

export function extractAndProcessSvgSprite(html: string): SvgSpriteResult {
  if (!html) {
    return {
      bodyHtml: "",
      spriteContainer: "",
      standaloneSpriteSvg: "",
      symbolCount: 0,
    };
  }

  const symbols: string[] = [];
  const contentToSymbolId = new Map<string, string>();
  const usedIds = new Set<string>();

  let lastIndex = 0;
  let bodyHtml = "";
  let match: ReturnType<typeof findNextTopLevelSvg>;
  let iconCounter = 1;

  while ((match = findNextTopLevelSvg(html, lastIndex)) !== null) {
    const fullMatch = match.fullMatch;
    const tagAttrs = match.tagAttrs;
    const innerContent = match.innerContent;

    // Добавляем HTML до текущего совпадения
    bodyHtml += html.slice(lastIndex, match.index);
    lastIndex = match.endIndex;

    // Если этот svg уже содержит <use>, оставляем как есть
    if (/<use\b/i.test(innerContent)) {
      bodyHtml += fullMatch;
      continue;
    }

    // Извлекаем viewBox или строим его из width/height
    let viewBox = "";
    const viewBoxM = tagAttrs.match(/\bviewBox=(["'])(.*?)\1/i);
    if (viewBoxM) {
      viewBox = viewBoxM[2].trim();
    } else {
      const widthM = tagAttrs.match(/\bwidth=(["'])(.*?)\1/i);
      const heightM = tagAttrs.match(/\bheight=(["'])(.*?)\1/i);
      const w = widthM ? parseFloat(widthM[2]) : 0;
      const h = heightM ? parseFloat(heightM[2]) : 0;
      if (w > 0 && h > 0) {
        viewBox = `0 0 ${w} ${h}`;
      }
    }

    // Извлекаем fill и stroke на уровне <svg>
    const fillM = tagAttrs.match(/\bfill=(["'])(.*?)\1/i);
    const strokeM = tagAttrs.match(/\bstroke=(["'])(.*?)\1/i);
    const symbolFill = fillM ? ` fill="${fillM[2]}"` : "";
    const symbolStroke = strokeM ? ` stroke="${strokeM[2]}"` : "";

    // Очищаем внутренний контент от xmlns и комментариев
    const cleanInner = innerContent
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\s*xmlns(:[a-z]+)?=(["'])[^"']*\2/gi, "")
      .trim();

    // Хэш для дедупликации повторяющихся иконок
    const contentHash = (viewBox || "") + ":::" + cleanInner;

    let symbolId: string;
    if (contentToSymbolId.has(contentHash)) {
      symbolId = contentToSymbolId.get(contentHash)!;
    } else {
      // Подбираем имя для symbol id
      const idM = tagAttrs.match(/\bid=(["'])(.*?)\1/i);
      const dataNameM = tagAttrs.match(/\bdata-name=(["'])(.*?)\1/i);
      let candidate = (idM?.[2] || dataNameM?.[2] || "").trim();

      if (candidate) {
        candidate = candidate
          .toLowerCase()
          .replace(/[^a-z0-9_-]+/g, "-")
          .replace(/^-+|-+$/g, "");
      }
      if (!candidate || candidate === "icon" || candidate === "svg") {
        candidate = `icon-${iconCounter++}`;
      } else if (!candidate.startsWith("icon-")) {
        candidate = `icon-${candidate}`;
      }

      // Обеспечиваем уникальность id
      let uniqueId = candidate;
      let suffix = 2;
      while (usedIds.has(uniqueId)) {
        uniqueId = `${candidate}-${suffix++}`;
      }
      usedIds.add(uniqueId);
      symbolId = uniqueId;
      contentToSymbolId.set(contentHash, symbolId);

      const viewBoxAttr = viewBox ? ` viewBox="${viewBox}"` : "";
      symbols.push(
        `<symbol id="${symbolId}"${viewBoxAttr}${symbolFill}${symbolStroke}>\n      ${cleanInner}\n    </symbol>`,
      );
    }

    // Сохраняем ВСЕ оригинальные атрибуты <svg>, убирая только служебные data-node-key и id
    let cleanAttrs = tagAttrs
      .replace(/\s+data-node-key=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(/\s+id=(["'])?[^"'\s>]+\1?/gi, "")
      .trim();

    // Если viewBox не был указан в атрибутах, но был вычислен — добавляем его
    if (viewBox && !/\bviewBox=/i.test(cleanAttrs)) {
      cleanAttrs = cleanAttrs
        ? `${cleanAttrs} viewBox="${viewBox}"`
        : `viewBox="${viewBox}"`;
    }

    const attrsPrefix = cleanAttrs ? ` ${cleanAttrs}` : "";

    // Формируем вызов иконки через локальный якорь спрайта
    const replacement = `<svg${attrsPrefix}>\n    <use href="#${symbolId}" xlink:href="#${symbolId}"></use>\n  </svg>`;
    bodyHtml += replacement;
  }

  // Добавляем оставшуюся часть HTML
  bodyHtml += html.slice(lastIndex);

  if (symbols.length === 0) {
    return {
      bodyHtml: html,
      spriteContainer: "",
      standaloneSpriteSvg: "",
      symbolCount: 0,
    };
  }

  // Контейнер спрайта для вставки в body документа (невидимый, не ломает верстку)
  const spriteContainer = `<!-- SVG Sprite (Symbol Definitions) -->\n  <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" aria-hidden="true" style="position: absolute; width: 0; height: 0; overflow: hidden;">\n    <defs>\n      ${symbols.join("\n      ")}\n    </defs>\n  </svg>`;

  // Отдельный standalone файл для assets/sprite.svg
  const standaloneSpriteSvg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">\n  <defs>\n    ${symbols.join("\n    ")}\n  </defs>\n</svg>`;

  return {
    bodyHtml,
    spriteContainer,
    standaloneSpriteSvg,
    symbolCount: symbols.length,
  };
}

function buildProductionHtml({
  bodyHtml,
  fontEntries,
  compiledCss,
  spriteContainer = "",
  usesSwiper = false,
  usesPlyr = false,
}: {
  bodyHtml: string;
  fontEntries: string[];
  compiledCss: string;
  spriteContainer?: string;
  usesSwiper?: boolean;
  usesPlyr?: boolean;
}): string {
  const fontsHtml = fontEntries
    .map(parseFontHeaderTag)
    .filter(Boolean)
    .join("\n  ");

  const detectedFamilies = extractFontFamilies(fontEntries, compiledCss);

  const tailwindFamiliesObj = detectedFamilies
    .map((name) => {
      const slug = name.toLowerCase().replace(/\s+/g, "-");
      return `'${slug}': ["'${name}'", 'sans-serif']`;
    })
    .join(",\n          ");

  const vendorCssHtml = [
    usesSwiper && !/id=["']swiper-css["']/i.test(bodyHtml)
      ? `<link id="swiper-css" rel="stylesheet" href="assets/vendor/swiper/swiper-bundle.min.css" />`
      : "",
    usesPlyr && !/id=["']plyr-css["']/i.test(bodyHtml)
      ? `<link id="plyr-css" rel="stylesheet" href="assets/vendor/plyr/plyr.css" />`
      : "",
  ]
    .filter(Boolean)
    .join("\n  ");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="assets/vendor/tailwindcss.js"></script>
  <link rel="stylesheet" href="assets/tokens/colors.css" />
  <link rel="stylesheet" href="assets/tokens/typography.css" />
  <link rel="stylesheet" href="assets/tokens/null.css" />
${fontsHtml ? "\n  " + fontsHtml : ""}${vendorCssHtml ? "\n  " + vendorCssHtml : ""}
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

  <!-- Project styles -->
  <link rel="stylesheet" href="styles.css" />
</head>
<body class="bg-white text-zinc-900">
${spriteContainer ? `  ${spriteContainer}\n` : ""}
${bodyHtml}

  <!-- Project scripts -->
  <script src="scripts.js"></script>
</body>
</html>`;
}

/* ============================================================================
   PREVIEW DOC ГЕНЕРАТОР (CSS + JS инлайн для iframe)
   ============================================================================ */

function buildPreviewDoc({
  bodyHtml,
  fontEntries,
  css,
  js,
  spriteContainer = "",
  usesSwiper = false,
  usesPlyr = false,
}: {
  bodyHtml: string;
  fontEntries: string[];
  css: string;
  js: string;
  spriteContainer?: string;
  usesSwiper?: boolean;
  usesPlyr?: boolean;
}): string {
  const fontsHtml = fontEntries
    .map(parseFontHeaderTag)
    .filter(Boolean)
    .join("\n  ");

  const detectedFamilies = extractFontFamilies(fontEntries, css);

  const tailwindFamiliesObj = detectedFamilies
    .map((name) => {
      const slug = name.toLowerCase().replace(/\s+/g, "-");
      return `'${slug}': ["'${name}'", 'sans-serif']`;
    })
    .join(",\n          ");

  const vendorCssHtml = [
    usesSwiper && !/id=["']swiper-css["']/i.test(bodyHtml)
      ? `<link id="swiper-css" rel="stylesheet" href="/vendor/swiper/swiper-bundle.min.css" />`
      : "",
    usesPlyr && !/id=["']plyr-css["']/i.test(bodyHtml)
      ? `<link id="plyr-css" rel="stylesheet" href="/vendor/plyr/plyr.css" />`
      : "",
  ]
    .filter(Boolean)
    .join("\n  ");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="/vendor/tailwindcss.js"></script>
  <link rel="stylesheet" href="/api/tokens/colors.css" />
  <link rel="stylesheet" href="/api/tokens/typography.css" />
  <link rel="stylesheet" href="/api/tokens/null.css" />
${fontsHtml ? "\n  " + fontsHtml : ""}${vendorCssHtml ? "\n  " + vendorCssHtml : ""}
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
${css ? `\n  <style id="compiled-classes-styles">\n${css}\n  </style>` : ""}
</head>
<body class="bg-white text-zinc-900">
${spriteContainer ? `  ${spriteContainer}\n` : ""}
${bodyHtml}
${js ? `\n<script>\n${js}\n</script>` : ""}
</body>
</html>`;
}

/* ============================================================================
   CSS-ГЕНЕРАТОР
   ============================================================================ */

async function buildProductionCss({
  rawScss,
  colorVariables,
  themeMappingCss = "",
  fontEntries,
  defaultFont,
  bodyHtml,
  purge,
  dedup,
}: {
  rawScss: string;
  colorVariables: string[];
  themeMappingCss?: string;
  fontEntries: string[];
  defaultFont: string;
  bodyHtml: string;
  purge: boolean;
  dedup: boolean;
}): Promise<{ css: string; purgeResult: PurgeResult }> {
  // 1. Reset
  const reset = `/* === Reset === */
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: #ffffff;
  color: #171717;
  ${defaultFont ? `font-family: '${defaultFont}', sans-serif;` : `font-family: Arial, Helvetica, sans-serif;`}
  min-height: 100%;
}`;

  // 2. Figma color variables → :root { --color: value; }
  const figmaVarsBlock = buildCssColorVariables(colorVariables);

  // 3. Compile SCSS → CSS (передаём только SCSS-переменные `$...`, т.к. `--...` уже в :root)
  const scssColorDefs = colorVariables
    .filter((v) => typeof v === "string" && v.trim().startsWith("$"))
    .join("\n");
  const scssWithColors = scssColorDefs
    ? `${scssColorDefs}\n${rawScss}`
    : rawScss;
  const compiledScss = await compileScssToCss(scssWithColors);

  // 4. Font helper classes (с учётом @font-face из compiledScss)
  const detectedFamilies = extractFontFamilies(fontEntries, compiledScss);
  const fontHelpers = detectedFamilies
    .map((name) => {
      const slug = name.toLowerCase().replace(/\s+/g, "-");
      return `.${slug}, .font-${slug} {\n  font-family: '${name}', sans-serif !important;\n}`;
    })
    .join("\n\n");

  // 5. Собираем полный CSS
  let sections = [
    reset,
    figmaVarsBlock,
    themeMappingCss,
    fontHelpers,
    compiledScss,
  ]
    .filter(Boolean)
    .join("\n\n");

  // 6. Дедупликация (только compiled SCSS — reset/figma/themeMapping не трогаем)
  if (dedup && compiledScss.trim()) {
    const dedupedScss = deduplicateCss(compiledScss);
    sections = [
      reset,
      figmaVarsBlock,
      themeMappingCss,
      fontHelpers,
      dedupedScss,
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  // 7. Purge
  let purgeResult: PurgeResult = { css: sections, kept: 0, removed: 0 };

  if (purge && bodyHtml.trim()) {
    purgeResult = purgeUnusedCss(bodyHtml, sections);
  } else {
    const counted = purgeUnusedCss(bodyHtml, sections);
    purgeResult = {
      css: sections,
      kept: counted.kept + counted.removed,
      removed: 0,
    };
  }

  return { css: purgeResult.css, purgeResult };
}

/** Превращает массив SCSS-переменных ($color: val) в CSS :root { --color: val; } */
function buildCssColorVariables(variables: string[]): string {
  if (!variables.length) return "";
  const lines = variables
    .map((item) => {
      if (!item || typeof item !== "string") return null;
      const trimmed = item.trim().replace(/;$/, "");
      if (!trimmed) return null;
      const match = trimmed.match(/^(\$[\w-]+|--[\w-]+)\s*:\s*([^;/]+)/);
      if (match) {
        const varName = match[1].replace(/^\$/, "--");
        return `  ${varName}: ${match[2].trim()};`;
      }
      return null;
    })
    .filter(Boolean);

  if (!lines.length) return "";
  return `/* === Figma Color Variables === */\n:root {\n${lines.join("\n")}\n}`;
}

/* ============================================================================
   JS-ГЕНЕРАТОР
   ============================================================================ */

function buildProductionJs(rawJs: string): string {
  if (!rawJs.trim()) return "";
  return rawJs
    .replace(/\/\* --- \[script:[^\]]+\] --- \*\//g, "")
    .replace(/\/\* --- \[end:[^\]]+\] --- \*\//g, "")
    .replace(/\/\* --- Скрипт:[^*]+\*\//g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* ============================================================================
   ГЛАВНАЯ ФУНКЦИЯ
   ============================================================================ */

export async function buildProductionBundle(
  options: BuildOptions = { purge: true, dedup: true },
): Promise<ProductionBundle> {
  const [rawTree, rawScss, rawJs, fontsData, colorVars, activeThemeMapping] =
    await Promise.all([
      getHtmlJson(DB_KEY).catch(() => null),
      getGlobalScss().catch(() => ""),
      getGlobalJs().catch(() => ""),
      getFontsSettings().catch(() => ({ fonts: [], defaultFont: "" })),
      getColorVariables().catch(() => []),
      getActiveThemeMapping().catch(() => null),
    ]);

  const fontEntries: string[] = fontsData?.fonts || [];
  const defaultFont: string = fontsData?.defaultFont || "";
  const colorVariables: string[] = Array.isArray(colorVars)
    ? colorVars
    : Array.isArray((colorVars as any)?.variables)
      ? (colorVars as any).variables
      : [];
  const themeMappingCss = activeThemeMapping
    ? themeMappingToCss(activeThemeMapping)
    : "";

  // Body HTML из дерева нод (без служебных ключей data-node-key)
  let rawBodyHtml = "";
  if (rawTree) {
    const nodes: HtmlNode[] = Array.isArray(rawTree) ? rawTree : [rawTree];
    if (nodes.length > 0)
      rawBodyHtml = stripEditorAttributes(renderTree(nodes));
  }

  // 1. Извлекаем все <svg> в спрайт, заменяем на <use href="#id" xlink:href="#id"></use>
  const {
    bodyHtml: bodyHtmlWithSprite,
    spriteContainer,
    standaloneSpriteSvg,
    symbolCount,
  } = extractAndProcessSvgSprite(rawBodyHtml);

  // 2. Извлекаем растровые картинки (blob: и data:image/) в папку assets/
  const { productionHtml: productionBodyHtml, assets: imageAssets } =
    await extractAndProcessAssets(bodyHtmlWithSprite);

  // 3. Формируем список файлов для папки assets/ (растровые изображения + sprite.svg + локальные токены и Tailwind)
  const allAssets: BundleAsset[] = [...imageAssets];
  const localVendorFiles: Array<{
    url: string;
    name: string;
    path: string;
    mimeType: string;
  }> = [
    {
      url: "/vendor/tailwindcss.js",
      name: "tailwindcss.js",
      path: "assets/vendor/tailwindcss.js",
      mimeType: "application/javascript",
    },
    {
      url: "/api/tokens/colors.css",
      name: "colors.css",
      path: "assets/tokens/colors.css",
      mimeType: "text/css",
    },
    {
      url: "/api/tokens/typography.css",
      name: "typography.css",
      path: "assets/tokens/typography.css",
      mimeType: "text/css",
    },
    {
      url: "/api/tokens/null.css",
      name: "null.css",
      path: "assets/tokens/null.css",
      mimeType: "text/css",
    },
  ];

  const combinedSource = `${rawBodyHtml}\n${rawJs || ""}`;
  const usesSwiper =
    combinedSource.includes("/vendor/swiper/") ||
    /\bswiper\b/i.test(rawBodyHtml);
  const usesPlyr =
    combinedSource.includes("/vendor/plyr/") || /\bplyr\b/i.test(rawBodyHtml);

  if (usesSwiper) {
    localVendorFiles.push(
      {
        url: "/vendor/swiper/swiper-bundle.min.css",
        name: "swiper-bundle.min.css",
        path: "assets/vendor/swiper/swiper-bundle.min.css",
        mimeType: "text/css",
      },
      {
        url: "/vendor/swiper/swiper-bundle.min.js",
        name: "swiper-bundle.min.js",
        path: "assets/vendor/swiper/swiper-bundle.min.js",
        mimeType: "application/javascript",
      },
    );
  }
  if (usesPlyr) {
    localVendorFiles.push(
      {
        url: "/vendor/plyr/plyr.css",
        name: "plyr.css",
        path: "assets/vendor/plyr/plyr.css",
        mimeType: "text/css",
      },
      {
        url: "/vendor/plyr/plyr.js",
        name: "plyr.js",
        path: "assets/vendor/plyr/plyr.js",
        mimeType: "application/javascript",
      },
      {
        url: "/vendor/plyr/plyr.svg",
        name: "plyr.svg",
        path: "assets/vendor/plyr/plyr.svg",
        mimeType: "image/svg+xml",
      },
    );
  }

  await Promise.all(
    localVendorFiles.map(async (item) => {
      try {
        const res = await fetch(item.url);
        if (!res.ok) return;
        const blob = await res.blob();
        allAssets.push({
          name: item.name,
          path: item.path,
          blob,
          size: blob.size,
          mimeType: item.mimeType,
        });
      } catch {
        // Ignore if unavailable during offline/SSR context
      }
    }),
  );
  if (symbolCount > 0 && standaloneSpriteSvg) {
    const spriteBlob = new Blob([standaloneSpriteSvg], {
      type: "image/svg+xml",
    });
    allAssets.push({
      name: "sprite.svg",
      path: "assets/sprite.svg",
      blob: spriteBlob,
      size: spriteBlob.size,
      mimeType: "image/svg+xml",
    });
  }

  // CSS
  const { css, purgeResult } = await buildProductionCss({
    rawScss: rawScss || "",
    colorVariables,
    themeMappingCss,
    fontEntries,
    defaultFont,
    bodyHtml: productionBodyHtml,
    purge: options.purge,
    dedup: options.dedup,
  });

  // HTML (со встроенным спрайтом в body, чтобы иконки гарантированно работали везде)
  const html = buildProductionHtml({
    bodyHtml: productionBodyHtml,
    fontEntries,
    compiledCss: css,
    spriteContainer,
    usesSwiper,
    usesPlyr,
  });

  // JS (для ZIP переписываем /vendor/ на assets/vendor/, для previewDoc оставляем /vendor/)
  const previewJs = buildProductionJs(rawJs || "");
  const js = buildProductionJs(
    (rawJs || "").replace(/(['"])\/vendor\//g, "$1assets/vendor/"),
  );

  // Preview doc (со встроенным спрайтом для iframe и рабочими blob-ссылками)
  const previewDoc = buildPreviewDoc({
    bodyHtml: bodyHtmlWithSprite,
    fontEntries,
    css,
    js: previewJs,
    spriteContainer,
    usesSwiper,
    usesPlyr,
  });

  // Статистика
  const enc = (s: string) => new TextEncoder().encode(s).length;
  const lines = (s: string) => (s.trim() ? s.split("\n").length : 0);
  const assetsBytes = allAssets.reduce((sum, a) => sum + a.size, 0);

  return {
    html,
    css,
    js,
    previewDoc,
    spriteContainer,
    assets: allAssets,
    stats: {
      htmlBytes: enc(html),
      cssBytes: enc(css),
      jsBytes: enc(js),
      assetsBytes,
      assetsCount: allAssets.length,
      htmlLines: lines(html),
      cssLines: lines(css),
      jsLines: lines(js),
      cssRulesKept: purgeResult.kept,
      cssRulesRemoved: purgeResult.removed,
    },
  };
}
