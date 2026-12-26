import { extractNestedSnippet } from "@/lib/scssCompiler";
import { getSegmentDisplay } from "@/app/plaza/components/CanvasArea/components/ModalCustomStyles/constants/breakpointLibrary";
import { upsertDeclarationsInBody } from "@/app/plaza/components/CanvasArea/components/MonacoPropertiesEditor/propertiesEditorModel";
import type { ScopeHeaderInfo } from "../types/modalActiveScopeStyles.types";

/**
 * Формирует структурированную информацию о текущем скоупе для шапки модалки
 */
export function getScopeHeaderInfo(
  currentClass: string,
  activeScope: string,
): ScopeHeaderInfo {
  if (activeScope === "base") {
    return {
      type: "base",
      currentClass,
      scope: "base",
    };
  }

  if (activeScope.startsWith("@media")) {
    const seg = getSegmentDisplay(activeScope);
    return {
      type: "media",
      currentClass,
      scope: activeScope,
      mediaSegment: seg.segment,
      mediaName: seg.name,
    };
  }

  return {
    type: "pseudo",
    currentClass,
    scope: activeScope,
  };
}

/**
 * Оборачивает CSS/SCSS свойства в активный скоуп (псевдоэлемент или медиа-запрос),
 * обновляя существующие свойства по имени на месте вместо перезаписи всего блока
 */
export function wrapSnippetWithScope({
  snippet,
  activeScope,
  currentScssText = "",
}: {
  snippet: string;
  activeScope: string;
  currentScssText?: string;
}): string {
  const trimmed = snippet.trim();
  if (!trimmed) return "";

  // Базовый класс или сниппет уже является селектором
  if (
    activeScope === "base" ||
    trimmed.startsWith("&") ||
    trimmed.startsWith("@media") ||
    trimmed.startsWith(".")
  ) {
    return trimmed;
  }

  const rawExisting = extractEffectiveScssText(
    currentScssText,
    activeScope,
  ).trim();
  let existingBody = rawExisting;
  const normScope = activeScope.replace(/\s+/g, " ").trim();
  const normExisting = rawExisting.replace(/\s+/g, " ").trim();

  if (normExisting.startsWith(normScope)) {
    const openIdx = rawExisting.indexOf("{");
    const closeIdx = rawExisting.lastIndexOf("}");
    if (openIdx !== -1 && closeIdx > openIdx) {
      existingBody = rawExisting.slice(openIdx + 1, closeIdx);
    }
  }

  let bodyToApply = trimmed;
  // Для &:before и &:after добавляем content: "" если его ещё нет
  if (
    (activeScope === "&:before" || activeScope === "&:after") &&
    !currentScssText.includes(activeScope) &&
    !bodyToApply.includes("content:")
  ) {
    bodyToApply = `content: "";\n${bodyToApply}`;
  }

  const mergedBody = upsertDeclarationsInBody(existingBody, bodyToApply);
  if (!mergedBody.trim()) {
    return `${activeScope} {\n  \n}`;
  }

  return `${activeScope} {\n${mergedBody}\n}`;
}

/**
 * Удаляет вложенные блоки { ... } из базового SCSS-текста, оставляя только верхнеуровневые свойства
 */
function stripNestedBlocks(scssText: string): string {
  const trimmed = scssText.trim();
  if (!trimmed) return "";

  // Снимаем внешнюю обёртку .className { ... }, если она есть
  let body = trimmed;
  if (/^\.[a-zA-Z0-9_-]/.test(trimmed)) {
    const openIdx = trimmed.indexOf("{");
    const closeIdx = trimmed.lastIndexOf("}");
    if (openIdx !== -1 && closeIdx > openIdx) {
      body = trimmed.slice(openIdx + 1, closeIdx);
    }
  }

  // Оставляем только верхнеуровневые объявления, вырезая вложенные блоки { ... }
  let out = "";
  let depth = 0;
  let stmtStart = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    const prev = body[i - 1];

    if (inSingle) {
      if (ch === "'" && prev !== "\\") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '"' && prev !== "\\") inDouble = false;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }

    if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth = Math.max(0, depth - 1);
      if (depth === 0) stmtStart = i + 1;
    } else if (ch === ";" && depth === 0) {
      out += body.slice(stmtStart, i + 1);
      stmtStart = i + 1;
    }
  }

  if (depth === 0 && stmtStart < body.length) {
    out += body.slice(stmtStart);
  }

  return out.trim();
}

/**
 * Извлекает SCSS правила для активного скоупа
 */
export function extractEffectiveScssText(
  currentScssText: string,
  activeScope: string,
): string {
  if (!currentScssText) return "";
  if (activeScope === "base") {
    return stripNestedBlocks(currentScssText);
  }
  return extractNestedSnippet(currentScssText, activeScope) || "";
}
