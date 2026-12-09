/**
 * @file figmaCssUtils.ts
 * @description Утилиты для парсинга JSON, CSS/SCSS деклараций, выделения общей базы шрифта
 * и вычисления дельты (диффа) свойств между классами.
 */

import { extractClassSnippet } from "@/lib/scssCompiler";

export const FONT_BASE_PROPERTIES = new Set([
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "letter-spacing",
  "text-align",
  "color",
]);

/**
 * Безопасно парсит сырой JSON один раз (или возвращает null при ошибке/пустой строке).
 */
export function parseFigmaJsonSafe(rawJson: string): unknown | null {
  if (!rawJson || !rawJson.trim()) return null;
  try {
    return JSON.parse(rawJson);
  } catch {
    return null;
  }
}

/**
 * Извлекает только плоские CSS-декларации верхнего уровня,
 * игнорируя вложенные блоки `{ ... }`, комментарии и строковые литералы.
 */
function extractTopLevelStatements(content: string): string[] {
  const statements: string[] = [];
  let depth = 0;
  let stmtStart = 0;
  let inSingle = false;
  let inDouble = false;
  let inBlockComment = false;
  let inLineComment = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    const next = content[i + 1];

    if (inLineComment) {
      if (ch === "\n") {
        inLineComment = false;
        if (depth === 0) stmtStart = i + 1;
      }
      continue;
    }

    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        i++;
        if (depth === 0) stmtStart = i + 1;
      }
      continue;
    }

    if (inSingle) {
      if (ch === "\\" && next) {
        i++;
      } else if (ch === "'") {
        inSingle = false;
      }
      continue;
    }

    if (inDouble) {
      if (ch === "\\" && next) {
        i++;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }

    if (ch === "/" && next === "*") {
      inBlockComment = true;
      i++;
      continue;
    }
    if (ch === "/" && next === "/") {
      inLineComment = true;
      i++;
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
      if (depth === 0) {
        stmtStart = i + 1;
      }
    } else if (ch === ";" && depth === 0) {
      const part = content.slice(stmtStart, i).trim();
      if (part) statements.push(part);
      stmtStart = i + 1;
    }
  }

  if (depth === 0 && stmtStart < content.length) {
    const tail = content.slice(stmtStart).trim();
    if (tail) statements.push(tail);
  }

  return statements;
}

/**
 * Парсит строку CSS свойств (или блок `{ ... }`) в `Map<prop, val>`.
 */
export function parseCssDeclarations(cssText: string): Map<string, string> {
  const map = new Map<string, string>();
  if (!cssText || !cssText.trim()) return map;

  let content = cssText.trim();

  const openBraceIdx = content.indexOf("{");
  if (openBraceIdx !== -1 && /^\s*[.&@a-zA-Z0-9_#:[\]-]/.test(content)) {
    const closeBraceIdx = content.lastIndexOf("}");
    content = content.slice(
      openBraceIdx + 1,
      closeBraceIdx !== -1 ? closeBraceIdx : undefined,
    );
  }

  const statements = extractTopLevelStatements(content);
  for (const stmt of statements) {
    const colonIdx = stmt.indexOf(":");
    if (colonIdx === -1) continue;

    const prop = stmt.slice(0, colonIdx).trim().toLowerCase();
    const val = stmt.slice(colonIdx + 1).trim();
    if (prop && val) {
      map.set(prop, val);
    }
  }

  return map;
}

/**
 * Превращает `Map<prop, val>` обратно в форматированное тело CSS (с отступами и точкой с запятой).
 */
export function formatCssDeclarations(
  props: Map<string, string>,
  indent = "  ",
): string {
  const lines: string[] = [];
  for (const [prop, val] of props.entries()) {
    lines.push(`${indent}${prop}: ${val};`);
  }
  return lines.join("\n");
}

/**
 * Генерирует имя класса для общей базы шрифта.
 * Например: font-16-400, font-24-700.
 */
export function getFontBaseClassName(params: {
  fontSize?: number | string;
  fontWeight?: number | string;
}): string {
  const size = Math.round(Number(params.fontSize) || 16);
  const weight = Math.round(Number(params.fontWeight) || 400);
  return `font-${size}-${weight}`;
}

/**
 * Разделяет набор свойств на базу шрифта (`font-*`) и свойства конкретного элемента.
 */
export function splitStylesIntoFontAndElement(props: Map<string, string>): {
  fontProps: Map<string, string>;
  elementProps: Map<string, string>;
} {
  const fontProps = new Map<string, string>();
  const elementProps = new Map<string, string>();

  for (const [prop, val] of props.entries()) {
    if (FONT_BASE_PROPERTIES.has(prop)) {
      fontProps.set(prop, val);
    } else {
      elementProps.set(prop, val);
    }
  }

  return { fontProps, elementProps };
}

/**
 * Вычисляет дельту свойств: те свойства `targetProps`, которых нет в `baseProps`
 * или значение которых отличается.
 */
export function computeCssPropertiesDiff(
  baseProps: Map<string, string>,
  targetProps: Map<string, string>,
): Map<string, string> {
  const diff = new Map<string, string>();

  for (const [prop, val] of targetProps.entries()) {
    const baseVal = baseProps.get(prop);
    if (
      baseVal === undefined ||
      baseVal.trim().toLowerCase() !== val.trim().toLowerCase()
    ) {
      diff.set(prop, val);
    }
  }

  return diff;
}

/**
 * Извлекает свойства указанного класса из глобального SCSS бандла.
 */
export function extractClassPropertiesFromScss(
  globalScss: string,
  className: string,
): Map<string, string> {
  if (!globalScss || !className) return new Map();
  const snippet = extractClassSnippet(globalScss, className);
  return parseCssDeclarations(snippet);
}
