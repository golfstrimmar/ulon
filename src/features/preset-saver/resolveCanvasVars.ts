import type { HtmlNode } from "@/types/HtmlNode";

/**
 * Собирает CSS-переменные (--something), объявленные внутри самих узлов пресета.
 * Их мы сохраняем как есть (например --input-bg), чтобы не ломать внутреннюю логику компонента.
 */
function collectLocalCustomProperties(
  nodes: HtmlNode[],
  acc = new Set<string>(),
): Set<string> {
  for (const node of nodes) {
    if (node.style) {
      const declRegex = /(?:^|[;{\s])(--[a-zA-Z0-9_-]+)\s*:/g;
      let match: RegExpExecArray | null;
      while ((match = declRegex.exec(node.style)) !== null) {
        acc.add(match[1]);
      }
    }
    if (Array.isArray(node.children)) {
      collectLocalCustomProperties(node.children, acc);
    }
  }
  return acc;
}

function findDomElementForNode(
  node: HtmlNode,
  customResolver?: (node: HtmlNode) => HTMLElement | null,
): HTMLElement | null {
  if (customResolver) {
    const el = customResolver(node);
    if (el) return el;
  }
  if (typeof document === "undefined") return null;

  if (node._key) {
    const byAttr = document.querySelector<HTMLElement>(
      `[data-node-key="${CSS.escape(node._key)}"], [data-key="${CSS.escape(node._key)}"]`,
    );
    if (byAttr) return byAttr;
  }

  return null;
}

/**
 * Разворачивает внешние var(--...) с канваса (переменные редактора, Tailwind, старой секции)
 * в их вычисленные значения через getComputedStyle.
 * Целевые переменные --site-* и локальные переменные компонента не трогаются.
 */
function resolveVarCallsInStyle(
  style: string,
  localVars: Set<string>,
  domElement: HTMLElement | null,
): string {
  if (!style || !style.includes("var(") || typeof window === "undefined") {
    return style;
  }

  const computed = domElement
    ? getComputedStyle(domElement)
    : getComputedStyle(document.documentElement);

  let current = style;
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    const next = current.replace(
      /var\(\s*(--[a-zA-Z0-9_-]+)(?:\s*,\s*([^()]+|\([^()]*\)))?\s*\)/g,
      (full, varName: string, fallback?: string) => {
        if (varName.startsWith("--site-") || localVars.has(varName)) {
          return full;
        }
        const computedVal = computed.getPropertyValue(varName).trim();
        if (computedVal) {
          changed = true;
          return computedVal;
        }
        if (fallback && fallback.trim()) {
          changed = true;
          return fallback.trim();
        }
        return full;
      },
    );
    current = next;
    if (!changed) break;
  }

  return current;
}

/**
 * Вызывать ДО sanitizeHtmlNodes, пока у узлов ещё есть _key для сопоставления с DOM канваса.
 */
export function resolveCanvasVarsOnNodes(
  nodes: HtmlNode[],
  findDomElement?: (node: HtmlNode) => HTMLElement | null,
): HtmlNode[] {
  const localVars = collectLocalCustomProperties(nodes);

  const walk = (list: HtmlNode[]): HtmlNode[] =>
    list.map((node) => {
      const domEl = findDomElementForNode(node, findDomElement);
      const resolvedStyle =
        node.tag === "script" || node.tag === "style"
          ? node.style
          : resolveVarCallsInStyle(node.style || "", localVars, domEl);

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
