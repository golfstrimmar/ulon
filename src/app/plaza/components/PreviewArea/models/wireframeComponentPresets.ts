import type { HtmlNode } from "@/types/HtmlNode";
import { isSyntheticNodeClass } from "@/app/plaza/components/CanvasArea/models/canvasModel";
import menuHorisontalActivePointJson from "../../../../../../public/json/features/menu-horisontal-active-point.json";
import burgerJson from "../../../../../../public/json/features/burger.json";
import headerMenuJson from "../../../../../../public/json/features/header-menu.json";
import searchFJson from "../../../../../../public/json/inputs/search-f.json";
import searchSmallJson from "../../../../../../public/json/inputs/search-small.json";
import {
  makeNodeKey,
  mergeInlineStyles,
  type ComponentPreset,
  type WireframeBox,
} from "./wireframeTypes";

const TEXT_STYLE_PROPS = new Set([
  "color",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "line-height",
  "letter-spacing",
  "text-transform",
  "text-decoration",
]);

function extractTextOnlyStyles(
  style: string | undefined,
  hasFontClass: boolean,
): string {
  if (!style || !style.trim()) return "";
  const kept: string[] = [];

  for (const raw of style.split(";")) {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.includes("{") || trimmed.includes("}")) continue;
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx === -1) continue;
    const prop = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const val = trimmed.slice(colonIdx + 1).trim();
    if (!prop || !val || !TEXT_STYLE_PROPS.has(prop)) continue;
    if (
      hasFontClass &&
      (prop === "font-family" || prop === "font-size" || prop === "font-weight")
    ) {
      continue;
    }
    kept.push(`${prop}: ${val}`);
  }

  return kept.join("; ");
}

function mergeClassLists(...parts: Array<string | undefined>): string {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    for (const cls of part.trim().split(/\s+/)) {
      if (!cls || isSyntheticNodeClass(cls) || seen.has(cls)) continue;
      seen.add(cls);
      result.push(cls);
    }
  }
  return result.join(" ");
}

function extractTextDonorInfo(node: HtmlNode): {
  text: string;
  fontClasses: string;
  style: string;
  href?: string;
} {
  let text = (node.text || "").trim();
  const fontClasses: string[] = [];
  const styleParts: string[] = [];
  let href = node.attributes?.href;

  const visit = (cur: HtmlNode) => {
    if (!text && cur.text && cur.text.trim()) {
      text = cur.text.trim();
    }
    if (!href && cur.attributes?.href) {
      href = cur.attributes.href;
    }
    for (const cls of (cur.class || "").trim().split(/\s+/)) {
      if (cls.startsWith("font-") && !fontClasses.includes(cls)) {
        fontClasses.push(cls);
      }
    }
    if (cur.style && cur.style.trim()) {
      styleParts.push(cur.style.trim());
    }
    if (Array.isArray(cur.children)) {
      for (const ch of cur.children) {
        visit(ch);
      }
    }
  };

  visit(node);

  return {
    text,
    fontClasses: fontClasses.join(" "),
    style: styleParts.join("; "),
    href,
  };
}

