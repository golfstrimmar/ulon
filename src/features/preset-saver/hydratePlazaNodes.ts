import type { HtmlNode } from "@/types/HtmlNode";
import { extractClassSnippet, hasClassInScss } from "@/lib/scssCompiler";

export interface ExtractedScriptBlock {
  name: string;
  code: string;
  fullBlock: string;
  matched: boolean;
}

/**
 * Собирает карту переменных ($var и --var) из colorVariables, :root и iframe превью.
 */
export function buildCanvasVarMap(
  globalScss: string,
  colorVariables: string[],
): Map<string, string> {
  const varMap = new Map<string, string>();

  const registerLine = (name: string, val: string) => {
    const cleanName = name.trim();
    const cleanVal = val.trim().replace(/;$/, "");
    if (!cleanName || !cleanVal) return;
    if (!varMap.has(cleanName)) {
      varMap.set(cleanName, cleanVal);
    }
  };

  for (const item of colorVariables) {
    if (typeof item !== "string") continue;
    const m = item.trim().match(/^(\$[\w-]+|--[\w-]+)\s*:\s*([^;/\n]+)/);
    if (m) registerLine(m[1], m[2]);
  }

  // :root { --var: val; } из globalScss
  const rootRegex = /:root\s*\{([\s\S]*?)\}/gi;
  let rootMatch: RegExpExecArray | null;
  while ((rootMatch = rootRegex.exec(globalScss || "")) !== null) {
    const propRegex = /(--[\w-]+)\s*:\s*([^;\n}]+)/g;
    let propMatch: RegExpExecArray | null;
    while ((propMatch = propRegex.exec(rootMatch[1])) !== null) {
      registerLine(propMatch[1], propMatch[2]);
    }
  }

  // SCSS-переменные $var: val; верхнего уровня
  const scssVarRegex = /^\s*(\$[\w-]+)\s*:\s*([^;\n]+)/gm;
  let scssMatch: RegExpExecArray | null;
  while ((scssMatch = scssVarRegex.exec(globalScss || "")) !== null) {
    registerLine(scssMatch[1], scssMatch[2]);
  }

  return varMap;
}

function unwrapOuterClassWrapper(snippet: string, cls: string): string {
  const trimmed = (snippet || "").trim();
  if (!trimmed) return "";

  const openIdx = trimmed.indexOf("{");
  const closeIdx = trimmed.lastIndexOf("}");
  if (openIdx === -1 || closeIdx <= openIdx) return "";

  const selectorPart = trimmed.slice(0, openIdx).trim();
  if (!selectorPart.includes(`.${cls}`)) return "";

  // Схлопываем многострочные отступы в чистую строку как в public/json/inputs/*.json
  return trimmed
    .slice(openIdx + 1, closeIdx)
    .replace(/\r?\n\s*/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function resolveVarsFromMapAndIframe(
  style: string,
  varMap: Map<string, string>,
): string {
  if (!style) return style;

  let next = style;

  // 1. Заменяем SCSS-переменные $color-1 и т.п.
  next = next.replace(/\$[a-zA-Z0-9_-]+/g, (token) => {
    return varMap.get(token) ?? token;
  });

  // 2. Если есть iframe превью — пробуем прочитать computed значения для не---site- переменных
  let iframeComputed: CSSStyleDeclaration | null = null;
  if (typeof document !== "undefined") {
    const iframe = document.querySelector<HTMLIFrameElement>(
      'iframe[title="iframe Prev"]',
    );
    const rootEl = iframe?.contentDocument?.documentElement;
    if (rootEl && iframe?.contentWindow) {
      iframeComputed = iframe.contentWindow.getComputedStyle(rootEl);
    }
  }

  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    next = next.replace(
      /var\(\s*(--[a-zA-Z0-9_-]+)(?:\s*,\s*([^()]+|\([^()]*\)))?\s*\)/g,
      (full, varName: string, fallback?: string) => {
        if (varName.startsWith("--site-")) return full;
        const fromMap = varMap.get(varName);
        if (fromMap) {
          changed = true;
          return fromMap;
        }
        if (iframeComputed) {
          const fromIframe = iframeComputed.getPropertyValue(varName).trim();
          if (fromIframe) {
            changed = true;
            return fromIframe;
          }
        }
        if (fallback && fallback.trim()) {
          changed = true;
          return fallback.trim();
        }
        return full;
      },
    );
    if (!changed) break;
  }

  return next;
}

/**
 * Достаёт стили для каждого класса узла из globalScss обратно в node.style.
 */
export function hydrateNodesWithScss(
  nodes: HtmlNode[],
  globalScss: string,
  colorVariables: string[] = [],
): HtmlNode[] {
  const varMap = buildCanvasVarMap(globalScss, colorVariables);

  const walk = (list: HtmlNode[]): HtmlNode[] =>
    list.map((node) => {
      if (node.tag === "script" || node.tag === "style") {
        return node;
      }

      const classList = (node.class || "").trim().split(/\s+/).filter(Boolean);

      const extractedParts: string[] = [];
      for (const cls of classList) {
        if (!hasClassInScss(globalScss, cls)) continue;
        const snippet = extractClassSnippet(globalScss, cls);
        const body = unwrapOuterClassWrapper(snippet, cls);
        if (body) extractedParts.push(body);
      }

      const inlinePart = (node.style || "").trim();
      const combinedStyle = [...extractedParts, inlinePart]
        .filter(Boolean)
        .join(" ");

      const resolvedStyle = resolveVarsFromMapAndIframe(combinedStyle, varMap);

      return {
        ...node,
        style: resolvedStyle,
        children: Array.isArray(node.children)
          ? walk(node.children)
          : node.children,
      };
    });

  return walk(nodes);
}

/**
 * Извлекает блоки /* @component: name *\/ ... /* @end: name *\/ из globalJs
 * и отмечает те, которые относятся к сохраняемым нодам.
 */
export function extractMatchingScriptsFromBundle(
  nodes: HtmlNode[],
  globalJs: string,
): ExtractedScriptBlock[] {
  if (!globalJs || !globalJs.trim()) return [];

  const tokens = new Set<string>();
  const collectTokens = (list: HtmlNode[]) => {
    for (const n of list) {
      if (n.class) {
        for (const c of n.class.trim().split(/\s+/)) {
          if (c) tokens.add(c.toLowerCase());
        }
      }
      if (n.attributes?.id) tokens.add(n.attributes.id.toLowerCase());
      if (Array.isArray(n.children)) collectTokens(n.children);
    }
  };
  collectTokens(nodes);

  const blocks: ExtractedScriptBlock[] = [];
  const blockRegex =
    /\/\*\s*@component:\s*([^\s*]+)\s*\*\/([\s\S]*?)\/\*\s*@end:\s*([^\s*]+)\s*\*\//g;

  let match: RegExpExecArray | null;
  while ((match = blockRegex.exec(globalJs)) !== null) {
    const rawName = match[1].trim();
    const cleanName = rawName.replace(/^\./, "").toLowerCase();
    const innerCode = match[2].trim();
    if (!innerCode) continue;

    const matched =
      tokens.has(cleanName) ||
      Array.from(tokens).some(
        (t) =>
          cleanName.includes(t) ||
          t.includes(cleanName) ||
          innerCode.toLowerCase().includes(`.${cleanName}`),
      );

    blocks.push({
      name: rawName,
      code: innerCode,
      fullBlock: match[0].trim(),
      matched,
    });
  }

  return blocks;
}
