"use server";

import { callGeminiJson } from "./ai/geminiClient";
import {
  CORE_LIBRARY_PATTERN_IDS,
  formatLibraryCandidatesForPrompt,
  selectCandidateLibraryPatterns,
} from "./ai/library/libraryPatterns";
import {
  refineLibraryGroupSlots,
  type InlineImagePart,
  type RefineContainerBox,
} from "./ai/library/refineLibraryGroup";

export interface AiLayoutInputNode {
  id: string;
  mark?: number;
  tag: string;
  role: "image" | "svg" | "action" | "text";
  text?: string;
  fontClass?: string;
  styleSummary?: string;
  svgKind?: string;
  parentFrameId?: string;
  parentFrameName?: string;
  hint?: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export type TracingSectionContext =
  | "auto"
  | "header"
  | "hero"
  | "faq"
  | "form"
  | "gallery"
  | "slider"
  | "footer";

export type AiComponentPreset =
  | "none"
  | "menu-horisontal-active-point"
  | "burger"
  | "header-menu"
  | "search-f"
  | "search-small";

export interface AiSlotBinding {
  slot: string;
  donorIds: string[];
}

export interface ManualSkeletonGroup {
  id: string;
  parentId: string;
  label?: string;
  hintTag?: string;
  hintDirection?: "auto" | "row" | "column" | "wrap";
  hintTemplateId?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  containedNodeIds: string[];
}

export interface AiLayoutGroup {
  id: string;
  parentId: string;
  tag: "section" | "div" | "ul" | "li" | "nav" | "header" | "footer" | "button";
  direction: "row" | "column" | "wrap" | "none";
  listPreset: "none" | "a" | "a-i" | "i-span" | "a-i-span";
  componentPreset?: AiComponentPreset;
  /** ID шаблона из public/json (например "sections/accordion") или "none" */
  libraryTemplateId?: string;
  /** Уверенность совпадения с библиотечным шаблоном */
  libraryConfidence?: "high" | "medium" | "none";
  /** Короткое обоснование выбора структуры/шаблона от AI */
  reason?: string;
  /** Привязка входных donorIds к слотам библиотечного шаблона */
  slotBindings?: AiSlotBinding[];
  gridColumns?: number;
  activeDonorId?: string;
  childDonorIds: string[];
}

export interface GenerateWireframeLayoutParams {
  nodes: AiLayoutInputNode[];
  containerWidth?: number;
  previewImage?: string;
  annotatedPreviewImage?: string;
  containerBoxes?: RefineContainerBox[];
  manualSkeleton?: ManualSkeletonGroup[];
  sectionContext?: TracingSectionContext;
  /** Включить поиск соответствий с внутренней библиотекой public/json (по умолчанию true) */
  matchLibrary?: boolean;
  /** Ограничить распознавание узким ядром шаблонов (ul-li-ul, soc, menu-horisontal) */
  coreOnly?: boolean;
  /** Явный список разрешённых ID шаблонов; [] отключает сверку с библиотекой */
  allowedTemplateIds?: string[];
}

export interface WireframeLayoutDebugTrace {
  mode: "core" | "full" | "selected" | "custom";
  selectedTemplates?: string[];
  stage1aSummary: string;
  stage1aMatched: Array<{ groupId: string; templateId: string; nodeCount: number }>;
  stage1bRefined: Array<{
    groupId: string;
    templateId: string;
    valid: boolean;
    summary: string;
  }>;
}

export interface GenerateWireframeLayoutResult {
  success: boolean;
  groups?: AiLayoutGroup[];
  matchedTemplates?: Array<{
    groupId: string;
    templateId: string;
    confidence: "high" | "medium";
  }>;
  debugTrace?: WireframeLayoutDebugTrace;
  usedFallback?: boolean;
  warning?: string;
  error?: string;
}

const VALID_GROUP_TAGS = new Set<AiLayoutGroup["tag"]>([
  "section",
  "div",
  "ul",
  "li",
  "nav",
  "header",
  "footer",
  "button",
]);

function parseBase64Image(dataUri: string): InlineImagePart | null {
  const commaIdx = dataUri.indexOf(",");
  if (dataUri.startsWith("data:") && commaIdx !== -1) {
    const meta = dataUri.slice(5, commaIdx);
    const mimeType = (meta.split(";")[0] || "image/jpeg").toLowerCase();
    if (mimeType === "image/svg+xml") return null;
    const data = dataUri.slice(commaIdx + 1).trim();
    return data ? { inlineData: { mimeType, data } } : null;
  }
  if (/^[A-Za-z0-9+/=]+$/.test(dataUri.trim().slice(0, 100))) {
    return { inlineData: { mimeType: "image/jpeg", data: dataUri.trim() } };
  }
  return null;
}

function buildSystemPrompt(
  allowedTemplates: Set<string>,
  hasAnnotatedImage: boolean,
  hasManualSkeleton: boolean,
): string {
  const hasLibrary = allowedTemplates.size > 0;
  const examples: string[] = [];
  if (allowedTemplates.has("features/ul-li-ul")) {
    examples.push('a multi-column link directory "features/ul-li-ul"');
  }
  if (allowedTemplates.has("features/soc")) {
    examples.push('a social icon row "features/soc"');
  }
  if (allowedTemplates.has("features/menu-horisontal")) {
    examples.push('a horizontal link bar "features/menu-horisontal"');
  }
  if (allowedTemplates.has("features/header-menu")) {
    examples.push('a header navigation bar "features/header-menu"');
  }
  if (allowedTemplates.has("cards/cards-grid")) {
    examples.push('a repeating row/2D grid of composite cards "cards/cards-grid"');
  }
  if (allowedTemplates.has("sections/accordion")) {
    examples.push('an FAQ accordion "sections/accordion"');
  }
  if (allowedTemplates.has("features/row-img-left")) {
    examples.push('an image-left + content-right row "features/row-img-left"');
  }
  if (allowedTemplates.has("inputs/search-f")) {
    examples.push('a search input bar "inputs/search-f"');
  }
  if (allowedTemplates.has("inputs/search-small")) {
    examples.push('a compact search trigger "inputs/search-small"');
  }
  if (allowedTemplates.has("inputs/range-wrap-js")) {
    examples.push('a range slider with track, thumb, and value "inputs/range-wrap-js"');
  }
  if (allowedTemplates.has("buttons/button")) {
    examples.push('a CTA or icon button "buttons/button" / "buttons/button-primary" / "buttons/button-teal" / "buttons/button-grey" / "buttons/button-svg-l"');
  }
  const examplesNote =
    examples.length > 0 ? ` (e.g. ${examples.join(", ")})` : "";

  const cardsGridRule = allowedTemplates.has("cards/cards-grid")
    ? `\n   - For "cards/cards-grid": look for 2+ repeating composite cards (each card has 2+ distinct parts such as image/icon + title + description, or title + description + button, with matching typography/sizes/boxes). Do NOT include section headings above the grid inside the cards-grid group.`
    : "";

  const rowImgLeftRule = allowedTemplates.has("features/row-img-left")
    ? `\n   - For "features/row-img-left": look for ANY horizontal two-column split block (standalone, inside a section below a header/title, or in a footer) with ONE image/illustration/logo on the LEFT and ANY right-hand content area on the RIGHT at the same horizontal level — whether single nodes stacked vertically, multiple blocks/sections, 2 columns, 3 columns, a 2D tile/card grid, or link columns + icons. Put the left image node ID directly into "childDonorIds" of ONE "div" group with "libraryTemplateId": "features/row-img-left", "libraryConfidence": "high" (do NOT wrap that single left image in an extra child group), and keep any complex right-side structures (2-col, 3-col, tiles, stacked blocks, nested patterns like "cards/cards-grid", "features/ul-li-ul", "features/soc", "features/menu-horisontal", or inner rows) as child groups with "parentId" pointing to the "features/row-img-left" group ID. If a section has a heading ABOVE the split, keep the heading outside in the parent "section" group. If multiple such rows are stacked vertically, create a separate "features/row-img-left" group for EACH row. Do NOT use when the image is on the right or above the text.`
    : "";

  const rangeSliderRule = allowedTemplates.has("inputs/range-wrap-js")
    ? `\n   - For "inputs/range-wrap-js": look for ANY range slider control — it ALWAYS consists of a horizontal track line (1 bar or 2 overlapping track+fill bars) + a thumb/runner element sitting directly ON that line (the thumb can be ANY shape: circle, square, rounded rectangle, pill, vertical tick, or SVG), PLUS a nearby value indicator (number, currency, percentage, or unit positioned above, below, or beside the line; optionally with a field label). Group the track line(s), the thumb/runner, AND the nearby value indicator together into ONE "div" group with "libraryTemplateId": "inputs/range-wrap-js", "libraryConfidence": "high" — never split the value indicator or thumb into an unrelated sibling group.`
    : "";

  const searchFLibHint = allowedTemplates.has("inputs/search-f")
    ? ` Also set "libraryTemplateId": "inputs/search-f", "libraryConfidence": "high".`
    : "";
  const searchSmallLibHint = allowedTemplates.has("inputs/search-small")
    ? ` Also set "libraryTemplateId": "inputs/search-small", "libraryConfidence": "high".`
    : "";

  const buttonTemplatesRule =
    allowedTemplates.has("buttons/button") ||
    allowedTemplates.has("buttons/button-primary") ||
    allowedTemplates.has("buttons/button-teal") ||
    allowedTemplates.has("buttons/button-grey") ||
    allowedTemplates.has("buttons/button-anker") ||
    allowedTemplates.has("buttons/button-svg-l") ||
    allowedTemplates.has("buttons/button-svg-r")
      ? ` Also match each standalone button (not inside a header nav bar) to the closest template in LIBRARY_CANDIDATES: "buttons/button-primary" (accent fill + left icon badge), "buttons/button-teal" (transparent outline with colored border/text), "buttons/button-grey" (light/white/grey rounded or pill button), "buttons/button-anker" (anchor scroll button), "buttons/button-svg-l" / "buttons/button-svg-r" (compact icon-only button with no text), or "buttons/button" (standard CTA button).`
      : "";

  const visionNote = hasAnnotatedImage
    ? hasManualSkeleton
      ? `Two screenshots of the section are provided:
- Image 1 (clean): shows true colors, backgrounds, borders, active tab highlights, and typography contrast.
- Image 2 (Set-of-Mark + Manual Skeleton): shows colored bounding boxes with numeric "mark" badges matching each node's "mark" field, PLUS bright labeled manual skeleton boxes ("M1", "M2", ...) drawn by the user.`
      : `Two screenshots of the section are provided:
- Image 1 (clean): shows true colors, backgrounds, borders, active tab highlights, and typography contrast.
- Image 2 (Set-of-Mark): shows colored bounding boxes and exact numeric "mark" badges matching each node's "mark" field in JSON. Always use "mark", "styleSummary", "parentFrameId", "svgKind", and CONTAINER_BOXES together for sharp, unambiguous grouping.`
    : `Inspect the attached screenshot together with each node's "styleSummary", "parentFrameId", "svgKind", coordinates, and CONTAINER_BOXES.`;

  const manualSkeletonRule = hasManualSkeleton
    ? `\n9. MANUAL_SKELETON Verification Mode (USER HAND-DRAWN SKELETON IS PROVIDED):
   - The user drew coarse wrapper boxes ("M1", "M2", ...) over the screenshot to define the high-level layout skeleton.
   - Keep the user's manual group IDs ("M1", "M2", ...) and parent-child hierarchy ("parentId") as the structural backbone.
   - Respect "hintTag" and "hintDirection" when provided (unless "auto"). When "auto", choose the most accurate semantic tag ("section", "div", "ul", "li", "button", "header", "footer", "nav") and direction ("row", "column", "wrap").
   - Boundary cleanup: "containedNodeIds" shows which Figma nodes fell inside each rough box. Verify against the screenshot: if a rough box slightly clipped or accidentally caught a neighboring unrelated element, move that node to the proper parent/sibling group; ensure every input node ID is assigned to exactly one group.
   - Sub-grouping: if a large manual box contains distinct inner rows, columns, or nested patterns inside it, create child groups (e.g. "M1_sub1") with "parentId" pointing to that manual box ID.
   - Template matching: for EVERY manual box (and any sub-group), evaluate ALL candidates in LIBRARY_CANDIDATES and assign the matching "libraryTemplateId" whenever visual appearance and structure genuinely match (otherwise "none").\n`
    : "";

  const rule8 = hasLibrary
    ? `8. Internal Library Matching ("libraryTemplateId", "libraryConfidence") & Disambiguation:
   - Compare BOTH screenshots + "styleSummary" + "parentFrameId" + CONTAINER_BOXES against ALL entries in LIBRARY_CANDIDATES.
   - Set "libraryTemplateId" on the exact container group${examplesNote} ONLY when visual appearance, geometry, and expected parts genuinely match.${cardsGridRule}${rowImgLeftRule}${rangeSliderRule}
   - DISAMBIGUATION RULES (never confuse these):
     * "features/ul-li-ul" vs "features/menu-horisontal": "ul-li-ul" has 2+ side-by-side columns each with a heading + vertical links underneath; "menu-horisontal" is ONE horizontal row of links on the same Y line.
     * "cards/cards-grid" vs "features/ul-li-ul" / "features/row-img-left": "cards-grid" has 2+ repeating composite cards of similar size; do NOT classify plain link columns or a split block with an image on the left as cards-grid (unless the cards-grid is nested INSIDE the right side of row-img-left).
     * "inputs/search-f" vs "inputs/search-small": "search-f" MUST have an elongated input box (w >= 90px in CONTAINER_BOXES) or placeholder text; bare magnifying glass icon with no input box is "search-small".
     * "sections/accordion" vs menus/lists: "accordion" has 2+ vertically stacked rows with small chevron/plus SVG icons ("svgKind": "chevron") on the right side.
     * "inputs/range-wrap-js" vs plain dividers: "range-wrap-js" ALWAYS has BOTH a horizontal track line AND a thumb/runner element sitting on that line (any shape: circle, square, rounded box, pill), usually with a value indicator nearby (above, below, or beside).
   - Set "libraryConfidence" to "high" or "medium", and write a concise 1-sentence "reason" explaining WHY this group got its layout/template.
   - If no template fits cleanly, set "libraryTemplateId": "none", "libraryConfidence": "none" — NEVER force a template onto arbitrary or standalone blocks.`
    : `8. Internal Library Matching ("libraryTemplateId", "libraryConfidence"):
   - No library templates are enabled for this run. Always set "libraryTemplateId": "none" and "libraryConfidence": "none" on every group, and explain the layout grouping in "reason".`;

  return `
You are a Senior Frontend & UI Layout Architect.
Your job is to group flat Figma elements (with 1x screen coordinates x, y, w, h, tag, role, text, fontClass, styleSummary, svgKind, parentFrameId) into a clean semantic HTML layout tree${hasLibrary ? " AND accurately match UI patterns against our internal component library" : ""}.
${visionNote}

RULES:
1. Output a FLAT array "groups" representing containers using "id" (e.g. ${hasManualSkeleton ? '"M1", "M2", "g_root"' : '"g1", "g2"'}) and "parentId" ("" for root).
2. Place EVERY input node ID into "childDonorIds" of EXACTLY ONE group. Never invent new donor IDs, never duplicate an ID across groups, and never omit any input node ID.
3. Pay attention to "parentFrameId" and "CONTAINER_BOXES": nodes sharing the same "parentFrameId" or enclosed inside the same visual container box usually belong together in the same card, button, tab, or column.
4. Semantic Lists (<ul> / <li>):
   - Group repeating/related items (nav links, feature cards, pricing plans, steps, testimonials, FAQ items) into <ul> / <li> when appropriate.
   - NEVER put a section heading above the list or standalone CTA below the list inside <ul> — keep them outside <ul> as siblings in the parent container.
   - Choose "direction" for <ul>: "row" (one horizontal line), "column" (vertical stack), "wrap" (2D grid).
   - Choose "listPreset" ONLY when each <li> is a simple menu/nav/feature item: "a", "a-i", "i-span", "a-i-span", or "none" (always "none" for rich cards).
5. Layout Containers (<div> / <section> / <header> / <footer> / <nav>):
   - Create a root "section" (or "header"/"footer") group.
   - CRITICAL: Whenever elements sit side-by-side horizontally (e.g. left image/logo + right content, left column + right column, top/bottom rows), reflect the exact 2D layout using nested "row" and "column" groups so side-by-side blocks NEVER collapse into a single vertical stack!
   - Do not create redundant empty wrapper groups that contain nothing and have no child groups.
6. Keep ordering natural (top-to-bottom, left-to-right).
7. Buttons (<button>) & Button Navigation (<nav>) — NEVER NEST A BUTTON INSIDE ANOTHER BUTTON:
   - ANY area bounded by a border ("b:" in styleSummary or CONTAINER_BOXES) OR a drop shadow ("sh:" in styleSummary or CONTAINER_BOXES) OR a distinct background fill that encloses short text (1-5 words, <= 48 chars) with inner padding between the text and the border/shadow box MUST be recognized as ONE leaf group with tag "button" and direction "row" — NEVER leave such a bordered/shadowed short-text box as a plain <div> + <p>!${buttonTemplatesRule}
   - NEVER create a child "button" group inside a parent "button" group.
   - ADJACENT BUTTONS FORMING NAVIGATION (<nav>): When 2 or more such buttons sit side-by-side or adjacent/tightly grouped together (forming a navigation bar, filter bar, switch bar, or button group), wrap those buttons in ONE parent container with tag "nav" (and direction "row" or "column"), where each button is a separate child <button> group!
   - Do NOT classify plain unbordered/unshadowed header nav links or multi-part content cards as "buttons/*".
   Search Inputs ("search-f" vs "search-small"):
   - "search-f": search icon paired with an elongated input box in CONTAINER_BOXES and/or placeholder text -> componentPreset "search-f"${searchFLibHint}.
   - "search-small": standalone search icon with NO input box -> componentPreset "search-small"${searchSmallLibHint}.
${rule8}${manualSkeletonRule}
`;
}

function buildContextAddon(
  sectionContext: TracingSectionContext,
  allowedTemplates: Set<string>,
): string {
  if (sectionContext === "header") {
    const hasHeaderMenu = allowedTemplates.has("features/header-menu");
    const hasHorizontalMenu = allowedTemplates.has("features/menu-horisontal");
    const headerTpl = hasHeaderMenu
      ? '"features/header-menu"'
      : hasHorizontalMenu
        ? '"features/menu-horisontal"'
        : '"none"';
    const headerTplConfidence =
      hasHeaderMenu || hasHorizontalMenu
        ? ', libraryConfidence: "high"'
        : "";
    const burgerNote = hasHeaderMenu
      ? ' Note: "features/header-menu" already includes a built-in responsive mobile burger + drawer, so do NOT split a nearby burger icon into a separate component.'
      : "";

    return `
SECTION CONTEXT: HEADER (Website Top Navigation Bar — 1, 2, or 3 Tiers)
1. Single-row header: root tag "header" with direction "row". Multi-tier header: root tag "header" with direction "column", wrapping each horizontal tier in its own "div" group with direction "row".
2. Keep logo/brand separate from navigation <ul>; put CTA buttons, search, contacts, language switchers in separate "div" groups OUTSIDE navigation <ul>.
3. Group horizontal navigation links with matching typography into ONE "ul" group (direction: "row", listPreset: "a", componentPreset: "header-menu", libraryTemplateId: ${headerTpl}${headerTplConfidence}).${burgerNote}
4. Inspect the clean screenshot + styleSummary: if one nav link is visually highlighted as active, set "activeDonorId" to that link's exact ID, else "".
`;
  }

  if (sectionContext === "footer") {
    const hints: string[] = [];
    if (allowedTemplates.has("features/row-img-left")) {
      hints.push(
        `"features/row-img-left" if the footer has an image/logo on the left and a content area (columns, tiles, links, social icons, etc.) on the right (keep nested groups like link columns or social icons as children with parentId pointing to the row-img-left group)`,
      );
    }
    if (allowedTemplates.has("features/ul-li-ul")) {
      hints.push(
        `"features/ul-li-ul" if there are 2+ side-by-side columns with category headings and vertical links underneath`,
      );
    }
    if (allowedTemplates.has("features/soc")) {
      hints.push(
        `"features/soc" if there is a tight horizontal row of 2+ small social icon SVGs`,
      );
    }
    if (allowedTemplates.has("features/menu-horisontal")) {
      hints.push(
        `"features/menu-horisontal" if there is a single horizontal bar of navigation or legal links on one Y line`,
      );
    }

    return `
SECTION CONTEXT: FOOTER (Free-Form Website Footer)
A footer can have ANY layout — two-column split, asymmetric brand+menus, multiple horizontal bands, cards, forms, or purely custom blocks. Do NOT force a single layout formula.
1. Use tag "footer" as the root group, choosing direction "row" or "column" based on the actual top-level visual structure in the screenshot.
2. Preserve side-by-side columns and horizontal rows accurately using nested "row" / "column" containers.
3. Only apply library templates where they genuinely match the screenshot${hints.length > 0 ? `: ${hints.join("; ")}.` : "."} Everything else stays clean custom layout ("libraryTemplateId": "none").
`;
  }

  if (allowedTemplates.size === 0) {
    return "";
  }

  const staticAddons: Partial<Record<TracingSectionContext, string>> = {
    faq: `SECTION CONTEXT: FAQ / ACCORDION. Look closely for vertical collapsible rows with chevron/plus icons on the right ("sections/accordion", "sections/tab-uno").`,
    form: `SECTION CONTEXT: FORM / INPUTS. Identify the outer form ("forms/contact-form", "forms/form-request", "forms/shild") AND nested controls ("inputs/input-field", "inputs/input-underline", "inputs/textarea", "inputs/textarea-field", "inputs/range-wrap-js", "inputs/f-check", "inputs/fieldset-radio", "sections/custom-select").`,
    slider: `SECTION CONTEXT: SLIDER / CAROUSEL. Look at the visual preview for arrows, dots, horizontal card strips ("sliders/carousel", "sliders/swiper-center-scale"), main photo + thumbnails ("sliders/double-slider"), or hero banner slides ("sliders/bunner-slider").`,
    gallery: `SECTION CONTEXT: GALLERY / GRID. Look for category filter pills/buttons above cards ("galleryes/gallery", "galleryes/gallery-popup") or a Load More button below cards ("cards/cards-more").`,
  };

  return staticAddons[sectionContext] || "";
}

function sanitizeAndReconcileGroups(
  rawGroups: AiLayoutGroup[],
  inputNodes: AiLayoutInputNode[],
  allowedTemplates: Set<string>,
  manualSkeleton?: ManualSkeletonGroup[],
  containerBoxes?: RefineContainerBox[],
): AiLayoutGroup[] {
  const validInputIds = new Set(inputNodes.map((n) => n.id));
  const seenDonors = new Set<string>();
  const manualById = new Map((manualSkeleton || []).map((m) => [m.id, m]));

  const cleaned = rawGroups.map((g) => {
    const uniqueDonors: string[] = [];
    for (const id of g.childDonorIds || []) {
      if (validInputIds.has(id) && !seenDonors.has(id)) {
        seenDonors.add(id);
        uniqueDonors.push(id);
      }
    }

    const manualHint = manualById.get(g.id);
    const rawTpl = (g.libraryTemplateId || "none").trim();
    const isValidTpl = rawTpl !== "none" && allowedTemplates.has(rawTpl);
    const confidence = isValidTpl
      ? g.libraryConfidence === "high" || g.libraryConfidence === "medium"
        ? g.libraryConfidence
        : "medium"
      : "none";

    const slotBindings = isValidTpl
      ? (g.slotBindings || [])
          .map((sb) => ({
            slot: sb.slot,
            donorIds: (sb.donorIds || []).filter((id) => validInputIds.has(id)),
          }))
          .filter((sb) => sb.donorIds.length > 0)
      : [];

    const nextDirection =
      manualHint?.hintDirection && manualHint.hintDirection !== "auto"
        ? manualHint.hintDirection
        : g.direction;

    const nextTag =
      manualHint?.hintTag &&
      manualHint.hintTag !== "auto" &&
      VALID_GROUP_TAGS.has(manualHint.hintTag as AiLayoutGroup["tag"])
        ? (manualHint.hintTag as AiLayoutGroup["tag"])
        : g.tag;

    return {
      ...g,
      tag: nextTag,
      direction: nextDirection,
      libraryTemplateId: isValidTpl ? rawTpl : "none",
      libraryConfidence: confidence as "high" | "medium" | "none",
      slotBindings,
      childDonorIds: uniqueDonors,
    };
  });

  const groupById = new Map(cleaned.map((g) => [g.id, g]));
  const hasButtonAncestor = (group: AiLayoutGroup): boolean => {
    let curPid = group.parentId;
    const visited = new Set<string>([group.id]);
    while (curPid && !visited.has(curPid)) {
      visited.add(curPid);
      const parent = groupById.get(curPid);
      if (!parent) break;
      if (
        parent.tag === "button" ||
        (parent.libraryTemplateId || "").startsWith("buttons/")
      ) {
        return true;
      }
      curPid = parent.parentId;
    }
    return false;
  };

  for (const g of cleaned) {
    if (
      (g.tag === "button" || (g.libraryTemplateId || "").startsWith("buttons/")) &&
      hasButtonAncestor(g)
    ) {
      g.tag = "div";
      if ((g.libraryTemplateId || "").startsWith("buttons/")) {
        g.libraryTemplateId = "none";
        g.libraryConfidence = "none";
        g.slotBindings = [];
      }
    }
  }

  // Продвигаем одиночный короткий текст внутри рамки/тени (border / box-shadow) с отступами в <button>
  const nodeMap = new Map(inputNodes.map((n) => [n.id, n]));
  const childCountById = new Map<string, number>();
  for (const g of cleaned) {
    if (g.parentId) {
      childCountById.set(g.parentId, (childCountById.get(g.parentId) ?? 0) + 1);
    }
  }
  const hasBoundedButtonStyle = (summary?: string) =>
    Boolean(summary && /(?:^|\s)(?:b:|sh:|bg:)/i.test(summary));

  for (const g of cleaned) {
    if (
      g.tag !== "div" ||
      (g.libraryTemplateId && g.libraryTemplateId !== "none") ||
      (childCountById.get(g.id) ?? 0) > 0 ||
      hasButtonAncestor(g)
    ) {
      continue;
    }

    const leafNodes = g.childDonorIds
      .map((id) => nodeMap.get(id))
      .filter((n): n is AiLayoutInputNode => Boolean(n));
    const textLeaves = leafNodes.filter(
      (n) => (n.role === "text" || n.role === "action") && (n.text || "").trim(),
    );
    const otherLeaves = leafNodes.filter((n) => !textLeaves.includes(n));
    const onlySmallIcons = otherLeaves.every(
      (n) => n.role === "svg" || (n.role === "image" && n.w <= 48 && n.h <= 48),
    );

    if (
      textLeaves.length === 1 &&
      onlySmallIcons &&
      otherLeaves.length <= 1 &&
      (textLeaves[0].text || "").trim().length <= 44
    ) {
      const t = textLeaves[0];
      const enclosingBox = (containerBoxes || []).find(
        (b) =>
          b.w >= 32 &&
          b.w <= 360 &&
          b.h >= 24 &&
          b.h <= 76 &&
          t.x >= b.x - 4 &&
          t.y >= b.y - 4 &&
          t.x + t.w <= b.x + b.w + 4 &&
          t.y + t.h <= b.y + b.h + 4 &&
          (b.w - t.w >= 8 || b.h - t.h >= 6) &&
          hasBoundedButtonStyle(b.styleSummary),
      );

      if (
        enclosingBox ||
        t.tag === "button" ||
        /(?:^|\s)box\([^)]*(?:b:|sh:)/i.test(t.styleSummary || "") ||
        /(?:^|\s)(?:b:|sh:)/i.test(t.styleSummary || "")
      ) {
        g.tag = "button";
        g.direction = "row";
      }
    }
  }

  // Если контейнер содержит >= 2 смежных кнопок (и нет постороннего контента) — это <nav>
  const childrenMap = new Map<string, AiLayoutGroup[]>();
  for (const g of cleaned) {
    if (!g.parentId) continue;
    const arr = childrenMap.get(g.parentId) || [];
    arr.push(g);
    childrenMap.set(g.parentId, arr);
  }
  for (const g of cleaned) {
    if (
      (g.tag !== "div" && g.tag !== "ul") ||
      (g.libraryTemplateId && g.libraryTemplateId !== "none") ||
      g.childDonorIds.length > 0
    ) {
      continue;
    }
    const children = childrenMap.get(g.id) || [];
    if (
      children.length >= 2 &&
      children.every(
        (ch) =>
          ch.tag === "button" ||
          (ch.libraryTemplateId || "").startsWith("buttons/"),
      )
    ) {
      g.tag = "nav";
    }
  }

  const missingIds = inputNodes
    .map((n) => n.id)
    .filter((id) => !seenDonors.has(id));

  if (missingIds.length > 0 && cleaned.length > 0) {
    const rootGroup = cleaned.find((g) => !g.parentId) || cleaned[0];
    rootGroup.childDonorIds.push(...missingIds);
  }

  return cleaned;
}

function inferDirectionFromNodes(
  nodes: AiLayoutInputNode[],
  hintDirection?: ManualSkeletonGroup["hintDirection"],
): AiLayoutGroup["direction"] {
  if (hintDirection && hintDirection !== "auto") return hintDirection;
  if (nodes.length < 2) return "column";

  const sortedByY = [...nodes].sort((a, b) => a.y - b.y || a.x - b.x);
  const bands: AiLayoutInputNode[][] = [];
  for (const n of sortedByY) {
    const nBottom = n.y + Math.max(1, n.h);
    const match = bands.find((b) => {
      const bTop = Math.min(...b.map((x) => x.y));
      const bBot = Math.max(...b.map((x) => x.y + Math.max(1, x.h)));
      return Math.min(bBot, nBottom) - Math.max(bTop, n.y) > 2;
    });
    if (match) match.push(n);
    else bands.push([n]);
  }

  if (bands.length === 1 && nodes.length >= 2) return "row";
  if (bands.length >= 2 && bands.some((b) => b.length >= 2)) return "wrap";
  return "column";
}

function buildManualSkeletonFallbackGroups(
  nodes: AiLayoutInputNode[],
  manualSkeleton: ManualSkeletonGroup[],
  sectionContext: TracingSectionContext,
): AiLayoutGroup[] {
  const rootTag: AiLayoutGroup["tag"] =
    sectionContext === "header"
      ? "header"
      : sectionContext === "footer"
        ? "footer"
        : "section";

  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const hasExplicitRoot = manualSkeleton.some((m) => !m.parentId);
  const seenNodes = new Set<string>();

  const groups: AiLayoutGroup[] = [];

  if (!hasExplicitRoot) {
    groups.push({
      id: "g_root",
      parentId: "",
      tag: rootTag,
      direction: "column",
      listPreset: "none",
      componentPreset: "none",
      libraryTemplateId: "none",
      libraryConfidence: "none",
      reason: "Root container created around manual skeleton (fallback)",
      slotBindings: [],
      activeDonorId: "",
      childDonorIds: [],
    });
  }

  const orderedManual = [...manualSkeleton].sort((a, b) => {
    if (Math.abs(a.y - b.y) > 10) return a.y - b.y;
    return a.x - b.x;
  });

  for (const box of orderedManual) {
    const validIds: string[] = [];
    for (const nid of box.containedNodeIds) {
      if (nodeById.has(nid) && !seenNodes.has(nid)) {
        seenNodes.add(nid);
        validIds.push(nid);
      }
    }

    const boxNodes = validIds
      .map((id) => nodeById.get(id))
      .filter((n): n is AiLayoutInputNode => Boolean(n));

    const resolvedTag: AiLayoutGroup["tag"] =
      box.hintTag &&
      box.hintTag !== "auto" &&
      VALID_GROUP_TAGS.has(box.hintTag as AiLayoutGroup["tag"])
        ? (box.hintTag as AiLayoutGroup["tag"])
        : !box.parentId && hasExplicitRoot
          ? rootTag
          : "div";

    groups.push({
      id: box.id,
      parentId: box.parentId || (hasExplicitRoot ? "" : "g_root"),
      tag: resolvedTag,
      direction: inferDirectionFromNodes(boxNodes, box.hintDirection),
      listPreset: "none",
      componentPreset: "none",
      libraryTemplateId: "none",
      libraryConfidence: "none",
      reason: "Manual skeleton group (geometric fallback)",
      slotBindings: [],
      activeDonorId: "",
      childDonorIds: validIds,
    });
  }

  const remainingNodes = nodes.filter((n) => !seenNodes.has(n.id));
  if (remainingNodes.length > 0 && groups.length > 0) {
    const root = groups.find((g) => !g.parentId) || groups[0];
    root.childDonorIds.push(...remainingNodes.map((n) => n.id));
  }

  return groups;
}

function buildGeometricFallbackGroups(
  nodes: AiLayoutInputNode[],
  sectionContext: TracingSectionContext,
): AiLayoutGroup[] {
  const rootTag: AiLayoutGroup["tag"] =
    sectionContext === "header"
      ? "header"
      : sectionContext === "footer"
        ? "footer"
        : "section";

  const sorted = [...nodes].sort((a, b) =>
    Math.abs(a.y - b.y) > 10 ? a.y - b.y : a.x - b.x,
  );

  const bands: Array<{
    minY: number;
    maxY: number;
    items: AiLayoutInputNode[];
  }> = [];

  for (const node of sorted) {
    const nTop = node.y;
    const nBottom = node.y + Math.max(1, node.h);
    const matchBand = bands.find((b) => {
      const overlap = Math.min(b.maxY, nBottom) - Math.max(b.minY, nTop);
      return overlap > -4 || Math.abs(b.minY - nTop) <= 12;
    });

    if (matchBand) {
      matchBand.items.push(node);
      matchBand.minY = Math.min(matchBand.minY, nTop);
      matchBand.maxY = Math.max(matchBand.maxY, nBottom);
    } else {
      bands.push({ minY: nTop, maxY: nBottom, items: [node] });
    }
  }

  const rootGroup: AiLayoutGroup = {
    id: "g1",
    parentId: "",
    tag: rootTag,
    direction: "column",
    listPreset: "none",
    componentPreset: "none",
    libraryTemplateId: "none",
    libraryConfidence: "none",
    slotBindings: [],
    activeDonorId: "",
    childDonorIds: [],
  };

  const groups: AiLayoutGroup[] = [rootGroup];
  let nextIdx = 2;

  for (const band of bands) {
    band.items.sort((a, b) => a.x - b.x);
    if (band.items.length === 1) {
      rootGroup.childDonorIds.push(band.items[0].id);
    } else {
      groups.push({
        id: `g${nextIdx++}`,
        parentId: "g1",
        tag: "div",
        direction: "row",
        listPreset: "none",
        componentPreset: "none",
        libraryTemplateId: "none",
        libraryConfidence: "none",
        slotBindings: [],
        activeDonorId: "",
        childDonorIds: band.items.map((it) => it.id),
      });
    }
  }

  return groups;
}

export async function generateWireframeLayoutAction(
  params: GenerateWireframeLayoutParams,
): Promise<GenerateWireframeLayoutResult> {
  if (!Array.isArray(params.nodes) || params.nodes.length === 0) {
    return {
      success: false,
      error: "No Figma nodes provided for AI layout",
    };
  }

  const sectionContext: TracingSectionContext = params.sectionContext || "auto";
  const manualSkeleton =
    Array.isArray(params.manualSkeleton) && params.manualSkeleton.length > 0
      ? params.manualSkeleton
      : undefined;

  const hasExplicitSelection = Array.isArray(params.allowedTemplateIds);
  const explicitTemplates = hasExplicitSelection
    ? Array.from(
        new Set(
          params.allowedTemplateIds!.map((id) => id.trim()).filter(Boolean),
        ),
      )
    : undefined;

  const matchLibrary =
    params.matchLibrary !== false &&
    (!hasExplicitSelection || explicitTemplates!.length > 0);
  const coreOnly = params.coreOnly === true;

  const traceMode: WireframeLayoutDebugTrace["mode"] = hasExplicitSelection
    ? explicitTemplates!.length > 0
      ? "selected"
      : "custom"
    : coreOnly
      ? "core"
      : "full";

  const candidates = matchLibrary
    ? await selectCandidateLibraryPatterns(
        params.nodes,
        sectionContext,
        48,
        hasExplicitSelection
          ? explicitTemplates
          : coreOnly
            ? CORE_LIBRARY_PATTERN_IDS
            : undefined,
        params.containerBoxes,
      )
    : [];
  const candidateIds = candidates.map((c) => c.id);
  const allowedTemplates = new Set(candidateIds);
  const patternById = new Map(candidates.map((c) => [c.id, c]));

  const apiKey = process.env.GEMINI_API_KEY?.replace(/^["']|["']$/g, "").trim();

  let lastError = "";

  if (apiKey) {
    const cleanImagePart = params.previewImage
      ? parseBase64Image(params.previewImage)
      : null;
    const annotatedImagePart = params.annotatedPreviewImage
      ? parseBase64Image(params.annotatedPreviewImage)
      : null;

    const parts: Array<{ text: string } | InlineImagePart> = [];
    if (cleanImagePart) parts.push(cleanImagePart);
    if (annotatedImagePart) parts.push(annotatedImagePart);

    const systemPrompt = buildSystemPrompt(
      allowedTemplates,
      Boolean(annotatedImagePart),
      Boolean(manualSkeleton),
    );
    const contextAddon = buildContextAddon(sectionContext, allowedTemplates);
    const libraryPromptBlock =
      candidates.length > 0
        ? `\nLIBRARY_CANDIDATES (match ONLY if visual + structural match is clear, otherwise "none"):\n${formatLibraryCandidatesForPrompt(candidates)}`
        : "";

    const fullSystemPrompt = [systemPrompt, contextAddon, libraryPromptBlock]
      .filter(Boolean)
      .join("\n");

    const boxesBlock =
      params.containerBoxes && params.containerBoxes.length > 0
        ? `\nCONTAINER_BOXES (background shapes, borders, input rectangles, card frames — dashed gray in Set-of-Mark):\n${JSON.stringify(params.containerBoxes.slice(0, 40))}\n`
        : "";

    const manualSkeletonBlock = manualSkeleton
      ? `\nMANUAL_SKELETON (user hand-drawn wrapper boxes — keep their hierarchy, match against ALL LIBRARY_CANDIDATES where appropriate, and refine boundaries if needed):\n${JSON.stringify(manualSkeleton)}\n`
      : "";

    const userPrompt = `
Section context: ${sectionContext}.
Viewport/container width: ${params.containerWidth || 1440}px.
Total nodes: ${params.nodes.length}.${
      cleanImagePart
        ? annotatedImagePart
          ? `\nAttached above: (1) clean section screenshot and (2) Set-of-Mark annotated screenshot with numbered boxes matching each node's "mark" field${manualSkeleton ? ' plus labeled manual skeleton boxes ("M1", "M2", ...)' : ""}.`
          : `\nAttached above: visual preview screenshot of the section.`
        : ""
    }
${boxesBlock}${manualSkeletonBlock}
Analyze these Figma nodes and ${manualSkeleton ? "verify/refine the manual skeleton into" : "group them into"} semantic layout containers:

${JSON.stringify(params.nodes)}
`;

    parts.push({ text: userPrompt });

    const body = {
      contents: [
        {
          role: "user",
          parts,
        },
      ],
      systemInstruction: {
        parts: [{ text: fullSystemPrompt }],
      },
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.2,
        responseSchema: {
          type: "OBJECT",
          properties: {
            groups: {
              type: "ARRAY",
              description: "Flat list of semantic layout containers",
              items: {
                type: "OBJECT",
                properties: {
                  id: {
                    type: "STRING",
                    description: "Unique group ID like M1, M2, g1, g2",
                  },
                  parentId: {
                    type: "STRING",
                    description:
                      "Parent group ID, or empty string '' for root group",
                  },
                  tag: {
                    type: "STRING",
                    enum: [
                      "section",
                      "div",
                      "ul",
                      "li",
                      "nav",
                      "header",
                      "footer",
                      "button",
                    ],
                  },
                  direction: {
                    type: "STRING",
                    enum: ["row", "column", "wrap", "none"],
                  },
                  listPreset: {
                    type: "STRING",
                    enum: ["none", "a", "a-i", "i-span", "a-i-span"],
                  },
                  componentPreset: {
                    type: "STRING",
                    enum: [
                      "none",
                      "menu-horisontal-active-point",
                      "burger",
                      "header-menu",
                      "search-f",
                      "search-small",
                    ],
                  },
                  reason: {
                    type: "STRING",
                    description:
                      "Short 1-sentence justification of why these elements belong together and why this libraryTemplateId (or none) was chosen",
                  },
                  libraryTemplateId: {
                    type: "STRING",
                    enum: ["none", ...candidateIds],
                    description:
                      "Matched template ID from LIBRARY_CANDIDATES, or 'none'",
                  },
                  libraryConfidence: {
                    type: "STRING",
                    enum: ["none", "medium", "high"],
                  },
                  activeDonorId: {
                    type: "STRING",
                    description:
                      "Exact input node ID of the visually active menu/tab item, or empty string '' if none",
                  },
                  childDonorIds: {
                    type: "ARRAY",
                    items: { type: "STRING" },
                    description:
                      "Exact IDs from input nodes placed directly in this group",
                  },
                },
                required: [
                  "id",
                  "parentId",
                  "tag",
                  "direction",
                  "listPreset",
                  "componentPreset",
                  "reason",
                  "libraryTemplateId",
                  "libraryConfidence",
                  "activeDonorId",
                  "childDonorIds",
                ],
              },
            },
          },
          required: ["groups"],
        },
      },
    };

    const { data: parsed, lastError: geminiErr } = await callGeminiJson<{
      groups?: AiLayoutGroup[];
    }>({
      apiKey,
      body,
      timeoutMs: 32000,
      validate: (res) => Array.isArray(res.groups) && res.groups.length > 0,
    });

    lastError = geminiErr;

    if (parsed && Array.isArray(parsed.groups)) {
      const groups = sanitizeAndReconcileGroups(
        parsed.groups,
        params.nodes,
        allowedTemplates,
        manualSkeleton,
        params.containerBoxes,
      );

      const nodesById = new Map(params.nodes.map((n) => [n.id, n]));
      const childrenByParent = new Map<string, AiLayoutGroup[]>();

      const rebuildChildrenIndex = () => {
        childrenByParent.clear();
        for (const g of groups) {
          const pid = g.parentId || "";
          const list = childrenByParent.get(pid) || [];
          list.push(g);
          childrenByParent.set(pid, list);
        }
      };

      rebuildChildrenIndex();

      const collectSubtreeIds = (group: AiLayoutGroup): string[] => {
        const ids = [...(group.childDonorIds || [])];
        for (const sub of childrenByParent.get(group.id) || []) {
          ids.push(...collectSubtreeIds(sub));
        }
        return Array.from(new Set(ids));
      };

      const isLeftVisualNode = (n: AiLayoutInputNode) =>
        (n.role === "image" && n.w >= 28 && n.h >= 28) ||
        (n.role === "svg" && n.w >= 36 && n.h >= 36);

      const hoistLeftVisualIntoRowImgLeft = (rowGroup: AiLayoutGroup) => {
        const directNodes = (rowGroup.childDonorIds || [])
          .map((id) => nodesById.get(id))
          .filter((n): n is AiLayoutInputNode => Boolean(n));
        if (directNodes.some(isLeftVisualNode)) return;

        const subGroups = childrenByParent.get(rowGroup.id) || [];
        const singleVisualWrapper = subGroups
          .map((sg) => {
            const subNodes = collectSubtreeIds(sg)
              .map((id) => nodesById.get(id))
              .filter((n): n is AiLayoutInputNode => Boolean(n));
            if (
              subNodes.length === 1 &&
              isLeftVisualNode(subNodes[0]) &&
              (childrenByParent.get(sg.id) || []).length === 0
            ) {
              return { sg, vis: subNodes[0] };
            }
            return null;
          })
          .filter(
            (x): x is { sg: AiLayoutGroup; vis: AiLayoutInputNode } =>
              x !== null,
          )
          .sort((a, b) => a.vis.x - b.vis.x)[0];

        if (singleVisualWrapper) {
          rowGroup.childDonorIds = Array.from(
            new Set([
              singleVisualWrapper.vis.id,
              ...(rowGroup.childDonorIds || []),
            ]),
          );
          const rmIdx = groups.findIndex(
            (g) => g.id === singleVisualWrapper.sg.id,
          );
          if (rmIdx !== -1) groups.splice(rmIdx, 1);
          rebuildChildrenIndex();
        }
      };

      if (
        allowedTemplates.has("features/row-img-left") &&
        sectionContext !== "header"
      ) {
        const groupById = new Map(groups.map((g) => [g.id, g]));
        const hasProtectedAncestor = (g: AiLayoutGroup): boolean => {
          let curPid = g.parentId;
          while (curPid) {
            const p = groupById.get(curPid);
            if (!p) break;
            if (
              p.libraryTemplateId === "features/row-img-left" ||
              p.libraryTemplateId === "cards/cards-grid"
            ) {
              return true;
            }
            curPid = p.parentId;
          }
          return false;
        };

        for (const g of [...groups]) {
          if (
            (g.libraryTemplateId && g.libraryTemplateId !== "none") ||
            g.direction !== "row" ||
            (g.tag !== "div" && g.tag !== "section" && g.tag !== "footer") ||
            hasProtectedAncestor(g)
          ) {
            continue;
          }

          const subGroups = childrenByParent.get(g.id) || [];
          const directNodes = (g.childDonorIds || [])
            .map((id) => nodesById.get(id))
            .filter((n): n is AiLayoutInputNode => Boolean(n));

          let leftVis: AiLayoutInputNode | null = null;
          let leftWrapperId: string | null = null;

          const directVisuals = directNodes
            .filter(isLeftVisualNode)
            .sort((a, b) => a.x - b.x);
          if (directVisuals.length > 0) {
            leftVis = directVisuals[0];
          } else {
            const wrapperCandidate = subGroups
              .map((sg) => {
                const subNodes = collectSubtreeIds(sg)
                  .map((id) => nodesById.get(id))
                  .filter((n): n is AiLayoutInputNode => Boolean(n));
                if (
                  subNodes.length === 1 &&
                  isLeftVisualNode(subNodes[0]) &&
                  (childrenByParent.get(sg.id) || []).length === 0
                ) {
                  return { sg, vis: subNodes[0] };
                }
                return null;
              })
              .filter(
                (x): x is { sg: AiLayoutGroup; vis: AiLayoutInputNode } =>
                  x !== null,
              )
              .sort((a, b) => a.vis.x - b.vis.x)[0];
            if (wrapperCandidate) {
              leftVis = wrapperCandidate.vis;
              leftWrapperId = wrapperCandidate.sg.id;
            }
          }

          if (!leftVis) continue;

          const allIdsInRow = collectSubtreeIds(g);
          const rightNodes = allIdsInRow
            .filter((id) => id !== leftVis!.id)
            .map((id) => nodesById.get(id))
            .filter((n): n is AiLayoutInputNode => Boolean(n));

          if (rightNodes.length === 0) continue;

          const hasTextRight = rightNodes.some(
            (n) =>
              (n.role === "text" || n.role === "action") &&
              Boolean((n.text || "").trim()),
          );
          if (!hasTextRight) continue;

          const rightMinX = Math.min(...rightNodes.map((n) => n.x));
          const rightMinY = Math.min(...rightNodes.map((n) => n.y));
          const rightMaxY = Math.max(...rightNodes.map((n) => n.y + n.h));
          const spanOverlap =
            Math.min(leftVis.y + leftVis.h + 48, rightMaxY) -
            Math.max(leftVis.y - 48, rightMinY);

          if (rightMinX >= leftVis.x + leftVis.w * 0.6 && spanOverlap > 0) {
            g.libraryTemplateId = "features/row-img-left";
            g.libraryConfidence = "medium";
            g.reason =
              "Left visual with right-side content on the same horizontal level";
            if (leftWrapperId) {
              g.childDonorIds = Array.from(
                new Set([leftVis.id, ...(g.childDonorIds || [])]),
              );
              const rmIdx = groups.findIndex(
                (item) => item.id === leftWrapperId,
              );
              if (rmIdx !== -1) groups.splice(rmIdx, 1);
              rebuildChildrenIndex();
            }
          }
        }
      }

      for (const g of groups) {
        if (g.libraryTemplateId === "features/row-img-left") {
          hoistLeftVisualIntoRowImgLeft(g);
        }
      }

      const stage1aMatched: WireframeLayoutDebugTrace["stage1aMatched"] = [];
      const stage1bRefined: WireframeLayoutDebugTrace["stage1bRefined"] = [];

      const libraryGroups = groups.filter(
        (g) =>
          Boolean(g.libraryTemplateId && g.libraryTemplateId !== "none") &&
          g.libraryConfidence !== "none",
      );

      const nonEmptyLibGroups: AiLayoutGroup[] = [];
      const emptyLibGroups: AiLayoutGroup[] = [];

      for (const lg of libraryGroups) {
        if (collectSubtreeIds(lg).length > 0) {
          nonEmptyLibGroups.push(lg);
        } else {
          emptyLibGroups.push(lg);
        }
      }

      const claimedByLibraries = new Set<string>();
      for (const lg of nonEmptyLibGroups) {
        for (const did of collectSubtreeIds(lg)) {
          claimedByLibraries.add(did);
        }
      }

      const processLibraryGroup = async (
        group: AiLayoutGroup,
        allowGlobalRecovery: boolean,
      ) => {
        const tplId = group.libraryTemplateId!;
        const subGroups = childrenByParent.get(group.id) || [];
        const hasNestedSubgroups = subGroups.length > 0;

        const useDirectIds =
          hasNestedSubgroups && tplId === "features/row-img-left";
        const baseIds = useDirectIds
          ? group.childDonorIds || []
          : collectSubtreeIds(group);

        let groupNodes = Array.from(new Set(baseIds))
          .map((id) => nodesById.get(id))
          .filter((n): n is AiLayoutInputNode => Boolean(n));

        let recoveredFromPool = false;
        if (
          groupNodes.length === 0 &&
          !hasNestedSubgroups &&
          allowGlobalRecovery
        ) {
          if (tplId === "features/soc" || tplId === "soc") {
            groupNodes = params.nodes.filter(
              (n) =>
                !claimedByLibraries.has(n.id) &&
                (n.role === "svg" ||
                  (n.role === "image" && n.w <= 64 && n.h <= 64)),
            );
          } else if (
            tplId === "features/ul-li-ul" ||
            tplId === "features/menu-horisontal" ||
            tplId === "features/header-menu"
          ) {
            groupNodes = params.nodes.filter(
              (n) =>
                !claimedByLibraries.has(n.id) &&
                (n.role === "text" || n.role === "action") &&
                Boolean((n.text || "").trim()),
            );
          } else if (
            tplId === "cards/cards-grid" ||
            tplId === "features/row-img-left" ||
            tplId === "sections/accordion" ||
            tplId === "inputs/search-f" ||
            tplId === "inputs/search-small" ||
            tplId === "inputs/range-wrap-js"
          ) {
            groupNodes = params.nodes.filter(
              (n) => !claimedByLibraries.has(n.id),
            );
          }
          recoveredFromPool = groupNodes.length > 0;
        }

        stage1aMatched.push({
          groupId: group.id,
          templateId: tplId,
          nodeCount: groupNodes.length,
        });

        const refined = await refineLibraryGroupSlots({
          apiKey,
          templateId: tplId,
          pattern: patternById.get(tplId),
          groupNodes,
          hasNestedSubgroups,
          containerBoxes: params.containerBoxes,
          previewImagePart: cleanImagePart,
          annotatedImagePart,
        });

        stage1bRefined.push({
          groupId: group.id,
          templateId: tplId,
          valid: refined.valid,
          summary: group.reason
            ? `${refined.summary} | ${group.reason}`
            : refined.summary,
        });

        if (refined.valid) {
          group.slotBindings = refined.slotBindings;
          if (refined.gridColumns !== undefined) {
            group.gridColumns = refined.gridColumns;
          }
          if (refined.activeDonorId !== undefined) {
            group.activeDonorId = refined.activeDonorId;
          }
          const claimed = new Set(
            refined.slotBindings.flatMap((sb) => sb.donorIds),
          );
          for (const cid of claimed) claimedByLibraries.add(cid);

          if (recoveredFromPool && claimed.size > 0) {
            for (const g of groups) {
              if (g.id === group.id) continue;
              g.childDonorIds = g.childDonorIds.filter(
                (id) => !claimed.has(id),
              );
            }
            group.childDonorIds = Array.from(claimed);
          }
        } else {
          group.libraryTemplateId = "none";
          group.libraryConfidence = "none";
          group.slotBindings = [];
        }
      };

      await Promise.all(
        nonEmptyLibGroups.map((group) => processLibraryGroup(group, false)),
      );

      const RECOVERY_PRIORITY: Record<string, number> = {
        "features/ul-li-ul": 1,
        "cards/cards-grid": 1,
        "features/row-img-left": 2,
        "sections/accordion": 2,
        "features/soc": 2,
        soc: 2,
        "inputs/search-f": 2,
        "inputs/range-wrap-js": 2,
        "inputs/search-small": 3,
        "features/menu-horisontal": 3,
        "features/header-menu": 3,
      };
      emptyLibGroups.sort(
        (a, b) =>
          (RECOVERY_PRIORITY[a.libraryTemplateId || ""] ?? 99) -
          (RECOVERY_PRIORITY[b.libraryTemplateId || ""] ?? 99),
      );
      for (const group of emptyLibGroups) {
        await processLibraryGroup(group, true);
      }

      const matchedTemplates = groups
        .filter(
          (
            g,
          ): g is AiLayoutGroup & {
            libraryTemplateId: string;
            libraryConfidence: "high" | "medium";
          } =>
            Boolean(g.libraryTemplateId && g.libraryTemplateId !== "none") &&
            (g.libraryConfidence === "high" ||
              g.libraryConfidence === "medium"),
        )
        .map((g) => ({
          groupId: g.id,
          templateId: g.libraryTemplateId,
          confidence: g.libraryConfidence,
        }));

      const manualNote = manualSkeleton
        ? `Ручной скелет (${manualSkeleton.length} рам.) → `
        : "";

      const debugTrace: WireframeLayoutDebugTrace = {
        mode: traceMode,
        selectedTemplates: explicitTemplates,
        stage1aSummary: `${manualNote}Групп: ${groups.length}, кандидатов-паттернов: ${stage1aMatched.length}`,
        stage1aMatched,
        stage1bRefined,
      };

      return {
        success: true,
        groups,
        matchedTemplates,
        debugTrace,
        usedFallback: false,
      };
    }
  } else {
    lastError = "GEMINI_API_KEY is not defined in environment variables (.env)";
  }

  const rawFallbackGroups = manualSkeleton
    ? buildManualSkeletonFallbackGroups(
        params.nodes,
        manualSkeleton,
        sectionContext,
      )
    : buildGeometricFallbackGroups(params.nodes, sectionContext);

  const fallbackGroups = sanitizeAndReconcileGroups(
    rawFallbackGroups,
    params.nodes,
    allowedTemplates,
    manualSkeleton,
  );

  return {
    success: true,
    groups: fallbackGroups,
    matchedTemplates: [],
    debugTrace: {
      mode: traceMode,
      selectedTemplates: explicitTemplates,
      stage1aSummary: manualSkeleton
        ? `Fallback по ручному скелету (${manualSkeleton.length} рам.): ${lastError || "Gemini недоступен"}`
        : `Fallback (геометрический): ${lastError || "Gemini недоступен"}`,
      stage1aMatched: [],
      stage1bRefined: [],
    },
    usedFallback: true,
    warning:
      lastError ||
      "Gemini временно недоступен — применён геометрический авто-лейаут",
  };
}