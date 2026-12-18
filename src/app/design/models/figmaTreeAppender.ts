import {
  getHtmlJson,
  saveHtmlJson,
  getAllHtmlJson,
  getGlobalScss,
  saveGlobalScss,
} from "@/store/htmlStorage";
import {
  getColorVariables,
  embedColorVariablesIntoScss,
} from "@/store/figmaColorStorage";
import { updateClassInGlobalScss } from "@/lib/scssCompiler";
import { generateNodeKey } from "@/store/htmlTree";
import type { HtmlNode } from "@/types/HtmlNode";
import {
  parseCssDeclarations,
  formatCssDeclarations,
  computeCssPropertiesDiff,
  splitStylesIntoFontAndElement,
} from "../utils/figmaCssUtils";
import type { FigmaHtmlNode } from "./figmaTextNode.model";

const DEFAULT_TREE_ID = "plaza_tree";

const RESETTABLE_VISUAL_DEFAULTS: Record<string, string> = {
  border: "none",
  "border-top": "none",
  "border-right": "none",
  "border-bottom": "none",
  "border-left": "none",
  "border-radius": "0",
  "box-shadow": "none",
  "background-color": "transparent",
};

interface ScssClassIndex {
  basePropsByClass: Map<string, Map<string, string>>;
  modifiersByBase: Map<string, Map<string, Map<string, string>>>;
  maxModNumberByBase: Map<string, number>;
}

