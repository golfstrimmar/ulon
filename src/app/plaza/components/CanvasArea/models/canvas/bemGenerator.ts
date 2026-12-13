import type { HtmlNode } from "@/types/HtmlNode";
import { generateNodeKey } from "@/store/htmlTree";
import { getNodeKey, findNodeInTree } from "./treeUtils";

const IGNORED_SVG_TAGS = new Set([
  "i",
  "svg",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "g",
  "defs",
  "clippath",
  "mask",
  "pattern",
  "lineargradient",
  "radialgradient",
  "stop",
  "text",
  "tspan",
  "use",
  "symbol",
  "marker",
  "animate",
  "animatetransform",
  "fegaussianblur",
  "femerge",
  "femergenode",
  "fecolormatrix",
  "fecomposite",
  "feblend",
  "feoffset",
  "fedropshadow",
]);

export function isSyntheticNodeClass(cls: string): boolean {
  const c = cls.trim();
  return (
    /^node-[a-z0-9_]*\d{10,}[a-z0-9_-]*$/i.test(c) ||
    /^img-box(?:--\d+)?$/i.test(c) ||
    /^el-[a-z0-9]+(?:--\d+)?$/i.test(c)
  );
}

const UTILITY_EXACT_CLASSES = new Set([
  "container",
  "is",
  "svg-wrapper",
  "flex",
  "inline-flex",
  "grid",
  "inline-grid",
  "block",
  "inline-block",
  "inline",
  "hidden",
  "relative",
  "absolute",
  "fixed",
  "sticky",
  "static",
  "truncate",
  "rounded",
  "shadow",
  "border",
  "mx-auto",
]);

const UTILITY_PREFIXES = [
  "font-",
  "text-",
  "bg-",
  "border-",
  "p-",
  "px-",
  "py-",
  "pt-",
  "pr-",
  "pb-",
  "pl-",
  "m-",
  "mx-",
  "my-",
  "mt-",
  "mr-",
  "mb-",
  "ml-",
  "w-",
  "h-",
  "min-w-",
  "max-w-",
  "min-h-",
  "max-h-",
  "size-",
  "flex",
  "grid",
  "items-",
  "justify-",
  "content-",
  "self-",
  "place-",
  "gap-",
  "space-",
  "rounded-",
  "shadow-",
  "overflow-",
  "z-",
  "opacity-",
  "cursor-",
  "transition",
  "duration-",
  "ease-",
];

function isUtilityOrFontClass(cls: string): boolean {
  if (isSyntheticNodeClass(cls)) return true;
  const lower = cls.toLowerCase();
  if (lower.includes(":") || lower.includes("__")) return true;
  if (UTILITY_EXACT_CLASSES.has(lower)) return true;
  return UTILITY_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

function findExistingSemanticClass(
  classes: string[],
  rootBlockName?: string,
): string | null {
  for (const cls of classes) {
    if (!cls || isUtilityOrFontClass(cls)) continue;
    if (rootBlockName && cls === rootBlockName) continue;
    if (cls.startsWith("section-")) continue;
    return cls;
  }
  return null;
}

const SECTION_WRAPPER_NAMES = [
  "prim",
  "sec",
  "tert",
  "quat",
  "quin",
  "sext",
  "sept",
  "oct",
  "non",
  "dec",
];

const DIV_DEPTH_NAMES = ["inner", "box", "group", "sub"];

const FLEX_GRID_LAYOUT_PROPS = new Set([
  "flex-direction",
  "flex-wrap",
  "flex-flow",
  "justify-content",
  "align-items",
  "align-content",
  "place-items",
  "place-content",
  "gap",
  "row-gap",
  "column-gap",
  "grid-template-columns",
  "grid-template-rows",
  "grid-template-areas",
  "grid-auto-flow",
  "grid-auto-columns",
  "grid-auto-rows",
]);

function splitFlexGridLayoutStyles(style?: string): {
  keptStyle: string;
  layoutStyle: string;
} {
  if (!style || !style.trim() || style.includes("{")) {
    return { keptStyle: style || "", layoutStyle: "" };
  }

  const kept: string[] = [];
  const layout: string[] = [];

  for (const rawDecl of style.split(";")) {
    const trimmed = rawDecl.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx === -1) continue;
    const prop = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const val = trimmed.slice(colonIdx + 1).trim();
    if (!prop || !val) continue;

    const isFlexOrGridDisplay =
      prop === "display" && /^(?:inline-)?(?:flex|grid)$/i.test(val);

    if (isFlexOrGridDisplay || FLEX_GRID_LAYOUT_PROPS.has(prop)) {
      layout.push(`${prop}: ${val}`);
    } else {
      kept.push(`${prop}: ${val}`);
    }
  }

  return {
    keptStyle: kept.length > 0 ? `${kept.join("; ")};` : "",
    layoutStyle: layout.length > 0 ? `${layout.join("; ")};` : "",
  };
}

