import type { HtmlNode } from "@/types/HtmlNode";
import {
  extractClassSnippet,
  hasClassInScss,
  updateClassInGlobalScss,
} from "@/lib/scssCompiler";
import {
  getNodeKey,
  mutateNodeInTree,
} from "@/app/plaza/components/CanvasArea/models/canvasModel";
import { buildCanvasVarMap } from "./hydratePlazaNodes";
import { resolveCanvasVarsOnNodes } from "./resolveCanvasVars";
import {
  applyMappingPlanToNodes,
  buildMappingPlan,
  inferComponentVarPrefix,
} from "./themeMapper";
import type {
  MappingChange,
  MappingOverrideEntry,
  MappingPlanItem,
  ThemeConfig,
} from "./types";

interface VirtualClassMeta {
  kind: "scss-class";
  className: string;
}

interface VirtualInlineMeta {
  kind: "inline-node";
  nodeKey: string;
}

type VirtualMeta = VirtualClassMeta | VirtualInlineMeta;

export interface CanvasSanitizeContext {
  virtualNodes: HtmlNode[];
  metaByVirtualKey: Map<string, VirtualMeta>;
  defaultPrefix: string;
}

function unwrapClassBody(snippet: string, cls: string): string {
  const trimmed = (snippet || "").trim();
  if (!trimmed) return "";

  const openIdx = trimmed.indexOf("{");
  const closeIdx = trimmed.lastIndexOf("}");
  if (openIdx === -1 || closeIdx <= openIdx) return "";

  const selectorPart = trimmed.slice(0, openIdx).trim();
  if (!selectorPart.includes(`.${cls}`)) return "";

  return trimmed
    .slice(openIdx + 1, closeIdx)
    .replace(/\r?\n\s*/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function resolveStyleWithVarMap(
  style: string,
  varMap: Map<string, string>,
): string {
  if (!style) return style;

  let next = style.replace(/\$[a-zA-Z0-9_-]+/g, (token) => {
    return varMap.get(token) ?? token;
  });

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
 * Форматирует строку CSS-тела в аккуратный многострочный SCSS-блок .cls { ... }.
 * Для пустого тела возвращает пустую строку, чтобы не засорять globalScss пустыми `{ }`.
 */
export function formatScssClassBlock(cls: string, rawBody: string): string {
  const body = (rawBody || "").trim();
  if (!body) return "";

  const lines: string[] = [];
  let indent = 1;
  let i = 0;
  let tokenStart = 0;
  let parenDepth = 0;
  let quote: '"' | "'" | null = null;

  const pushDecl = (str: string) => {
    const t = str.trim();
    if (!t) return;
    const pad = "  ".repeat(indent);
    lines.push(`${pad}${t.endsWith(";") ? t : `${t};`}`);
  };

  while (i < body.length) {
    const ch = body[i];

    if (quote) {
      if (ch === quote && body[i - 1] !== "\\") quote = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      i++;
      continue;
    }

    if (ch === "(") parenDepth++;
    else if (ch === ")") parenDepth = Math.max(0, parenDepth - 1);
    else if (parenDepth === 0 && ch === "{") {
      const sel = body.slice(tokenStart, i).trim();
      if (sel) {
        lines.push(`${"  ".repeat(indent)}${sel} {`);
        indent++;
      }
      tokenStart = i + 1;
    } else if (parenDepth === 0 && ch === "}") {
      const tail = body.slice(tokenStart, i).trim();
      if (tail) pushDecl(tail);
      indent = Math.max(1, indent - 1);
      lines.push(`${"  ".repeat(indent)}}`);
      tokenStart = i + 1;
    } else if (parenDepth === 0 && ch === ";") {
      pushDecl(body.slice(tokenStart, i));
      tokenStart = i + 1;
    }

    i++;
  }

  const tail = body.slice(tokenStart).trim();
  if (tail) pushDecl(tail);

  if (lines.length === 0) return "";
  return `.${cls} {\n${lines.join("\n")}\n}`;
}

/**
 * Подготавливает виртуальное представление выбранных нод канваса,
 * где каждый затронутый SCSS-класс из globalScss и каждый inline-style узел представлены отдельно.
 * Первый узел всегда соответствует корню выделения (куда попадут --<prefix>-* переменные).
 */
export function prepareCanvasSanitizeContext(
  targetNodes: HtmlNode[],
  globalScss: string,
  colorVariables: string[],
): CanvasSanitizeContext {
  const varMap = buildCanvasVarMap(globalScss, colorVariables);
  const seenClasses = new Set<string>();
  const metaByVirtualKey = new Map<string, VirtualMeta>();
  const virtualNodes: HtmlNode[] = [];
  let seq = 0;

  const visit = (node: HtmlNode) => {
    if (node.tag === "script" || node.tag === "style") return;

    const classList = (node.class || "").trim().split(/\s+/).filter(Boolean);

    for (const cls of classList) {
      if (seenClasses.has(cls)) continue;
      if (!hasClassInScss(globalScss, cls)) continue;

      seenClasses.add(cls);
      const snippet = extractClassSnippet(globalScss, cls);
      const rawBody = unwrapClassBody(snippet, cls);
      const resolvedBody = resolveStyleWithVarMap(rawBody, varMap);

      const vKey = `v_cls_${seq++}_${cls}`;
      metaByVirtualKey.set(vKey, { kind: "scss-class", className: cls });
      virtualNodes.push({
        tag: node.tag || "div",
        text: "",
        class: cls,
        style: resolvedBody,
        attributes: {},
        _key: vKey,
        children: [],
      });
    }

    if (node.style && node.style.trim()) {
      const nodeKey = getNodeKey(node);
      if (nodeKey) {
        const resolvedInline = resolveStyleWithVarMap(node.style, varMap);
        const vKey = `v_inl_${seq++}_${nodeKey}`;
        metaByVirtualKey.set(vKey, { kind: "inline-node", nodeKey });
        virtualNodes.push({
          tag: node.tag || "div",
          text: "",
          class: node.class || "",
          style: resolvedInline,
          attributes: {},
          _key: vKey,
          children: [],
        });
      }
    }

    if (Array.isArray(node.children)) {
      for (const ch of node.children) {
        visit(ch);
      }
    }
  };

  for (const root of targetNodes) {
    visit(root);
  }

  const resolvedDomNodes = resolveCanvasVarsOnNodes(virtualNodes);
  const defaultPrefix = inferComponentVarPrefix(targetNodes);

  return {
    virtualNodes: resolvedDomNodes,
    metaByVirtualKey,
    defaultPrefix,
  };
}

/**
 * Строит план маппинга для текущего контекста канваса.
 */
export function buildCanvasSanitizePlan(
  ctx: CanvasSanitizeContext,
  theme: ThemeConfig | null,
  options?: { prefix?: string; generateLocalVars?: boolean },
): MappingPlanItem[] {
  return buildMappingPlan(ctx.virtualNodes, theme, {
    prefix: options?.prefix || ctx.defaultPrefix,
    generateLocalVars: options?.generateLocalVars ?? true,
  });
}

/**
 * Применяет план маппинга к globalScss и дереву currentJson.
 * Возвращает обновлённый globalScss, обновлённое дерево и список изменений.
 */
export function applyCanvasSanitizePlan(params: {
  ctx: CanvasSanitizeContext;
  plan: MappingPlanItem[];
  overrides: Record<string, MappingOverrideEntry>;
  theme: ThemeConfig | null;
  globalScss: string;
  currentTree: HtmlNode[];
  prefix?: string;
  generateLocalVars?: boolean;
}): {
  nextScss: string;
  nextTree: HtmlNode[];
  changes: MappingChange[];
} {
  const {
    ctx,
    plan,
    overrides,
    theme,
    globalScss,
    currentTree,
    prefix,
    generateLocalVars = true,
  } = params;

  const { nodes: transformedVirtuals, changes } = applyMappingPlanToNodes(
    ctx.virtualNodes,
    plan,
    overrides,
    theme,
    {
      prefix: prefix || ctx.defaultPrefix,
      generateLocalVars,
    },
  );

  let nextScss = globalScss || "";
  let nextTree = currentTree;

  for (const vNode of transformedVirtuals) {
    const vKey = vNode._key || "";
    const meta = ctx.metaByVirtualKey.get(vKey);
    if (!meta) continue;

    if (meta.kind === "scss-class") {
      const formattedBlock = formatScssClassBlock(
        meta.className,
        vNode.style || "",
      );
      nextScss = updateClassInGlobalScss(
        nextScss,
        meta.className,
        formattedBlock,
      );
    } else if (meta.kind === "inline-node") {
      nextTree = mutateNodeInTree(nextTree, meta.nodeKey, (orig) => ({
        ...orig,
        style: vNode.style || "",
      }));
    }
  }

  return {
    nextScss,
    nextTree,
    changes,
  };
}
