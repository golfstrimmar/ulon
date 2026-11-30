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
import { updateClassInGlobalScss, escapeRegex } from "@/lib/scssCompiler";
import type { HtmlNode } from "@/types/HtmlNode";
import {
  parseCssDeclarations,
  formatCssDeclarations,
  computeCssPropertiesDiff,
  extractClassPropertiesFromScss,
  splitStylesIntoFontAndElement,
} from "../utils/figmaCssUtils";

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

function purgeEmptyRules(scss: string): string {
  if (!scss) return "";
  return scss
    .replace(/(?:^|\n)[ \t]*\.[a-zA-Z0-9_-]+\s*\{\s*\}/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function findExistingModifier(
  primaryCls: string,
  targetDiffFormatted: string,
  classStylesMap: Map<string, string>,
  currentScss: string,
): string | null {
  for (const [k, v] of classStylesMap.entries()) {
    if (
      k.startsWith(`${primaryCls}--`) &&
      v.trim() === targetDiffFormatted.trim()
    ) {
      return k;
    }
  }

  if (currentScss) {
    const escaped = escapeRegex(primaryCls);
    const modRegex = new RegExp(
      `(^|\\n)[ \\t]*\\.${escaped}--([a-zA-Z0-9_-]+)`,
      "g",
    );
    let match: RegExpExecArray | null;
    const checked = new Set<string>();
    const targetProps = parseCssDeclarations(targetDiffFormatted);

    while ((match = modRegex.exec(currentScss)) !== null) {
      const candidateName = `${primaryCls}--${match[2]}`;
      if (checked.has(candidateName)) continue;
      checked.add(candidateName);

      const existingProps = extractClassPropertiesFromScss(
        currentScss,
        candidateName,
      );
      if (existingProps.size === targetProps.size) {
        const diff1 = computeCssPropertiesDiff(existingProps, targetProps);
        const diff2 = computeCssPropertiesDiff(targetProps, existingProps);
        if (diff1.size === 0 && diff2.size === 0) {
          return candidateName;
        }
      }
    }
  }

  return null;
}

function getNextModifierClass(
  primaryCls: string,
  currentScss: string,
  classStylesMap: Map<string, string>,
  occurrenceCounter: Map<string, number>,
): string {
  if (!occurrenceCounter.has(primaryCls)) {
    let maxNum = 1;
    for (const k of classStylesMap.keys()) {
      if (k.startsWith(`${primaryCls}--`)) {
        const suffix = k.slice(`${primaryCls}--`.length);
        const n = parseInt(suffix, 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      }
    }
    if (currentScss) {
      const escaped = escapeRegex(primaryCls);
      const modRegex = new RegExp(`(^|\\n)[ \\t]*\\.${escaped}--(\\d+)`, "g");
      let match: RegExpExecArray | null;
      while ((match = modRegex.exec(currentScss)) !== null) {
        const n = parseInt(match[2], 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      }
    }
    occurrenceCounter.set(primaryCls, maxNum);
  }

  const nextNum = (occurrenceCounter.get(primaryCls) || 1) + 1;
  occurrenceCounter.set(primaryCls, nextNum);
  return `${primaryCls}--${nextNum}`;
}

function registerClassProps(
  primaryCls: string,
  targetProps: Map<string, string>,
  classNames: string[],
  classStylesMap: Map<string, string>,
  classOccurrenceCounter: Map<string, number>,
  currentScss: string,
) {
  if (targetProps.size === 0) return;

  let baseProps: Map<string, string>;
  if (classStylesMap.has(primaryCls)) {
    baseProps = parseCssDeclarations(classStylesMap.get(primaryCls)!);
  } else {
    baseProps = extractClassPropertiesFromScss(currentScss, primaryCls);
  }

  if (baseProps.size === 0) {
    classStylesMap.set(primaryCls, formatCssDeclarations(targetProps));
    return;
  }

  if (primaryCls === "is") return;

  const diff = computeCssPropertiesDiff(baseProps, targetProps);
  for (const [baseProp] of baseProps.entries()) {
    if (!targetProps.has(baseProp) && RESETTABLE_VISUAL_DEFAULTS[baseProp]) {
      diff.set(baseProp, RESETTABLE_VISUAL_DEFAULTS[baseProp]);
    }
  }

  if (diff.size > 0) {
    const diffFormatted = formatCssDeclarations(diff);
    const matchedMod = findExistingModifier(
      primaryCls,
      diffFormatted,
      classStylesMap,
      currentScss,
    );

    if (matchedMod) {
      if (!classNames.includes(matchedMod)) {
        classNames.push(matchedMod);
      }
    } else {
      const newModClass = getNextModifierClass(
        primaryCls,
        currentScss,
        classStylesMap,
        classOccurrenceCounter,
      );
      classStylesMap.set(newModClass, diffFormatted);
      classNames.push(newModClass);
    }
  }
}

function deriveElementClassName(node: HtmlNode, suffix = "box"): string {
  const rawName = String((node as any)._figma?.name || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (rawName && !/^\d/.test(rawName)) {
    return rawName;
  }
  return node.tag ? `el-${node.tag.toLowerCase()}` : `el-${suffix}`;
}

function extractAndStripNodeStyles(
  node: HtmlNode,
  classStylesMap: Map<string, string>,
  classOccurrenceCounter: Map<string, number>,
  currentScss: string,
): HtmlNode {
  let nextClass = (node.class || "").trim();
  let nextStyle = (node.style || "").trim();

  if (nextStyle) {
    if (nextStyle.includes("{")) {
      const scssProps = `  ${nextStyle}`;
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
      nextStyle = "";
    } else {
      const currentProps = parseCssDeclarations(nextStyle);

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

        const isAutoFontBase = /^font-\d+-\d+$/.test(primaryCls);
        if (isAutoFontBase) {
          const { fontProps, elementProps } =
            splitStylesIntoFontAndElement(currentProps);
          const hasBlockDecor =
            elementProps.has("border") ||
            elementProps.has("border-radius") ||
            elementProps.has("box-shadow") ||
            elementProps.has("background-color");

          if (hasBlockDecor) {
            registerClassProps(
              primaryCls,
              fontProps,
              classNames,
              classStylesMap,
              classOccurrenceCounter,
              currentScss,
            );
            const elemCls = deriveElementClassName(node, "card");
            if (!classNames.includes(elemCls)) classNames.push(elemCls);
            registerClassProps(
              elemCls,
              elementProps,
              classNames,
              classStylesMap,
              classOccurrenceCounter,
              currentScss,
            );
          } else {
            registerClassProps(
              primaryCls,
              currentProps,
              classNames,
              classStylesMap,
              classOccurrenceCounter,
              currentScss,
            );
          }
        } else {
          registerClassProps(
            primaryCls,
            currentProps,
            classNames,
            classStylesMap,
            classOccurrenceCounter,
            currentScss,
          );
        }

        nextClass = classNames.join(" ");
      }

      nextStyle = "";
    }
  }

  const nextChildren = Array.isArray(node.children)
    ? node.children.map((child) =>
        extractAndStripNodeStyles(
          child,
          classStylesMap,
          classOccurrenceCounter,
          currentScss,
        ),
      )
    : node.children;

  const cleaned: any = {
    ...node,
    class: nextClass,
    children: nextChildren,
  };
  delete cleaned.style;

  return cleaned as HtmlNode;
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

  const classStylesMap = new Map<string, string>();
  const classOccurrenceCounter = new Map<string, number>();

  const nodesToAdd = rawNodesToAdd.map((node) =>
    extractAndStripNodeStyles(
      node,
      classStylesMap,
      classOccurrenceCounter,
      currentScss,
    ),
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
