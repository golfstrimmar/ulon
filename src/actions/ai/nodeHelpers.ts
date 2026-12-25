import type { HtmlNode } from "@/types/HtmlNode";
import iJson from "../../../public/json/i.json";
import tabUnoJson from "../../../public/json/sections/tab-uno.json";

export function makeUid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function cloneNodes(raw: unknown): HtmlNode[] {
  return JSON.parse(JSON.stringify(raw)) as HtmlNode[];
}

export function asNodeChildren(children: HtmlNode["children"]): HtmlNode[] {
  return Array.isArray(children) ? children : [];
}

export function mergeInlineStyleWithNested(
  baseStyle?: string,
  overrideStyle?: string,
): string {
  const decls = new Map<string, string>();
  const nestedBlocks: string[] = [];
  const seenNested = new Set<string>();

  const parseStyleChunk = (raw?: string) => {
    if (!raw || !raw.trim()) return;
    const text = raw.trim();
    const len = text.length;
    let depth = 0;
    let stmtStart = 0;
    let inSingle = false;
    let inDouble = false;

    const pushDecl = (rawDecl: string) => {
      const trimmed = rawDecl.trim();
      if (!trimmed) return;
      const colonIdx = trimmed.indexOf(":");
      if (colonIdx === -1) return;
      const prop = trimmed.slice(0, colonIdx).trim().toLowerCase();
      const val = trimmed.slice(colonIdx + 1).trim();
      if (prop && val) decls.set(prop, val);
    };

    for (let i = 0; i < len; i++) {
      const ch = text[i];
      const next = text[i + 1];

      if (inSingle) {
        if (ch === "\\" && next) i += 1;
        else if (ch === "'") inSingle = false;
        continue;
      }
      if (inDouble) {
        if (ch === "\\" && next) i += 1;
        else if (ch === '"') inDouble = false;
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
        depth += 1;
      } else if (ch === "}") {
        depth = Math.max(0, depth - 1);
        if (depth === 0) {
          const block = text.slice(stmtStart, i + 1).trim();
          if (block && !seenNested.has(block)) {
            seenNested.add(block);
            nestedBlocks.push(block);
          }
          stmtStart = i + 1;
        }
      } else if (ch === ";" && depth === 0) {
        pushDecl(text.slice(stmtStart, i));
        stmtStart = i + 1;
      }
    }

    if (depth === 0 && stmtStart < len) {
      pushDecl(text.slice(stmtStart));
    }
  };

  parseStyleChunk(baseStyle);
  parseStyleChunk(overrideStyle);

  const declStr = Array.from(decls.entries())
    .map(([prop, val]) => `${prop}: ${val};`)
    .join(" ");

  return [declStr, ...nestedBlocks].filter(Boolean).join(" ");
}

export function findNodeByClass(
  nodes: HtmlNode["children"] | HtmlNode[],
  className: string,
): HtmlNode | null {
  if (!Array.isArray(nodes)) return null;
  for (const node of nodes) {
    if (!node || typeof node === "string") continue;
    const classes = (node.class || "").split(/\s+/).filter(Boolean);
    if (classes.includes(className)) return node;
    if (Array.isArray(node.children)) {
      const found = findNodeByClass(node.children, className);
      if (found) return found;
    }
  }
  return null;
}

export function findAllNodesByClass(
  nodes: HtmlNode["children"] | HtmlNode[],
  className: string,
  acc: HtmlNode[] = [],
): HtmlNode[] {
  if (!Array.isArray(nodes)) return acc;
  for (const node of nodes) {
    if (!node || typeof node === "string") continue;
    const classes = (node.class || "").split(/\s+/).filter(Boolean);
    if (classes.includes(className)) acc.push(node);
    if (Array.isArray(node.children)) {
      findAllNodesByClass(node.children, className, acc);
    }
  }
  return acc;
}

export function findNodeByTag(
  nodes: HtmlNode["children"] | HtmlNode[],
  tagName: string,
): HtmlNode | null {
  if (!Array.isArray(nodes)) return null;
  const target = tagName.toLowerCase();
  for (const node of nodes) {
    if (!node || typeof node === "string") continue;
    if ((node.tag || "").toLowerCase() === target) return node;
    if (Array.isArray(node.children)) {
      const found = findNodeByTag(node.children, tagName);
      if (found) return found;
    }
  }
  return null;
}

export function makeIconNode(
  pathsD: string[],
  sizePx = 20,
  className = "ai-section__icon svg-wrapper",
  fallbackPath = "M13 10V3L4 14h7v7l9-11h-7Z",
): HtmlNode {
  const baseIcon = cloneNodes(iJson)[0];
  const svgNode = asNodeChildren(baseIcon.children)[0];
  const safePaths = pathsD && pathsD.length > 0 ? pathsD : [fallbackPath];

  baseIcon.class = className;
  baseIcon.style = `display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; width: ${sizePx}px; height: ${sizePx}px; svg { width: 100%; height: 100%; display: block; }`;
  baseIcon.attributes = {};

  const pathNodes: HtmlNode[] = safePaths.map((d) => ({
    tag: "path",
    text: "",
    class: "",
    style: "",
    attributes: { "stroke-linecap": "round", "stroke-linejoin": "round", d },
    children: [],
  }));

  if (svgNode && typeof svgNode !== "string") {
    svgNode.style = "width: 100%; height: 100%; display: block;";
    svgNode.attributes = {
      xmlns: "http://www.w3.org/2000/svg",
      fill: "none",
      viewBox: "0 0 24 24",
      "stroke-width": "1.75",
      stroke: "currentColor",
    };
    svgNode.children = pathNodes;
  } else {
    baseIcon.children = [
      {
        tag: "svg",
        text: "",
        class: "",
        style: "width: 100%; height: 100%; display: block;",
        attributes: {
          xmlns: "http://www.w3.org/2000/svg",
          fill: "none",
          viewBox: "0 0 24 24",
          "stroke-width": "1.75",
          stroke: "currentColor",
        },
        children: pathNodes,
      },
    ];
  }

  return baseIcon;
}

export function cloneChevronIcon(
  sizePx = 16,
  className = "ai-faq__arrow svg-wrapper",
): HtmlNode {
  const tabTpl = cloneNodes(tabUnoJson)[0];
  const iconTpl = findNodeByClass(tabTpl.children, "svg-wrapper");
  if (iconTpl) {
    iconTpl.class = className;
    iconTpl.style = `transition: transform 0.25s ease; display: inline-flex; align-items: center; justify-content: center; width: ${sizePx}px; height: ${sizePx}px; flex-shrink: 0; svg { width: 100%; height: 100%; display: block; }`;
    const svgChild = findNodeByTag(iconTpl.children, "svg");
    if (svgChild) {
      svgChild.class = "";
      svgChild.style = "width: 100%; height: 100%; display: block;";
    }
    return iconTpl;
  }
  return makeIconNode(["m19.5 8.25-7.5 7.5-7.5-7.5"], sizePx, className);
}