function buildMenuActivePointNodes(
  ulNode: HtmlNode,
  activeChildKeys?: Set<string>,
): HtmlNode[] {
  const rawChildren = Array.isArray(ulNode.children) ? ulNode.children : [];
  const items = rawChildren
    .map((child) => ({
      child,
      isActive: Boolean(child._key && activeChildKeys?.has(child._key)),
      info: extractTextDonorInfo(child),
    }))
    .filter((entry) => entry.info.text.length > 0);

  if (items.length === 0) {
    return [ulNode];
  }

  const templateNodes = menuHorisontalActivePointJson as unknown as HtmlNode[];
  const templateUl = templateNodes.find(
    (n) => (n.tag || "").toLowerCase() === "ul",
  );
  const templateScript = templateNodes.find(
    (n) => (n.tag || "").toLowerCase() === "script",
  );
  const templateLi = templateUl?.children?.[0] as HtmlNode | undefined;
  const templateLink = templateLi?.children?.[0] as HtmlNode | undefined;

  const baseDonor = items.find((i) => !i.isActive) || items[0];
  const hasFontClass = Boolean(baseDonor.info.fontClasses);
  const textStyles = extractTextOnlyStyles(baseDonor.info.style, hasFontClass);

  // Стили шаблона оставляем нетронутыми, добавляем только текстовые стили с Figma
  const templateLinkStyle = templateLink?.style || "";
  const finalLinkStyle = textStyles
    ? `${textStyles}; ${templateLinkStyle}`
    : templateLinkStyle;

  const liChildren: HtmlNode[] = items.map(({ isActive, info }) => ({
    tag: "li",
    text: "",
    class: templateLi?.class || "menu-item",
    style: templateLi?.style || "",
    attributes: { ...(templateLi?.attributes || {}) },
    _key: makeNodeKey("li"),
    children: [
      {
        tag: "a",
        text: info.text,
        class: mergeClassLists(
          templateLink?.class || "menu-link",
          isActive ? "_is-active" : "",
          info.fontClasses,
        ),
        style: finalLinkStyle,
        attributes: {
          ...(templateLink?.attributes || {}),
          href: info.href || templateLink?.attributes?.href || "#!",
        },
        children: [],
        _key: makeNodeKey("a"),
      },
    ],
  }));

  const nextUlNode: HtmlNode = {
    ...ulNode,
    tag: "ul",
    class: mergeClassLists(
      ulNode.class,
      templateUl?.class || "menu-horisontal menu-horisontal-active-point",
    ),
    style: mergeInlineStyles(
      mergeInlineStyles("list-style: none;", templateUl?.style),
      ulNode.style,
    ),
    attributes: {
      ...(templateUl?.attributes || {}),
      ...(ulNode.attributes || {}),
    },
    children: liChildren,
  };

  if (!templateScript) {
    return [nextUlNode];
  }

  const scriptNode: HtmlNode = {
    ...templateScript,
    tag: "script",
    class: templateScript.class || "",
    style: templateScript.style || "",
    attributes: { ...(templateScript.attributes || {}) },
    children: [],
    _key: makeNodeKey("script"),
  };

  return [nextUlNode, scriptNode];
}

function cloneNodeTreeWithFreshKeys(node: HtmlNode): HtmlNode {
  return {
    ...node,
    attributes: node.attributes ? { ...node.attributes } : {},
    _key: makeNodeKey(node.tag || "el"),
    children: Array.isArray(node.children)
      ? node.children.map((ch) =>
          typeof ch === "string" ? ch : cloneNodeTreeWithFreshKeys(ch),
        )
      : [],
  };
}