function mergeStyleStrings(base?: string, extra?: string): string {
  const map = new Map<string, string>();
  for (const raw of [base, extra]) {
    if (!raw || !raw.trim() || raw.includes("{")) continue;
    for (const decl of raw.split(";")) {
      const trimmed = decl.trim();
      if (!trimmed) continue;
      const idx = trimmed.indexOf(":");
      if (idx === -1) continue;
      const prop = trimmed.slice(0, idx).trim().toLowerCase();
      const val = trimmed.slice(idx + 1).trim();
      if (prop && val) map.set(prop, val);
    }
  }
  if (map.size === 0) return base || extra || "";
  return (
    Array.from(map.entries())
      .map(([p, v]) => `${p}: ${v}`)
      .join("; ") + ";"
  );
}

function getNodeClasses(node: HtmlNode): string[] {
  return (node.class || "").trim().split(/\s+/).filter(Boolean);
}

function hasNodeClass(node: HtmlNode, targetClass: string): boolean {
  return getNodeClasses(node).includes(targetClass);
}

function isImageBlockWrapper(node: HtmlNode): boolean {
  if ((node.tag || "div").toLowerCase() !== "div") return false;
  if (!Array.isArray(node.children) || node.children.length === 0) return false;
  return node.children.some((ch) => hasNodeClass(ch, "is"));
}

function getOrdinalWrapperSuffix(index: number): string {
  return SECTION_WRAPPER_NAMES[index] || `part-${index + 1}`;
}

function getDivDepthName(depth: number): string {
  return DIV_DEPTH_NAMES[depth] || `lvl-${depth + 1}`;
}

function resolveBlockAndModifier(node: HtmlNode): {
  blockName: string;
  baseModifier: string;
} {
  const rawClasses = getNodeClasses(node);
  const semanticClass = findExistingSemanticClass(rawClasses);

  if (semanticClass) {
    return { blockName: semanticClass, baseModifier: "" };
  }

  const bemClass = rawClasses.find((cls) => cls.includes("__"));
  if (bemClass) {
    const [blockPart, elemPart = ""] = bemClass.split("__");
    const modMatch = new RegExp(
      `(?:^|-)(${SECTION_WRAPPER_NAMES.join("|")}|part-\\d+)$`,
    ).exec(elemPart);
    if (blockPart) {
      return {
        blockName: blockPart,
        baseModifier: modMatch ? modMatch[1] : "",
      };
    }
  }

  const tag = (node.tag || "div").toLowerCase();
  return {
    blockName: tag !== "div" ? tag : "block",
    baseModifier: "",
  };
}

function isWrapperDiv(node: HtmlNode): boolean {
  const tag = (node.tag || "div").toLowerCase();
  if (tag !== "div") return false;
  if (
    hasNodeClass(node, "container") ||
    hasNodeClass(node, "is") ||
    hasNodeClass(node, "svg-wrapper")
  ) {
    return false;
  }
  return Array.isArray(node.children) && node.children.length > 0;
}

