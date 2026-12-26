import type { HtmlNode } from "@/types/HtmlNode";
import {
  findNodeInTree,
  resolveIsolatedNodes,
} from "@/app/plaza/components/CanvasArea/models/canvasModel";
import { compileScssToCss } from "@/lib/scssCompiler";
import { prepareScriptsForExecution } from "@/lib/jsCompiler";

export function filterVisibleNodes(
  nodes: HtmlNode[],
  collapsedKeys: Set<string>,
): HtmlNode[] {
  if (!Array.isArray(nodes) || nodes.length === 0) return [];
  if (!collapsedKeys || collapsedKeys.size === 0) return nodes;

  const result: HtmlNode[] = [];
  for (const node of nodes) {
    const key = node._key || (node as any)?.id || "";
    if (key && collapsedKeys.has(key)) continue;

    if (Array.isArray(node.children) && node.children.length > 0) {
      result.push({
        ...node,
        children: filterVisibleNodes(node.children, collapsedKeys),
      });
    } else {
      result.push(node);
    }
  }

  return result;
}

export function resolvePreviewNodes(
  fullNodes: HtmlNode[],
  collapsedKeys: Set<string>,
  activeSectionKey: string | null,
  isolatedExtraKeys: string[] = [],
): HtmlNode[] {
  if (!Array.isArray(fullNodes) || fullNodes.length === 0) return [];

  const scopedNodes =
    resolveIsolatedNodes(fullNodes, activeSectionKey, isolatedExtraKeys) ??
    fullNodes;

  return filterVisibleNodes(scopedNodes, collapsedKeys);
}

export function normalizeColorVars(rawColors: unknown): string[] {
  if (Array.isArray(rawColors)) return rawColors;
  if (
    rawColors &&
    typeof rawColors === "object" &&
    Array.isArray((rawColors as { variables?: unknown }).variables)
  ) {
    return (rawColors as { variables: string[] }).variables;
  }
  return [];
}

export function getScssOnlyColorDefs(variables: string[]): string {
  return variables
    .filter((v) => typeof v === "string" && v.trim().startsWith("$"))
    .join("\n");
}

export async function compileScssWithColors(
  rawScss: string,
  colors: string[],
): Promise<string> {
  const colorDefs = getScssOnlyColorDefs(colors);
  const scssWithColors = colorDefs
    ? `${colorDefs}\n${rawScss || ""}`
    : rawScss || "";
  return compileScssToCss(scssWithColors);
}

export function buildRootColorTokensText(variables: string[]): string {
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
      return `  ${trimmed};`;
    })
    .filter(Boolean);

  if (lines.length === 0) return "";
  return `:root {\n${lines.join("\n")}\n}`;
}

export function injectStyleTag(doc: Document, id: string, cssText: string) {
  doc.getElementById(id)?.remove();
  if (!cssText) return;
  const tag = doc.createElement("style");
  tag.id = id;
  tag.textContent = cssText;

  if (id === "compiled-classes-styles") {
    doc.head.appendChild(tag);
    return;
  }

  const compiledStyles = doc.getElementById("compiled-classes-styles");
  if (compiledStyles && compiledStyles.parentNode === doc.head) {
    doc.head.insertBefore(tag, compiledStyles);
  } else {
    doc.head.appendChild(tag);
  }
}

export function injectBundleScripts(
  doc: Document,
  scripts: Record<string, string>,
) {
  doc.getElementById("compiled-bundle-scripts")?.remove();
  const rawJs = scripts.__bundle__ || Object.values(scripts).join("\n\n");
  const code = prepareScriptsForExecution(rawJs || "");
  if (!code) return;
  const script = doc.createElement("script");
  script.id = "compiled-bundle-scripts";
  script.textContent = code;
  doc.body.appendChild(script);

  const compiledStyles = doc.getElementById("compiled-classes-styles");
  if (compiledStyles && doc.head.lastElementChild !== compiledStyles) {
    doc.head.appendChild(compiledStyles);
  }
}