function purgeEmptyRules(scss: string): string {
  if (!scss) return "";
  return scss
    .replace(/(?:^|\n)[ \t]*\.[a-zA-Z0-9_-]+\s*\{\s*\}/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Индексирует все верхнеуровневые `.class { ... }` правила из `scss` за один линейный проход,
 * исключая повторное сканирование регулярными выражениями на каждый узел.
 */
function buildScssClassIndex(scss: string): ScssClassIndex {
  const basePropsByClass = new Map<string, Map<string, string>>();
  const modifiersByBase = new Map<string, Map<string, Map<string, string>>>();
  const maxModNumberByBase = new Map<string, number>();

  if (!scss || !scss.trim()) {
    return { basePropsByClass, modifiersByBase, maxModNumberByBase };
  }

  let depth = 0;
  let blockStart = 0;
  let openBraceIdx = -1;
  let inSingle = false;
  let inDouble = false;
  let inBlockComment = false;
  let inLineComment = false;

  for (let i = 0; i < scss.length; i++) {
    const ch = scss[i];
    const next = scss[i + 1];

    if (inLineComment) {
      if (ch === "\n") inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (inSingle) {
      if (ch === "\\" && next) i++;
      else if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === "\\" && next) i++;
      else if (ch === '"') inDouble = false;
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
      if (depth === 0) openBraceIdx = i;
      depth++;
    } else if (ch === "}") {
      depth = Math.max(0, depth - 1);
      if (depth === 0 && openBraceIdx !== -1) {
        const selector = scss
          .slice(blockStart, openBraceIdx)
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .trim();
        const body = scss.slice(openBraceIdx + 1, i);
        blockStart = i + 1;
        openBraceIdx = -1;

        const clsMatch = selector.match(/^\.([a-zA-Z0-9_-]+)$/);
        if (!clsMatch) continue;

        const clsName = clsMatch[1];
        const parsedProps = parseCssDeclarations(body);
        basePropsByClass.set(clsName, parsedProps);

        const modIdx = clsName.indexOf("--");
        if (modIdx > 0) {
          const baseCls = clsName.slice(0, modIdx);
          const suffix = clsName.slice(modIdx + 2);
          let modMap = modifiersByBase.get(baseCls);
          if (!modMap) {
            modMap = new Map();
            modifiersByBase.set(baseCls, modMap);
          }
          modMap.set(clsName, parsedProps);

          const num = parseInt(suffix, 10);
          if (!isNaN(num)) {
            const prevMax = maxModNumberByBase.get(baseCls) ?? 1;
            if (num > prevMax) maxModNumberByBase.set(baseCls, num);
          }
        }
      }
    }
  }

  return { basePropsByClass, modifiersByBase, maxModNumberByBase };
}

function arePropertyMapsEqual(
  a: Map<string, string>,
  b: Map<string, string>,
): boolean {
  if (a.size !== b.size) return false;
  for (const [k, v] of a.entries()) {
    const bv = b.get(k);
    if (
      bv === undefined ||
      bv.trim().toLowerCase() !== v.trim().toLowerCase()
    ) {
      return false;
    }
  }
  return true;
}

function registerClassProps(
  primaryCls: string,
  targetProps: Map<string, string>,
  classNames: string[],
  classStylesMap: Map<string, string>,
  scssIndex: ScssClassIndex,
) {
  if (targetProps.size === 0) return;

  const baseProps = scssIndex.basePropsByClass.get(primaryCls);

  if (!baseProps || baseProps.size === 0) {
    classStylesMap.set(primaryCls, formatCssDeclarations(targetProps));
    scssIndex.basePropsByClass.set(primaryCls, new Map(targetProps));
    return;
  }

  if (primaryCls === "is") return;

  const diff = computeCssPropertiesDiff(baseProps, targetProps);
  for (const baseProp of baseProps.keys()) {
    if (!targetProps.has(baseProp) && RESETTABLE_VISUAL_DEFAULTS[baseProp]) {
      diff.set(baseProp, RESETTABLE_VISUAL_DEFAULTS[baseProp]);
    }
  }

  if (diff.size === 0) return;

  let modMap = scssIndex.modifiersByBase.get(primaryCls);
  if (modMap) {
    for (const [modName, modProps] of modMap.entries()) {
      if (arePropertyMapsEqual(modProps, diff)) {
        if (!classNames.includes(modName)) {
          classNames.push(modName);
        }
        return;
      }
    }
  } else {
    modMap = new Map();
    scssIndex.modifiersByBase.set(primaryCls, modMap);
  }

  const nextNum = (scssIndex.maxModNumberByBase.get(primaryCls) ?? 1) + 1;
  scssIndex.maxModNumberByBase.set(primaryCls, nextNum);

  const newModClass = `${primaryCls}--${nextNum}`;
  classStylesMap.set(newModClass, formatCssDeclarations(diff));
  modMap.set(newModClass, diff);
  classNames.push(newModClass);
}

function deriveElementClassName(node: FigmaHtmlNode, suffix = "box"): string {
  const rawName = String(node._figma?.name || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const isTextSlug =
    rawName.includes("--") ||
    rawName.length > 24 ||
    (/\d/.test(rawName) && rawName.includes("-"));
  if (rawName && !/^\d/.test(rawName) && !isTextSlug) {
    return rawName;
  }
  const tag = (node.tag || "").toLowerCase();
  if (tag === "button") return "el-btn";
  return tag ? `el-${tag}` : `el-${suffix}`;
}

function extractAndStripNodeStyles(
  node: FigmaHtmlNode,
  classStylesMap: Map<string, string>,
  scssIndex: ScssClassIndex,
): FigmaHtmlNode {
  let nextClass = (node.class || "").trim();
  const rawStyle = (node.style || "").trim();

  if (rawStyle) {
    if (rawStyle.includes("{")) {
      const scssProps = `  ${rawStyle}`;
      const classNames = nextClass
        .split(/\s+/)
        .map((c) => c.trim().replace(/^\./, ""))
        .filter(Boolean);

      if (classNames.length > 0) {
        const primaryCls = classNames[0];
        if (!classStylesMap.has(primaryCls)) {
          classStylesMap.set(primaryCls, scssProps);
        }
      }
    } else {
      const currentProps = parseCssDeclarations(rawStyle);

      if (currentProps.size > 0) {
        const classNames = nextClass
          .split(/\s+/)
          .map((c) => c.trim().replace(/^\./, ""))
          .filter(Boolean);

        let primaryCls = classNames.length > 0 ? classNames[0] : "";
        if (!primaryCls) {
          primaryCls = deriveElementClassName(node);
          classNames.push(primaryCls);
        }

        const isAutoFontBase =
          /^font-(?:[a-z0-9_-]+-)?\d+-\d+$/i.test(primaryCls) ||
          (primaryCls.startsWith("font-") && currentProps.has("font-size"));
        if (isAutoFontBase) {
          const { fontProps, elementProps } =
            splitStylesIntoFontAndElement(currentProps);
          const hasBlockDecor =
            elementProps.has("background") ||
            elementProps.has("background-color") ||
            elementProps.has("border") ||
            elementProps.has("border-radius") ||
            elementProps.has("box-shadow");

          if (hasBlockDecor) {
            registerClassProps(
              primaryCls,
              fontProps,
              classNames,
              classStylesMap,
              scssIndex,
            );
            const elemCls = deriveElementClassName(node, "card");
            if (!classNames.includes(elemCls)) classNames.push(elemCls);
            registerClassProps(
              elemCls,
              elementProps,
              classNames,
              classStylesMap,
              scssIndex,
            );
          } else {
            registerClassProps(
              primaryCls,
              currentProps,
              classNames,
              classStylesMap,
              scssIndex,
            );
          }
        } else {
          registerClassProps(
            primaryCls,
            currentProps,
            classNames,
            classStylesMap,
            scssIndex,
          );
        }

        nextClass = classNames.join(" ");
      }
    }
  }

  const nextChildren = Array.isArray(node.children)
    ? node.children.map((child) =>
        extractAndStripNodeStyles(child, classStylesMap, scssIndex),
      )
    : node.children;

  const cleaned: FigmaHtmlNode = {
    ...node,
    class: nextClass,
    style: "",
    children: nextChildren,
  };

  return cleaned;
}

function collectExistingTreeKeys(nodes: HtmlNode[], seen: Set<string>): void {
  for (const node of nodes) {
    if (node._key) seen.add(node._key);
    if (Array.isArray(node.children)) {
      collectExistingTreeKeys(node.children, seen);
    }
  }
}

function ensureUniqueKeys(nodes: HtmlNode[], seen: Set<string>): HtmlNode[] {
  return nodes.map((node) => {
    let nextKey = node._key;
    if (!nextKey || seen.has(nextKey)) {
      nextKey = generateNodeKey();
    }
    seen.add(nextKey);
    return {
      ...node,
      _key: nextKey,
      children: Array.isArray(node.children)
        ? ensureUniqueKeys(node.children, seen)
        : node.children,
    };
  });
}

export async function appendNodesToTree(
  newNodes: HtmlNode | HtmlNode[],
): Promise<HtmlNode[]> {
  const rawNodesToAdd = Array.isArray(newNodes) ? newNodes : [newNodes];
  if (rawNodesToAdd.length === 0) return [];

  const [rawScss, colorVars] = await Promise.all([
    getGlobalScss().catch(() => ""),
    getColorVariables().catch(() => []),
  ]);

  let currentScss = rawScss || "";
  if (Array.isArray(colorVars) && colorVars.length > 0) {
    currentScss = embedColorVariablesIntoScss(currentScss, colorVars);
  }

  currentScss = purgeEmptyRules(currentScss);

  const scssIndex = buildScssClassIndex(currentScss);
  const classStylesMap = new Map<string, string>();

  const strippedNodes = rawNodesToAdd.map((node) =>
    extractAndStripNodeStyles(node as FigmaHtmlNode, classStylesMap, scssIndex),
  );

  let currentTree = await getHtmlJson(DEFAULT_TREE_ID);
  let targetId = DEFAULT_TREE_ID;

  if (!currentTree) {
    const allTrees = await getAllHtmlJson();
    if (allTrees.length > 0) {
      targetId = allTrees[0].id;
      currentTree = allTrees[0].root;
    }
  }

  const existingKeys = new Set<string>();
  if (currentTree) {
    collectExistingTreeKeys(
      Array.isArray(currentTree) ? currentTree : [currentTree],
      existingKeys,
    );
  }
  const nodesToAdd = ensureUniqueKeys(strippedNodes, existingKeys);

  let nextTree: HtmlNode[];

  if (!currentTree) {
    nextTree = nodesToAdd;
  } else if (Array.isArray(currentTree)) {
    nextTree = [...currentTree, ...nodesToAdd];
  } else {
    const existingChildren = Array.isArray(currentTree.children)
      ? currentTree.children
      : [];

    nextTree = [
      {
        ...currentTree,
        children: [...existingChildren, ...nodesToAdd],
      },
    ];
  }

  await saveHtmlJson(targetId, nextTree);

  try {
    if (classStylesMap.size > 0) {
      for (const [cls, scssProps] of classStylesMap.entries()) {
        const fullSnippet = `.${cls} {\n${scssProps}\n}`;
        currentScss = updateClassInGlobalScss(currentScss, cls, fullSnippet);
      }
    }

    currentScss = purgeEmptyRules(currentScss);

    if (currentScss !== (rawScss || "")) {
      await saveGlobalScss(currentScss);

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("plaza-styles-updated", { detail: currentScss }),
        );
      }
    }
  } catch (scssErr) {
    console.error("Ошибка синхронизации SCSS стилей для нод:", scssErr);
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("plaza-tree-updated", { detail: nextTree }),
    );
  }

  return nextTree;
}