function appendBemClass(
  existingClasses: string[],
  generatedClass: string,
): string {
  const baseClasses = generatedClass
    ? existingClasses.filter((cls) => !isSyntheticNodeClass(cls))
    : existingClasses;
  if (!generatedClass) return baseClasses.join(" ");
  const updated = new Set(baseClasses);
  updated.add(generatedClass);
  return Array.from(updated).join(" ");
}

function joinBemParts(...parts: (string | undefined | null)[]): string {
  return parts.filter(Boolean).join("-");
}

function countDivsByDepth(
  nodes: HtmlNode[],
  depth = 0,
  counts: Map<number, number> = new Map(),
): Map<number, number> {
  for (const node of nodes) {
    if (hasNodeClass(node, "is")) continue;

    const tag = (node.tag || "div").toLowerCase();
    if (IGNORED_SVG_TAGS.has(tag) || tag === "li") continue;

    let nextDepth = depth;
    if (tag === "div") {
      if (hasNodeClass(node, "svg-wrapper")) continue;
      if (!hasNodeClass(node, "container")) {
        const hasNamed = Boolean(
          findExistingSemanticClass(getNodeClasses(node)),
        );
        if (!hasNamed) {
          counts.set(depth, (counts.get(depth) || 0) + 1);
          nextDepth = depth + 1;
        }
      }
    }

    if (Array.isArray(node.children)) {
      countDivsByDepth(node.children, nextDepth, counts);
    }
  }
  return counts;
}

function promoteBoldTextForBem(node: HtmlNode): HtmlNode {
  const rawTag = (node.tag || "").trim().toLowerCase();
  if (/^h[1-6]$/.test(rawTag)) return node;

  const hasChildren = Array.isArray(node.children) && node.children.length > 0;
  if (hasChildren) return node;
  if (rawTag !== "" && rawTag !== "p" && rawTag !== "span") return node;

  let weight = 400;
  if (node.style) {
    const wm = /font-weight\s*:\s*([^;]+)/i.exec(node.style);
    if (wm) {
      const v = wm[1].trim().toLowerCase();
      if (v === "bold" || v === "bolder") weight = 700;
      else if (v === "medium") weight = 500;
      else {
        const n = parseFloat(v);
        if (!isNaN(n)) weight = n;
      }
    }
  }
  if (weight < 500 && node.class) {
    for (const t of node.class.toLowerCase().split(/\s+/)) {
      if (t === "font-black") weight = 900;
      else if (t === "font-extrabold") weight = 800;
      else if (t === "font-bold") weight = 700;
      else if (t === "font-semibold") weight = 600;
      else if (t === "font-medium") weight = 500;
      else {
        const m = /(?:^|-)([5-9]00)(?:-|$)/.exec(t);
        if (m) weight = parseInt(m[1], 10);
      }
    }
  }

  if (weight < 500) return node;

  let fontSize = 16;
  if (node.style) {
    const sm = /font-size\s*:\s*([\d.]+)\s*px/i.exec(node.style);
    if (sm) {
      const n = parseFloat(sm[1]);
      if (!isNaN(n) && n > 0) fontSize = n;
    }
  } else if (node.class) {
    for (const t of node.class.toLowerCase().split(/\s+/)) {
      if (!t.startsWith("font-") && !t.startsWith("text-")) continue;
      for (const p of t.split("-")) {
        if (/^\d{2}$/.test(p)) {
          const n = parseInt(p, 10);
          if (n >= 10 && n <= 96) fontSize = n;
        }
      }
    }
  }

  const nextTag =
    fontSize >= 32
      ? "h2"
      : fontSize >= 24
        ? "h3"
        : fontSize >= 20
          ? "h4"
          : fontSize >= 17
            ? "h5"
            : "h6";

  return { ...node, tag: nextTag };
}