function buildWrapperTemplateMenuNodes(
  templateJson: unknown,
  ulNode: HtmlNode,
  activeChildKeys?: Set<string>,
): HtmlNode[] {
  const rawChildren = Array.isArray(ulNode.children) ? ulNode.children : [];
  const items = rawChildren
    .map((child) => ({
      child,
      isActive: Boolean(child._key && activeChildKeys?.has(child._key)),
      info: extractTextDonorInfo(child),
    }))
    .filter((entry) => entry.info.text.length > 0);

  if (items.length === 0) {
    return [ulNode];
  }

  const templateNodes = templateJson as HtmlNode[];
  const templateWrap = templateNodes.find(
    (n) => (n.tag || "").toLowerCase() !== "script",
  );
  const templateScripts = templateNodes.filter(
    (n) => (n.tag || "").toLowerCase() === "script",
  );

  if (!templateWrap) {
    return [ulNode];
  }

  const baseDonor = items.find((i) => !i.isActive) || items[0];
  const hasFontClass = Boolean(baseDonor.info.fontClasses);
  const textStyles = extractTextOnlyStyles(baseDonor.info.style, hasFontClass);

  const replaceUlInsideTree = (node: HtmlNode): HtmlNode => {
    if ((node.tag || "").toLowerCase() === "ul") {
      const templateLi = Array.isArray(node.children)
        ? (node.children[0] as HtmlNode | undefined)
        : undefined;
      const templateLink =
        templateLi && Array.isArray(templateLi.children)
          ? (templateLi.children[0] as HtmlNode | undefined)
          : undefined;
      const templateLinkStyle = templateLink?.style || "";
      const finalLinkStyle = textStyles
        ? `${textStyles}; ${templateLinkStyle}`
        : templateLinkStyle;

      const liChildren: HtmlNode[] = items.map(({ isActive, info }) => ({
        tag: "li",
        text: "",
        class: templateLi?.class || "menu-item",
        style: templateLi?.style || "",
        attributes: { ...(templateLi?.attributes || {}) },
        _key: makeNodeKey("li"),
        children: [
          {
            tag: "a",
            text: info.text,
            class: mergeClassLists(
              templateLink?.class || "menu-link",
              isActive ? "_is-active" : "",
              info.fontClasses,
            ),
            style: finalLinkStyle,
            attributes: {
              ...(templateLink?.attributes || {}),
              href: info.href || templateLink?.attributes?.href || "#!",
            },
            children: [],
            _key: makeNodeKey("a"),
          },
        ],
      }));

      return {
        ...node,
        attributes: { ...(node.attributes || {}) },
        _key: makeNodeKey("ul"),
        children: liChildren,
      };
    }

    return {
      ...node,
      attributes: node.attributes ? { ...node.attributes } : {},
      _key: makeNodeKey(node.tag || "div"),
      children: Array.isArray(node.children)
        ? node.children.map((ch) =>
            typeof ch === "string" ? ch : replaceUlInsideTree(ch),
          )
        : [],
    };
  };

  const wrapNode = replaceUlInsideTree(
    cloneNodeTreeWithFreshKeys(templateWrap),
  );

  const scriptNodes: HtmlNode[] = templateScripts.map((scr) => ({
    ...scr,
    tag: "script",
    class: scr.class || "",
    style: scr.style || "",
    attributes: { ...(scr.attributes || {}) },
    children: [],
    _key: makeNodeKey("script"),
  }));

  return [wrapNode, ...scriptNodes];
}

function buildSearchPresetNodes(
  templateJson: unknown,
  donorNode: HtmlNode,
): HtmlNode[] {
  const arr = templateJson as unknown as HtmlNode[];
  const templateSlot = arr.find((n) => n.tag !== "script");
  const templateScripts = arr.filter((n) => n.tag === "script");
  if (!templateSlot) return [donorNode];

  const slotNode = cloneNodeTreeWithFreshKeys(templateSlot);
  const scriptNodes: HtmlNode[] = templateScripts.map((scr) => ({
    ...scr,
    tag: "script",
    class: scr.class || "",
    style: scr.style || "",
    attributes: { ...(scr.attributes || {}) },
    children: [],
    _key: makeNodeKey("script"),
  }));

  return [slotNode, ...scriptNodes];
}

type ComponentPresetHandler = (
  node: HtmlNode,
  box: WireframeBox,
  activeChildKeys?: Set<string>,
) => HtmlNode[];

const COMPONENT_PRESET_REGISTRY: Partial<
  Record<ComponentPreset, ComponentPresetHandler>
> = {
  "menu-horisontal-active-point": (node, _box, activeChildKeys) =>
    buildMenuActivePointNodes(node, activeChildKeys),
  burger: (node, _box, activeChildKeys) =>
    buildWrapperTemplateMenuNodes(burgerJson, node, activeChildKeys),
  "header-menu": (node, _box, activeChildKeys) =>
    buildWrapperTemplateMenuNodes(headerMenuJson, node, activeChildKeys),
  "search-f": (node) => buildSearchPresetNodes(searchFJson, node),
  "search-small": (node) => buildSearchPresetNodes(searchSmallJson, node),
};

export function applyComponentPresetToNode(
  node: HtmlNode,
  box: WireframeBox,
  activeChildKeys?: Set<string>,
): HtmlNode[] {
  const preset = box.componentPreset;
  if (!preset || preset === "none") return [node];
  const handler = COMPONENT_PRESET_REGISTRY[preset];
  if (!handler) return [node];
  return handler(node, box, activeChildKeys);
}
