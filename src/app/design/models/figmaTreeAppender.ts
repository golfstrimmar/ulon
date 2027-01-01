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
  ensureIsImgLayoutStyle,
  hasIsImgConstruction,
} from "@/lib/isImgWrapperRule";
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

const CYRILLIC_TO_LATIN_MAP: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "yo",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "kh",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
};

const GENERIC_FIGMA_BLOCK_RE =
  /^(?:frame|group|rectangle|ellipse|line|polygon|star|vector|component|instance|slice|text|box|container|auto[-_ ]?layout)[-_ ]?\d*$/i;

const STRUCTURAL_WRAPPER_CLASSES = new Set([
  "container",
  "figma-section-inner",
  "figma-header-inner",
  "figma-footer-inner",
  "figma-band-row",
  "figma-row",
  "figma-col",
  "figma-grid",
  "figma-box",
  "tabs__pane-inner",
  "tabs__pane-body",
  "tabs__content",
  "tabsG__pane-inner",
  "tabsG__pane-body",
  "tabsG__content",
  "cards-grid__row",
  "row-img-left__col",
  "row-img-left__row",
]);

const COMPONENT_BLOCK_CLASSES = new Set([
  "cards-grid",
  "row-img-left",
  "ul-li-ul",
  "tabs",
  "tabsG",
  "accordion",
  "header-menu",
  "menu-horisontal",
  "menu-vertical",
  "soc",
  "carousel-section",
  "gallery-section",
  "contact-form",
  "form-request",
  "shild",
]);

const IGNORED_BLOCK_CLASSES = new Set([
  "container",
  "is",
  "img-box",
  "svg-wrapper",
  "svg-node-wrapper",
  "figma-composed-section",
  "figma-composed-header",
  "figma-composed-footer",
  "figma-btn",
  "figma-list",
  "figma-item",
  "figma-row",
  "figma-col",
  "figma-grid",
  "figma-band-row",
  "figma-box",
  "swiper",
  "swiper-wrapper",
  "swiper-slide",
]);

interface ScssClassIndex {
  basePropsByClass: Map<string, Map<string, string>>;
  modifiersByBase: Map<string, Map<string, Map<string, string>>>;
  rawBodyByClass: Map<string, string>;
  exactBodyByClass: Map<string, string>;
  nestedModifiersByBase: Map<string, Map<string, string>>;
  maxModNumberByBase: Map<string, number>;
}

interface BemWalkContext {
  parentBlock: string | null;
  directParentClass: string | null;
  ancestorOwnerClass: string | null;
  inButton: boolean;
  inLink: boolean;
  roleCountsByBlock: Map<string, Map<string, number>>;
  suppressBem: boolean;
}

function escapeRegExpForScss(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasClassRuleInScss(scss: string, cls: string): boolean {
  if (!scss || !cls) return false;
  const re = new RegExp(`(?:^|[\\s};])\\.${escapeRegExpForScss(cls)}\\s*\\{`);
  return re.test(scss);
}

function purgeEmptyRules(scss: string): string {
  if (!scss) return "";
  return scss
    .replace(
      /(?:^|\n)[ \t]*\.(?![a-zA-Z0-9_-]*__)[a-zA-Z0-9_-]+\s*\{\s*\}/g,
      "",
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeScssBody(body: string): string {
  return body.replace(/\s+/g, " ").trim();
}

function extractNestedRuleBody(
  scssBody: string,
  nestedRegex: RegExp,
): string | null {
  const match = nestedRegex.exec(scssBody);
  if (!match) return null;
  const openIdx = scssBody.indexOf("{", match.index);
  if (openIdx === -1) return null;

  let depth = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = openIdx; i < scssBody.length; i++) {
    const ch = scssBody[i];
    const next = scssBody[i + 1];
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
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        return normalizeScssBody(scssBody.slice(openIdx + 1, i));
      }
    }
  }
  return null;
}

/**
 * Индексирует все верхнеуровневые `.class { ... }` правила из `scss` за один линейный проход,
 * исключая повторное сканирование регулярными выражениями на каждый узел.
 */