function ensureSectionContainerAndWrap(
  sectionNode: HtmlNode,
  rootBlockName: string,
): HtmlNode {
  const wrapClass = `${rootBlockName}__wrap`;

  const { keptStyle: sectionKeptStyle, layoutStyle: sectionLayoutStyle } =
    splitFlexGridLayoutStyles(sectionNode.style);

  const originalChildren = Array.isArray(sectionNode.children)
    ? sectionNode.children
    : [];

  const bgIsNodes = originalChildren.filter((c) => hasNodeClass(c, "is"));
  const contentNodes = originalChildren.filter((c) => !hasNodeClass(c, "is"));

  const existingContainer = contentNodes.find(
    (c) =>
      (c.tag || "div").toLowerCase() === "div" && hasNodeClass(c, "container"),
  );

  let containerKeptStyle = "";
  let containerLayoutStyle = "";
  let innerContent: HtmlNode[];

  if (existingContainer) {
    const splitC = splitFlexGridLayoutStyles(existingContainer.style);
    containerKeptStyle = splitC.keptStyle;
    containerLayoutStyle = splitC.layoutStyle;

    const straySiblings = contentNodes.filter((c) => c !== existingContainer);
    innerContent = [
      ...(Array.isArray(existingContainer.children)
        ? existingContainer.children
        : []),
      ...straySiblings,
    ];
  } else {
    innerContent = contentNodes;
  }

  const movedLayoutStyle = mergeStyleStrings(
    sectionLayoutStyle,
    containerLayoutStyle,
  );

  const isExplicitWrapNode = (n: HtmlNode) =>
    (n.tag || "div").toLowerCase() === "div" &&
    getNodeClasses(n).some(
      (cls) => cls === wrapClass || cls.endsWith("__wrap"),
    );

  const isPromotablePlainDiv = (n: HtmlNode) => {
    if ((n.tag || "div").toLowerCase() !== "div") return false;
    if (
      hasNodeClass(n, "container") ||
      hasNodeClass(n, "is") ||
      hasNodeClass(n, "svg-wrapper") ||
      isImageBlockWrapper(n)
    ) {
      return false;
    }
    return !getNodeClasses(n).some((cls) => !isUtilityOrFontClass(cls));
  };

  const innerIsNodes = innerContent.filter((c) => hasNodeClass(c, "is"));
  const nonIsInner = innerContent.filter((c) => !hasNodeClass(c, "is"));

  let finalContainerChildren: HtmlNode[];

  if (nonIsInner.length === 1 && isExplicitWrapNode(nonIsInner[0])) {
    const existingWrap = nonIsInner[0];
    const nextStyle = mergeStyleStrings(movedLayoutStyle, existingWrap.style);
    finalContainerChildren = [
      ...innerIsNodes,
      {
        ...existingWrap,
        class: appendBemClass(getNodeClasses(existingWrap), wrapClass),
        ...(nextStyle ? { style: nextStyle } : {}),
      },
    ];
  } else if (nonIsInner.length === 1 && isPromotablePlainDiv(nonIsInner[0])) {
    const plainDiv = nonIsInner[0];
    const nextStyle = mergeStyleStrings(movedLayoutStyle, plainDiv.style);
    finalContainerChildren = [
      ...innerIsNodes,
      {
        ...plainDiv,
        class: appendBemClass(getNodeClasses(plainDiv), wrapClass),
        ...(nextStyle ? { style: nextStyle } : {}),
      },
    ];
  } else {
    const wrapNode: HtmlNode = {
      tag: "div",
      text: "",
      class: wrapClass,
      style: movedLayoutStyle || "",
      children: nonIsInner,
      _key: generateNodeKey(),
    };
    finalContainerChildren = [...innerIsNodes, wrapNode];
  }

  const containerNode: HtmlNode = existingContainer
    ? {
        ...existingContainer,
        style: containerKeptStyle || "",
        children: finalContainerChildren,
      }
    : {
        tag: "div",
        text: "",
        class: "container",
        style: "",
        children: finalContainerChildren,
        _key: generateNodeKey(),
      };

  return {
    ...sectionNode,
    style: sectionKeptStyle || "",
    children: [...bgIsNodes, containerNode],
  };
}