function buildScssClassIndex(scss: string): ScssClassIndex {
  const basePropsByClass = new Map<string, Map<string, string>>();
  const modifiersByBase = new Map<string, Map<string, Map<string, string>>>();
  const rawBodyByClass = new Map<string, string>();
  const exactBodyByClass = new Map<string, string>();
  const nestedModifiersByBase = new Map<string, Map<string, string>>();
  const maxModNumberByBase = new Map<string, number>();

  if (!scss || !scss.trim()) {
    return {
      basePropsByClass,
      modifiersByBase,
      rawBodyByClass,
      exactBodyByClass,
      nestedModifiersByBase,
      maxModNumberByBase,
    };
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
        const normBody = normalizeScssBody(body);
        basePropsByClass.set(clsName, parsedProps);
        rawBodyByClass.set(clsName, normBody);
        exactBodyByClass.set(clsName, body.replace(/^\n+|\s+$/g, ""));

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

          let nestedMap = nestedModifiersByBase.get(baseCls);
          if (!nestedMap) {
            nestedMap = new Map();
            nestedModifiersByBase.set(baseCls, nestedMap);
          }
          nestedMap.set(clsName, normBody);

          const num = parseInt(suffix, 10);
          if (!isNaN(num)) {
            const prevMax = maxModNumberByBase.get(baseCls) ?? 1;
            if (num > prevMax) maxModNumberByBase.set(baseCls, num);
          }
        }
      }
    }
  }

  return {
    basePropsByClass,
    modifiersByBase,
    rawBodyByClass,
    exactBodyByClass,
    nestedModifiersByBase,
    maxModNumberByBase,
  };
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

function appendModifierAfterBase(
  classNames: string[],
  baseCls: string,
  modCls: string,
): void {
  if (classNames.includes(modCls)) return;
  const baseIdx = classNames.indexOf(baseCls);
  if (baseIdx !== -1) {
    classNames.splice(baseIdx + 1, 0, modCls);
  } else {
    classNames.push(modCls);
  }
}

function resolveEffectiveClassForChildren(
  classNames: string[],
  baseCls: string | null,
): string | null {
  if (!baseCls) return null;
  const mod = classNames.find((c) => c.startsWith(`${baseCls}--`));
  return mod || baseCls;
}

function ensureBemStubRule(
  bemCls: string,
  classStylesMap: Map<string, string>,
  scssIndex: ScssClassIndex,
) {
  if (!bemCls || !bemCls.includes("__")) return;
  if (!scssIndex.rawBodyByClass.has(bemCls) && !classStylesMap.has(bemCls)) {
    classStylesMap.set(bemCls, "");
    scssIndex.rawBodyByClass.set(bemCls, "");
    scssIndex.exactBodyByClass.set(bemCls, "");
    scssIndex.basePropsByClass.set(bemCls, new Map());
  }
}

function buildContainerOverrideStyle(rawStyle: string): string {
  const mediaIdx = rawStyle.search(/@media\b/i);
  if (mediaIdx === -1) return rawStyle;
  const beforeMedia = rawStyle.slice(0, mediaIdx).trim();
  const hasExplicitPadding =
    /\bpadding(?:-(?:left|right))?\s*:/i.test(beforeMedia);
  if (hasExplicitPadding) return rawStyle;
  const mediaPart = rawStyle.slice(mediaIdx).trim();
  const sep = beforeMedia && !beforeMedia.endsWith(";") ? ";" : "";
  return `${beforeMedia}${sep} padding-left: 0; padding-right: 0; ${mediaPart}`.trim();
}