export function applyBemClassesToSection(
  tree: HtmlNode[],
  targetKey?: string | null,
  options?: { forceSectionStructure?: boolean },
): HtmlNode[] {
  if (!tree || tree.length === 0) return tree;

  let rootNode: HtmlNode | null = targetKey
    ? findNodeInTree(tree, targetKey)
    : null;
  if (!rootNode) rootNode = tree[0];
  if (!rootNode) return tree;

  const rootKey = getNodeKey(rootNode);
  const { blockName: rootBlockName, baseModifier } =
    resolveBlockAndModifier(rootNode);

  function processScopeElements(
    nodes: HtmlNode[],
    modifier: string,
    initialScopePrefix = "",
    inListItem = false,
  ): HtmlNode[] {
    const totalByDepth = countDivsByDepth(nodes, 0);
    const seenByDepth = new Map<number, number>();
    const mod = modifier ? `-${modifier}` : "";

    function walkElement(
      rawNode: HtmlNode,
      divDepth: number,
      scopePrefix: string,
      inlineContext: "" | "title" | "p" | "button" | "link",
    ): HtmlNode {
      if (hasNodeClass(rawNode, "is")) return rawNode;

      const node =
        inlineContext === "p" ||
        inlineContext === "button" ||
        inlineContext === "link"
          ? rawNode
          : promoteBoldTextForBem(rawNode);

      const tag = (node.tag || "div").toLowerCase();
      const existingClasses = getNodeClasses(node);
      const isSvgWrapper = existingClasses.includes("svg-wrapper");

      if (!isSvgWrapper && IGNORED_SVG_TAGS.has(tag)) {
        return node;
      }

      const existingSemantic = findExistingSemanticClass(
        existingClasses,
        rootBlockName,
      );
      const alreadyHasBem = existingClasses.some((cls) =>
        cls.startsWith(`${rootBlockName}__`),
      );

      let generatedClass = "";
      let nextDivDepth = divDepth;
      let nextScopePrefix = scopePrefix;
      let nextInlineContext = inlineContext;

      if (existingSemantic && !isSvgWrapper) {
        if (!alreadyHasBem) {
          generatedClass = `${rootBlockName}__${existingSemantic}`;
        }
        nextScopePrefix = existingSemantic;
        if (tag === "a") nextInlineContext = "link";
        else if (/^h[1-6]$/.test(tag)) nextInlineContext = "title";
        else if (tag === "p") nextInlineContext = "p";
        else if (tag === "button") nextInlineContext = "button";
        else nextInlineContext = "";

        if (tag === "li") {
          return {
            ...node,
            class: appendBemClass(existingClasses, generatedClass),
            children: Array.isArray(node.children)
              ? processScopeElements(
                  node.children,
                  modifier,
                  existingSemantic,
                  true,
                )
              : node.children,
          };
        }
      } else if (isSvgWrapper) {
        generatedClass =
          inlineContext === "link"
            ? `${rootBlockName}__${joinBemParts(scopePrefix, "link-svg-wrapper")}${mod}`
            : `${rootBlockName}__${joinBemParts(scopePrefix, "svg")}${mod}`;
      } else if (tag === "nav") {
        generatedClass = `${rootBlockName}__${joinBemParts(scopePrefix, "nav")}${mod}`;
        nextScopePrefix = joinBemParts(scopePrefix, "nav");
        nextInlineContext = "";
      } else if (tag === "ul") {
        generatedClass = `${rootBlockName}__${joinBemParts(scopePrefix, "items")}${mod}`;
        nextInlineContext = "";
      } else if (tag === "li") {
        const liScope = scopePrefix
          ? joinBemParts(scopePrefix, "item")
          : "item";
        generatedClass = `${rootBlockName}__${liScope}${mod}`;
        return {
          ...node,
          class: appendBemClass(existingClasses, generatedClass),
          children: Array.isArray(node.children)
            ? processScopeElements(node.children, modifier, liScope, true)
            : node.children,
        };
      } else if (tag === "a") {
        generatedClass = `${rootBlockName}__${joinBemParts(scopePrefix, "link")}${mod}`;
        nextInlineContext = "link";
      } else if (inlineContext && tag !== "div") {
        generatedClass = `${rootBlockName}__${joinBemParts(scopePrefix, inlineContext, tag)}${mod}`;
      } else if (tag === "p") {
        generatedClass = `${rootBlockName}__${joinBemParts(scopePrefix, "p")}${mod}`;
        nextInlineContext = "p";
      } else if (tag === "span") {
        generatedClass = `${rootBlockName}__${joinBemParts(scopePrefix, "span")}${mod}`;
      } else if (/^h[1-6]$/.test(tag)) {
        generatedClass = `${rootBlockName}__${joinBemParts(scopePrefix, `title_${tag}`)}${mod}`;
        nextInlineContext = "title";
      } else if (tag === "button") {
        generatedClass = `${rootBlockName}__${joinBemParts(scopePrefix, "button")}${mod}`;
        nextInlineContext = "button";
      } else if (tag === "img") {
        generatedClass = `${rootBlockName}__${joinBemParts(scopePrefix, "img")}${mod}`;
      } else if (tag === "div" && !existingClasses.includes("container")) {
        const currentIdx = (seenByDepth.get(divDepth) || 0) + 1;
        seenByDepth.set(divDepth, currentIdx);
        nextDivDepth = divDepth + 1;

        const totalAtDepth = totalByDepth.get(divDepth) || 1;
        const depthName = getDivDepthName(divDepth);
        const indexPart = totalAtDepth > 1 ? `-${currentIdx}` : "";
        const divName = `${depthName}${indexPart}`;

        const divElementName = inListItem
          ? joinBemParts(scopePrefix || "item", divName)
          : divName;

        nextScopePrefix = inListItem
          ? divDepth === 0
            ? scopePrefix || "item"
            : divElementName
          : divName;

        if (!alreadyHasBem) {
          generatedClass = `${rootBlockName}__${divElementName}${mod}`;
        }
      }

      return {
        ...node,
        class: appendBemClass(existingClasses, generatedClass),
        children: Array.isArray(node.children)
          ? node.children.map((c) =>
              walkElement(c, nextDivDepth, nextScopePrefix, nextInlineContext),
            )
          : node.children,
      };
    }

    return nodes.map((n) => walkElement(n, 0, initialScopePrefix, ""));
  }

  function processSingleNonWrapper(node: HtmlNode, modifier: string): HtmlNode {
    return processScopeElements([node], modifier)[0];
  }

  function processBlocksLevel(children: HtmlNode[]): HtmlNode[] {
    let blockIndex = 0;

    return children.map((child) => {
      if (hasNodeClass(child, "is")) return child;

      const existingClasses = getNodeClasses(child);
      const existingSemantic = findExistingSemanticClass(
        existingClasses,
        rootBlockName,
      );

      if (existingSemantic) {
        const alreadyHasBem = existingClasses.some((cls) =>
          cls.startsWith(`${rootBlockName}__`),
        );
        const bemClass = alreadyHasBem
          ? ""
          : `${rootBlockName}__${existingSemantic}`;

        if (isWrapperDiv(child)) {
          return {
            ...child,
            class: appendBemClass(existingClasses, bemClass),
            children: Array.isArray(child.children)
              ? processScopeElements(child.children, "", existingSemantic)
              : child.children,
          };
        }

        return processSingleNonWrapper(child, "");
      }

      if (isWrapperDiv(child)) {
        const suffix = getOrdinalWrapperSuffix(blockIndex++);
        const wrapperClass = `${rootBlockName}__${suffix}`;

        return {
          ...child,
          class: appendBemClass(existingClasses, wrapperClass),
          children: Array.isArray(child.children)
            ? processScopeElements(child.children, suffix)
            : child.children,
        };
      }

      return processSingleNonWrapper(child, "");
    });
  }

  function processLayoutScope(children: HtmlNode[]): HtmlNode[] {
    const wrapClass = `${rootBlockName}__wrap`;
    const explicitWrap = children.find(
      (c) =>
        (c.tag || "div").toLowerCase() === "div" &&
        getNodeClasses(c).some(
          (cls) => cls === wrapClass || cls.endsWith("__wrap"),
        ),
    );

    if (explicitWrap) {
      const explicitWrapKey = getNodeKey(explicitWrap);
      return children.map((child) => {
        if (hasNodeClass(child, "is")) return child;
        if (getNodeKey(child) === explicitWrapKey) {
          const wrapChildren = Array.isArray(child.children)
            ? child.children
            : [];
          const hasInnerWrappers = wrapChildren.some(isWrapperDiv);
          return {
            ...child,
            class: appendBemClass(getNodeClasses(child), wrapClass),
            children: hasInnerWrappers
              ? processBlocksLevel(wrapChildren)
              : processScopeElements(wrapChildren, ""),
          };
        }
        return processSingleNonWrapper(child, "");
      });
    }

    const topWrapperDivs = children.filter(isWrapperDiv);

    if (topWrapperDivs.length === 1) {
      const singleDiv = topWrapperDivs[0];
      const hasSemantic = Boolean(
        findExistingSemanticClass(getNodeClasses(singleDiv), rootBlockName),
      );
      const innerWrapperDivs = (
        Array.isArray(singleDiv.children) ? singleDiv.children : []
      ).filter(isWrapperDiv);

      if (!hasSemantic && innerWrapperDivs.length >= 2) {
        const singleDivKey = getNodeKey(singleDiv);

        return children.map((child) => {
          if (hasNodeClass(child, "is")) return child;

          if (getNodeKey(child) === singleDivKey) {
            return {
              ...child,
              class: appendBemClass(
                getNodeClasses(child),
                `${rootBlockName}__wrap`,
              ),
              children: processBlocksLevel(
                Array.isArray(child.children) ? child.children : [],
              ),
            };
          }
          return processSingleNonWrapper(child, "");
        });
      }
    }

    if (topWrapperDivs.length >= 1) {
      return processBlocksLevel(children);
    }

    return processScopeElements(children, "");
  }

  function processSectionChildren(children: HtmlNode[]): HtmlNode[] {
    const containerNode = children.find((child) => {
      if (hasNodeClass(child, "is")) return false;
      if ((child.tag || "div").toLowerCase() !== "div") return false;
      return hasNodeClass(child, "container");
    });

    if (containerNode) {
      const containerKey = getNodeKey(containerNode);
      return children.map((child) => {
        if (hasNodeClass(child, "is")) return child;
        if (getNodeKey(child) === containerKey) {
          return {
            ...child,
            children: Array.isArray(child.children)
              ? processLayoutScope(child.children)
              : child.children,
          };
        }
        return processSingleNonWrapper(child, "");
      });
    }

    return processLayoutScope(children);
  }

  function updateTree(list: HtmlNode[]): HtmlNode[] {
    return list.map((item) => {
      if (getNodeKey(item) === rootKey) {
        if (hasNodeClass(item, "is")) return item;

        const rootTag = (item.tag || "").toLowerCase();
        const isSectionLike =
          Boolean(options?.forceSectionStructure) ||
          rootTag === "section" ||
          rootTag === "header" ||
          rootTag === "footer";

        const normalizedRoot =
          !baseModifier && isSectionLike
            ? ensureSectionContainerAndWrap(item, rootBlockName)
            : item;

        const rootExisting = getNodeClasses(normalizedRoot);
        const isBareNav =
          (normalizedRoot.tag || "").toLowerCase() === "nav" &&
          !rootExisting.some(
            (c) => !isUtilityOrFontClass(c) && !c.includes("__"),
          );
        const nextRootClass = isBareNav
          ? appendBemClass(rootExisting, rootBlockName)
          : normalizedRoot.class;

        return {
          ...normalizedRoot,
          class: nextRootClass,
          children: Array.isArray(normalizedRoot.children)
            ? baseModifier
              ? processScopeElements(normalizedRoot.children, baseModifier)
              : processSectionChildren(normalizedRoot.children)
            : normalizedRoot.children,
        };
      }
      if (Array.isArray(item.children)) {
        return {
          ...item,
          children: updateTree(item.children),
        };
      }
      return item;
    });
  }

  return updateTree(tree);
}