function registerScopedContainerRule(
  rawStyle: string,
  classStylesMap: Map<string, string>,
  scssIndex: ScssClassIndex,
  directParentClass: string | null,
  ancestorOwnerClass: string | null,
): {
  handled: boolean;
  parentBaseClass?: string;
  parentModifierAdded?: string;
} {
  const normRaw = normalizeScssBody(rawStyle);
  const draftContainer = classStylesMap.get("container");
  const savedContainer = scssIndex.rawBodyByClass.get("container");
  const registeredContainerBody =
    draftContainer !== undefined
      ? normalizeScssBody(draftContainer)
      : savedContainer;

  // Если базового непустого `.container` ещё нет в SCSS — создаём его на верхнем уровне,
  // чтобы `.container` всегда существовал с полным набором свойств и никогда не был пустым.
  if (!registeredContainerBody) {
    const scssProps = `  ${rawStyle}`;
    classStylesMap.set("container", scssProps);
    scssIndex.rawBodyByClass.set("container", normRaw);
    scssIndex.exactBodyByClass.set("container", scssProps);
    return { handled: true };
  }

  // Если ширина и правила совпадают с базовым `.container` — просто переиспользуем его.
  if (registeredContainerBody === normRaw) {
    return { handled: true };
  }

  const baseParent = directParentClass || ancestorOwnerClass;
  if (!baseParent) {
    return { handled: false };
  }

  const useDirectChild = Boolean(directParentClass);
  const nestedHeader = useDirectChild ? "& > .container" : "& .container";
  const nestedRegex = useDirectChild
    ? /&\s*>\s*\.container\s*\{/
    : /&\s+\.container\s*\{/;
  const overrideStyle = buildContainerOverrideStyle(rawStyle);
  const normTarget = normalizeScssBody(overrideStyle);
  const nestedBlock = `  ${nestedHeader} {\n    ${overrideStyle}\n  }`;

  const inspectParent = (cls: string) => {
    const draft = classStylesMap.get(cls);
    const saved = scssIndex.exactBodyByClass.get(cls);
    const currentBody = draft !== undefined ? draft : saved;
    if (currentBody === undefined) {
      return { status: "free" as const, currentBody: "" };
    }
    const existingNested = extractNestedRuleBody(currentBody, nestedRegex);
    if (existingNested === null) {
      return { status: "can-append" as const, currentBody };
    }
    if (existingNested === normTarget) {
      return { status: "same" as const, currentBody };
    }
    return { status: "conflict" as const, currentBody };
  };

  const baseState = inspectParent(baseParent);
  if (baseState.status === "free") {
    classStylesMap.set(baseParent, nestedBlock);
    scssIndex.exactBodyByClass.set(baseParent, nestedBlock);
    scssIndex.rawBodyByClass.set(baseParent, normalizeScssBody(nestedBlock));
    return { handled: true };
  }

  if (baseState.status === "can-append") {
    const cleanBody = baseState.currentBody.replace(/^\n+|\s+$/g, "");
    const mergedBody = cleanBody
      ? `${cleanBody}\n${nestedBlock}`
      : nestedBlock;
    classStylesMap.set(baseParent, mergedBody);
    scssIndex.exactBodyByClass.set(baseParent, mergedBody);
    scssIndex.rawBodyByClass.set(baseParent, normalizeScssBody(mergedBody));
    return { handled: true };
  }

  if (baseState.status === "same") {
    return { handled: true };
  }

  // Конфликт: на `baseParent` уже есть `.container` с другой шириной — вешаем модификатор на родителя,
  // а `class="container"` остаётся абсолютно чистым.
  const rootBase = baseParent.replace(/--\d+$/, "");
  const nextNum = (scssIndex.maxModNumberByBase.get(rootBase) ?? 1) + 1;
  scssIndex.maxModNumberByBase.set(rootBase, nextNum);

  const newParentMod = `${rootBase}--${nextNum}`;
  classStylesMap.set(newParentMod, nestedBlock);
  scssIndex.exactBodyByClass.set(newParentMod, nestedBlock);
  scssIndex.rawBodyByClass.set(newParentMod, normalizeScssBody(nestedBlock));

  return {
    handled: true,
    parentBaseClass: baseParent,
    parentModifierAdded: newParentMod,
  };
}

function registerNestedClassProps(
  primaryCls: string,
  rawStyle: string,
  classNames: string[],
  classStylesMap: Map<string, string>,
  scssIndex: ScssClassIndex,
) {
  const scssProps = `  ${rawStyle}`;
  const normBody = normalizeScssBody(rawStyle);

  if (primaryCls === "is") {
    if (
      !scssIndex.rawBodyByClass.has(primaryCls) &&
      !classStylesMap.has(primaryCls)
    ) {
      classStylesMap.set(primaryCls, scssProps);
      scssIndex.rawBodyByClass.set(primaryCls, normBody);
      scssIndex.exactBodyByClass.set(primaryCls, scssProps);
    }
    return;
  }

  const existingBody = scssIndex.rawBodyByClass.get(primaryCls);
  if (
    (existingBody === undefined || existingBody === "") &&
    !classStylesMap.has(primaryCls)
  ) {
    classStylesMap.set(primaryCls, scssProps);
    scssIndex.rawBodyByClass.set(primaryCls, normBody);
    scssIndex.exactBodyByClass.set(primaryCls, scssProps);
    return;
  }

  if (existingBody === normBody) {
    return;
  }

  let nestedMap = scssIndex.nestedModifiersByBase.get(primaryCls);
  if (nestedMap) {
    for (const [modName, modBody] of nestedMap.entries()) {
      if (modBody === normBody) {
        appendModifierAfterBase(classNames, primaryCls, modName);
        return;
      }
    }
  } else {
    nestedMap = new Map();
    scssIndex.nestedModifiersByBase.set(primaryCls, nestedMap);
  }

  const nextNum = (scssIndex.maxModNumberByBase.get(primaryCls) ?? 1) + 1;
  scssIndex.maxModNumberByBase.set(primaryCls, nextNum);

  const newModClass = `${primaryCls}--${nextNum}`;
  classStylesMap.set(newModClass, scssProps);
  scssIndex.rawBodyByClass.set(newModClass, normBody);
  scssIndex.exactBodyByClass.set(newModClass, scssProps);
  nestedMap.set(newModClass, normBody);
  appendModifierAfterBase(classNames, primaryCls, newModClass);
}

function registerClassProps(
  primaryCls: string,
  targetProps: Map<string, string>,
  classNames: string[],
  classStylesMap: Map<string, string>,
  scssIndex: ScssClassIndex,
) {
  if (targetProps.size === 0) return;

  const isRegistered =
    scssIndex.rawBodyByClass.has(primaryCls) || classStylesMap.has(primaryCls);
  const baseProps = scssIndex.basePropsByClass.get(primaryCls) ?? new Map();

  if (!isRegistered) {
    const formatted = formatCssDeclarations(targetProps);
    classStylesMap.set(primaryCls, formatted);
    scssIndex.basePropsByClass.set(primaryCls, new Map(targetProps));
    scssIndex.rawBodyByClass.set(primaryCls, normalizeScssBody(formatted));
    scssIndex.exactBodyByClass.set(primaryCls, formatted);
    return;
  }

  if (primaryCls === "is") return;

  const diff = computeCssPropertiesDiff(baseProps, targetProps);
  for (const baseProp of baseProps.keys()) {
    if (baseProp === "background" && !targetProps.has("background")) {
      if (targetProps.has("background-color")) {
        diff.set("background-image", "none");
      } else {
        diff.set("background", "transparent");
      }
      continue;
    }
    if (
      baseProp === "background-color" &&
      !targetProps.has("background-color") &&
      targetProps.has("background")
    ) {
      continue;
    }
    if (!targetProps.has(baseProp) && RESETTABLE_VISUAL_DEFAULTS[baseProp]) {
      diff.set(baseProp, RESETTABLE_VISUAL_DEFAULTS[baseProp]);
    }
  }

  if (diff.size === 0) return;

  let modMap = scssIndex.modifiersByBase.get(primaryCls);
  if (modMap) {
    for (const [modName, modProps] of modMap.entries()) {
      if (arePropertyMapsEqual(modProps, diff)) {
        appendModifierAfterBase(classNames, primaryCls, modName);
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
  const formattedDiff = formatCssDeclarations(diff);
  classStylesMap.set(newModClass, formattedDiff);
  scssIndex.rawBodyByClass.set(newModClass, normalizeScssBody(formattedDiff));
  scssIndex.exactBodyByClass.set(newModClass, formattedDiff);
  modMap.set(newModClass, diff);
  appendModifierAfterBase(classNames, primaryCls, newModClass);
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

function slugifyFigmaBlock(raw?: string, fallback = ""): string {
  const trimmed = (raw || "").trim();
  if (!trimmed || GENERIC_FIGMA_BLOCK_RE.test(trimmed)) return fallback;

  let latin = "";
  for (const ch of trimmed.toLowerCase()) {
    latin += CYRILLIC_TO_LATIN_MAP[ch] ?? ch;
  }

  const slug = latin
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  if (
    !slug ||
    /^\d+$/.test(slug) ||
    slug.length > 28 ||
    GENERIC_FIGMA_BLOCK_RE.test(slug)
  ) {
    return fallback;
  }
  return slug;
}

function nextBemElementName(
  roleCountsByBlock: Map<string, Map<string, number>>,
  block: string,
  role: string,
): string {
  if (role === "item") return `${block}__item`;
  let roleMap = roleCountsByBlock.get(block);
  if (!roleMap) {
    roleMap = new Map();
    roleCountsByBlock.set(block, roleMap);
  }
  const idx = roleMap.get(role) ?? 0;
  roleMap.set(role, idx + 1);
  return idx === 0 ? `${block}__${role}` : `${block}__${role}-${idx}`;
}

function resolveSemanticRoleForNode(
  node: FigmaHtmlNode,
  tag: string,
  isIconWrapper: boolean,
  isImgWrapper: boolean,
  ctx: BemWalkContext,
): string | null {
  if (isIconWrapper) return ctx.inButton ? "btn-icon" : "icon";
  if (isImgWrapper) return "img";
  if (tag === "button") return "btn";
  if (tag === "a") return "link";
  if (/^h[1-6]$/.test(tag)) return "title";
  if (tag === "p" || tag === "span" || tag === "label") {
    return ctx.inButton ? "btn-text" : ctx.inLink ? "link-text" : "text";
  }
  if (tag === "ul" || tag === "ol") return "list";
  if (tag === "li") return "item";
  if (tag === "nav") return "nav";
  if (tag === "input" || tag === "textarea" || tag === "select") return "input";
  if (
    tag === "div" &&
    (!Array.isArray(node.children) || node.children.length === 0)
  ) {
    return "box";
  }
  return null;
}

function extractNodeRecursive(
  node: FigmaHtmlNode,
  classStylesMap: Map<string, string>,
  scssIndex: ScssClassIndex,
  ctx: BemWalkContext,
): { node: FigmaHtmlNode; parentModifierAdded?: string } {
  const tag = (node.tag || "").toLowerCase();
  if (tag === "script" || tag === "style") {
    return { node };
  }

  let nextClass = (node.class || "").trim();
  const hasIsImg = hasIsImgConstruction(node);
  const rawStyle = hasIsImg
    ? ensureIsImgLayoutStyle(node.style, node._figma)
    : (node.style || "").trim();

  const initialClassNames = nextClass
    .split(/\s+/)
    .map((c) => c.trim().replace(/^\./, ""))
    .filter(Boolean);

  const isIconWrapper =
    tag === "svg" ||
    tag === "i" ||
    initialClassNames.includes("svg-wrapper") ||
    initialClassNames.includes("svg-node-wrapper");
  const isImgWrapper =
    hasIsImg || initialClassNames.includes("img-box") || tag === "img";
  const isStructuralWrapper = initialClassNames.some((c) =>
    STRUCTURAL_WRAPPER_CLASSES.has(c),
  );
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;
  const isContainerTag =
    tag === "section" ||
    tag === "header" ||
    tag === "footer" ||
    tag === "nav" ||
    tag === "article" ||
    tag === "main" ||
    tag === "form" ||
    tag === "ul" ||
    tag === "ol" ||
    (tag === "div" && hasChildren);

  let semanticBemCls = initialClassNames.find((c) => c.includes("__"));
  let childParentBlock = ctx.parentBlock;

  if (!ctx.suppressBem) {
    if (ctx.parentBlock === null) {
      if (isContainerTag && !isIconWrapper && !isImgWrapper) {
        const compCls = initialClassNames.find((c) =>
          COMPONENT_BLOCK_CLASSES.has(c),
        );
        const existingRootBlock = initialClassNames.find(
          (c) =>
            !IGNORED_BLOCK_CLASSES.has(c) &&
            !STRUCTURAL_WRAPPER_CLASSES.has(c) &&
            !c.startsWith("font-") &&
            !c.startsWith("_") &&
            !c.includes("__"),
        );
        const fallbackTag =
          tag === "header" || tag === "footer" || tag === "nav"
            ? tag
            : "section";
        const resolvedRootBlock =
          (compCls === "tabsG" ? "tabs" : compCls) ||
          existingRootBlock ||
          slugifyFigmaBlock(node._figma?.name, fallbackTag);

        if (!initialClassNames.includes(resolvedRootBlock)) {
          initialClassNames.unshift(resolvedRootBlock);
        }
        childParentBlock = resolvedRootBlock;
      }
    } else {
      const compCls = initialClassNames.find((c) =>
        COMPONENT_BLOCK_CLASSES.has(c),
      );
      if (compCls) {
        childParentBlock = compCls === "tabsG" ? "tabs" : compCls;
      } else if (
        !isStructuralWrapper &&
        !isIconWrapper &&
        !isImgWrapper &&
        !semanticBemCls &&
        (isContainerTag || tag === "li")
      ) {
        const customBlock = initialClassNames.find(
          (c) =>
            !IGNORED_BLOCK_CLASSES.has(c) &&
            !c.startsWith("font-") &&
            !c.startsWith("_") &&
            !c.includes("__"),
        );
        if (customBlock) {
          childParentBlock = customBlock;
        }
      }

      if (hasIsImg) {
        const directParentBase =
          ctx.directParentClass &&
          !IGNORED_BLOCK_CLASSES.has(ctx.directParentClass) &&
          !STRUCTURAL_WRAPPER_CLASSES.has(ctx.directParentClass) &&
          !ctx.directParentClass.includes("__")
            ? ctx.directParentClass
            : null;
        const ownerBlock = ctx.parentBlock || directParentBase;
        const expectedImgCls = `${ownerBlock}__img`;
        const existingIdx = initialClassNames.indexOf(expectedImgCls);
        if (existingIdx > 0) {
          initialClassNames.splice(existingIdx, 1);
          initialClassNames.unshift(expectedImgCls);
        } else if (existingIdx === -1) {
          initialClassNames.unshift(expectedImgCls);
        }
        semanticBemCls = expectedImgCls;
      } else if (!semanticBemCls && !isStructuralWrapper) {
        const role = resolveSemanticRoleForNode(
          node,
          tag,
          isIconWrapper,
          isImgWrapper,
          ctx,
        );
        if (role) {
          semanticBemCls = nextBemElementName(
            ctx.roleCountsByBlock,
            ctx.parentBlock,
            role,
          );
          const hasAutoFont = initialClassNames.some((c) =>
            c.startsWith("font-"),
          );
          const hasNestedTemplatePrimary =
            rawStyle.includes("{") &&
            initialClassNames.length > 0 &&
            !initialClassNames[0].startsWith("figma-");
          if (!hasAutoFont && !hasNestedTemplatePrimary) {
            initialClassNames.unshift(semanticBemCls);
          } else {
            initialClassNames.push(semanticBemCls);
          }
        }
      }
    }
  }

  let resolvedClassNames = [...initialClassNames];
  nextClass = resolvedClassNames.join(" ");
  let ownPrimaryBase: string | null = resolvedClassNames[0] || null;
  let parentModifierAdded: string | undefined;

  if (rawStyle) {
    const isContainerNode =
      resolvedClassNames.length === 1 && resolvedClassNames[0] === "container";

    if (isContainerNode) {
      const scopedResult = registerScopedContainerRule(
        rawStyle,
        classStylesMap,
        scssIndex,
        ctx.directParentClass,
        ctx.ancestorOwnerClass,
      );

      if (scopedResult.handled) {
        parentModifierAdded = scopedResult.parentModifierAdded;
        nextClass = "container";
      } else {
        if (rawStyle.includes("{")) {
          registerNestedClassProps(
            "container",
            rawStyle,
            resolvedClassNames,
            classStylesMap,
            scssIndex,
          );
        } else {
          const currentProps = parseCssDeclarations(rawStyle);
          if (currentProps.size > 0) {
            registerClassProps(
              "container",
              currentProps,
              resolvedClassNames,
              classStylesMap,
              scssIndex,
            );
          }
        }
        nextClass = "container";
      }
    } else if (rawStyle.includes("{")) {
      const classNames = [...initialClassNames];
      let primaryCls = classNames.length > 0 ? classNames[0] : "";
      if (!primaryCls) {
        primaryCls = deriveElementClassName(node);
        classNames.push(primaryCls);
      }

      registerNestedClassProps(
        primaryCls,
        rawStyle,
        classNames,
        classStylesMap,
        scssIndex,
      );
      if (semanticBemCls && semanticBemCls !== primaryCls) {
        ensureBemStubRule(semanticBemCls, classStylesMap, scssIndex);
      }
      resolvedClassNames = classNames;
      ownPrimaryBase = primaryCls;
      nextClass = classNames.join(" ");
    } else {
      const currentProps = parseCssDeclarations(rawStyle);

      if (currentProps.size > 0) {
        const classNames = [...initialClassNames];
        let primaryCls = classNames.length > 0 ? classNames[0] : "";
        if (!primaryCls) {
          primaryCls = deriveElementClassName(node);
          classNames.push(primaryCls);
        }

        const autoFontCls = classNames.find(
          (c) =>
            /^font-(?:[a-z0-9_-]+-)?\d+-\d+$/i.test(c) ||
            (c.startsWith("font-") && currentProps.has("font-size")),
        );

        if (autoFontCls) {
          const { fontProps, elementProps } =
            splitStylesIntoFontAndElement(currentProps);
          const hasBlockDecor =
            elementProps.has("background") ||
            elementProps.has("background-color") ||
            elementProps.has("border") ||
            elementProps.has("border-radius") ||
            elementProps.has("box-shadow");

          registerClassProps(
            autoFontCls,
            fontProps,
            classNames,
            classStylesMap,
            scssIndex,
          );

          if (semanticBemCls) {
            if (elementProps.size > 0) {
              registerClassProps(
                semanticBemCls,
                elementProps,
                classNames,
                classStylesMap,
                scssIndex,
              );
            } else {
              ensureBemStubRule(semanticBemCls, classStylesMap, scssIndex);
            }
          } else if (hasBlockDecor) {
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
            const fallbackRole =
              resolveSemanticRoleForNode(
                node,
                tag,
                isIconWrapper,
                isImgWrapper,
                ctx,
              ) || "text";
            const standaloneBem = `${slugifyFigmaBlock(node._figma?.section, "el")}__${fallbackRole}`;
            if (!classNames.includes(standaloneBem)) {
              classNames.push(standaloneBem);
            }
            if (elementProps.size > 0) {
              registerClassProps(
                standaloneBem,
                elementProps,
                classNames,
                classStylesMap,
                scssIndex,
              );
            } else {
              ensureBemStubRule(standaloneBem, classStylesMap, scssIndex);
            }
          }
        } else {
          registerClassProps(
            primaryCls,
            currentProps,
            classNames,
            classStylesMap,
            scssIndex,
          );
          if (semanticBemCls && semanticBemCls !== primaryCls) {
            ensureBemStubRule(semanticBemCls, classStylesMap, scssIndex);
          }
        }

        resolvedClassNames = classNames;
        ownPrimaryBase = primaryCls;
        nextClass = classNames.join(" ");
      } else if (semanticBemCls) {
        ensureBemStubRule(semanticBemCls, classStylesMap, scssIndex);
      }
    }
  } else if (semanticBemCls) {
    ensureBemStubRule(semanticBemCls, classStylesMap, scssIndex);
  }

  const effectiveDirectClass = resolveEffectiveClassForChildren(
    resolvedClassNames,
    ownPrimaryBase,
  );
  const nextAncestorOwner =
    ctx.ancestorOwnerClass ||
    effectiveDirectClass ||
    childParentBlock ||
    null;

  let nextChildren = node.children;
  if (Array.isArray(node.children)) {
    const childResults = node.children.map((child) =>
      extractNodeRecursive(child, classStylesMap, scssIndex, {
        parentBlock: childParentBlock,
        directParentClass: effectiveDirectClass,
        ancestorOwnerClass: nextAncestorOwner,
        inButton: ctx.inButton || tag === "button",
        inLink: ctx.inLink || tag === "a",
        roleCountsByBlock: ctx.roleCountsByBlock,
        suppressBem: ctx.suppressBem || isIconWrapper || isImgWrapper,
      }),
    );

    nextChildren = childResults.map((r) => r.node);

    for (const res of childResults) {
      if (res.parentModifierAdded && ownPrimaryBase) {
        appendModifierAfterBase(
          resolvedClassNames,
          ownPrimaryBase,
          res.parentModifierAdded,
        );
        nextClass = resolvedClassNames.join(" ");
      }
    }
  }

  return {
    node: {
      ...node,
      class: nextClass,
      style: "",
      children: nextChildren,
    },
    parentModifierAdded,
  };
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

  const strippedNodes = rawNodesToAdd.map(
    (node) =>
      extractNodeRecursive(node as FigmaHtmlNode, classStylesMap, scssIndex, {
        parentBlock: null,
        directParentClass: null,
        ancestorOwnerClass: null,
        inButton: false,
        inLink: false,
        roleCountsByBlock: new Map(),
        suppressBem: false,
      }).node,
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
        const trimmedProps = scssProps.trim();
        if (trimmedProps) {
          const fullSnippet = `.${cls} {\n${scssProps}\n}`;
          currentScss = updateClassInGlobalScss(currentScss, cls, fullSnippet);
        } else if (!hasClassRuleInScss(currentScss, cls)) {
          const emptyStub = `.${cls} {\n}`;
          currentScss = updateClassInGlobalScss(currentScss, cls, emptyStub);
          if (!hasClassRuleInScss(currentScss, cls)) {
            currentScss = currentScss.trim()
              ? `${currentScss.trimEnd()}\n\n${emptyStub}`
              : emptyStub;
          }
        }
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