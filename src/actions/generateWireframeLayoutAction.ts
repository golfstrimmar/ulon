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
  if (allowedTemplates.has("sections/tabs")) {
    examples.push('horizontal tabs "sections/tabs"');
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
  const examplesNote =
    examples.length > 0 ? ` (e.g. ${examples.join(", ")})` : "";

  const cardsGridRule = allowedTemplates.has("cards/cards-grid")
    ? `\n   - For "cards/cards-grid": look for 2+ repeating composite cards (each card has 2+ distinct parts such as image/icon + title + description, or title + description + button, with matching typography/sizes/boxes). Do NOT include section headings above the grid inside the cards-grid group.`
    : "";

  const tabsRule = allowedTemplates.has("sections/tabs")
    ? `\n   - For "sections/tabs": look for a horizontal row of 2-6 tab buttons at the top (text-only or icon+text, with one button visually active/highlighted by fill, border, underline, accent color, or bold font in styleSummary) immediately above ONE visible active tab content panel. Exclude any section heading/subtitle above the tab bar from the tabs group (keep it in the parent section). Inside the active tab panel below the buttons, preserve rich inner structure: if it contains a nested pattern (e.g. "cards/cards-grid", "features/row-img-left", or a slider) or multi-column/row blocks, keep those as child groups with parentId set to the "sections/tabs" group ID; put the tab button nodes (and any simple pane nodes) directly in the "sections/tabs" group.`
    : "";

  const rowImgLeftRule = allowedTemplates.has("features/row-img-left")
    ? `\n   - For "features/row-img-left": look for a horizontal two-column block (standalone, in a footer, stacked in a list, or inside an open tab panel) with ONE image or large visual/logo on the LEFT and a right-hand content column on the RIGHT (which can hold heading/paragraphs/meta/CTA OR nested groups like link columns, social icons, and bottom texts). Put the left image node (and any direct flat right-side nodes) into ONE "div" group with "libraryTemplateId": "features/row-img-left", "libraryConfidence": "high", and keep any nested patterns on the right (like "features/ul-li-ul", "features/soc", "features/menu-horisontal", or inner rows) as child groups with "parentId" pointing to the "features/row-img-left" group ID. If multiple such rows are stacked vertically, create a separate "features/row-img-left" group for EACH row. Do NOT use this when the image is on the right or on top of the text.`
    : "";

  const searchFLibHint = allowedTemplates.has("inputs/search-f")
    ? ` Also set "libraryTemplateId": "inputs/search-f", "libraryConfidence": "high".`
    : "";
  const searchSmallLibHint = allowedTemplates.has("inputs/search-small")
    ? ` Also set "libraryTemplateId": "inputs/search-small", "libraryConfidence": "high".`
    : "";

  const visionNote = hasAnnotatedImage
    ? `Two screenshots of the section are provided:
- Image 1 (clean): shows true colors, backgrounds, borders, active tab highlights, and typography contrast.
- Image 2 (Set-of-Mark): shows colored bounding boxes and exact numeric "mark" badges matching each node's "mark" field in JSON. Always use "mark", "styleSummary", "parentFrameId", "svgKind", and CONTAINER_BOXES together for sharp, unambiguous grouping.`
    : `Inspect the attached screenshot together with each node's "styleSummary", "parentFrameId", "svgKind", coordinates, and CONTAINER_BOXES.`;

  const rule8 = hasLibrary
    ? `8. Internal Library Matching ("libraryTemplateId", "libraryConfidence") & Disambiguation:
   - Compare BOTH screenshots + "styleSummary" + "parentFrameId" + CONTAINER_BOXES against LIBRARY_CANDIDATES.
   - Set "libraryTemplateId" on the exact container group${examplesNote} ONLY when visual appearance, geometry, and expected parts genuinely match.${cardsGridRule}${tabsRule}${rowImgLeftRule}
   - DISAMBIGUATION RULES (never confuse these):
     * "sections/tabs" vs "features/header-menu" / "features/menu-horisontal": "tabs" ALWAYS sits directly above a visible content panel and has 1 active/highlighted tab button; menus have NO content panel beneath them.
     * "features/ul-li-ul" vs "features/menu-horisontal": "ul-li-ul" has 2+ side-by-side columns each with a heading + vertical links underneath; "menu-horisontal" is ONE horizontal row of links on the same Y line.
     * "cards/cards-grid" vs "features/ul-li-ul" / "sections/tabs" / "features/row-img-left": "cards-grid" has 2+ repeating composite cards of similar size; do NOT classify plain link columns, tab bars, or a single image-left split row as cards-grid.
     * "inputs/search-f" vs "inputs/search-small": "search-f" MUST have an elongated input box (w >= 90px in CONTAINER_BOXES) or placeholder text; bare magnifying glass icon with no input box is "search-small".
     * "sections/accordion" vs menus/lists: "accordion" has 2+ vertically stacked rows with small chevron/plus SVG icons ("svgKind": "chevron") on the right side.
   - Set "libraryConfidence" to "high" or "medium", and write a concise 1-sentence "reason" explaining WHY this group got its layout/template.
   - If no template fits cleanly, set "libraryTemplateId": "none", "libraryConfidence": "none" — NEVER force a template onto arbitrary or standalone blocks.`
    : `8. Internal Library Matching ("libraryTemplateId", "libraryConfidence"):
   - No library templates are enabled for this run. Always set "libraryTemplateId": "none" and "libraryConfidence": "none" on every group, and explain the layout grouping in "reason".`;

  return `
You are a Senior Frontend & UI Layout Architect.
Your job is to group flat Figma elements (with 1x screen coordinates x, y, w, h, tag, role, text, fontClass, styleSummary, svgKind, parentFrameId) into a clean semantic HTML layout tree${hasLibrary ? " AND accurately match UI patterns against our internal component library" : ""}.
${visionNote}

RULES:
1. Output a FLAT array "groups" representing containers using "id" (e.g. "g1", "g2") and "parentId" ("" for root).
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
7. Buttons (<button>):
   - When a short label (or icon + text) sits inside a colored/bordered box in CONTAINER_BOXES that differs from the section background, group them into a container with tag "button" and direction "row".
   Search Inputs ("search-f" vs "search-small"):
   - "search-f": search icon paired with an elongated input box in CONTAINER_BOXES and/or placeholder text -> componentPreset "search-f"${searchFLibHint}.
   - "search-small": standalone search icon with NO input box -> componentPreset "search-small"${searchSmallLibHint}.
${rule8}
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
        `"features/row-img-left" if the footer has an image/logo on the left and a content column on the right (keep nested groups like link columns or social icons as children with parentId pointing to the row-img-left group)`,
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
    faq: `SECTION CONTEXT: FAQ / ACCORDION / TABS. Look closely for vertical collapsible rows with chevron/plus icons on the right ("sections/accordion", "sections/tab-uno") or horizontal/vertical tab switches ("sections/tabs", "sections/tabs-horisontal").`,
    form: `SECTION CONTEXT: FORM / INPUTS. Identify the outer form ("forms/contact-form", "forms/form-request", "forms/shild") AND nested controls ("inputs/input-field", "inputs/f-check", "inputs/fieldset-radio", "sections/custom-select").`,
    slider: `SECTION CONTEXT: SLIDER / CAROUSEL. Look at the visual preview for arrows, dots, horizontal card strips ("sliders/carousel", "sliders/swiper-center-scale"), main photo + thumbnails ("sliders/double-slider"), or hero banner slides ("sliders/bunner-slider").`,
    gallery: `SECTION CONTEXT: GALLERY / GRID. Look for category filter pills/buttons above cards ("galleryes/gallery", "galleryes/gallery-popup") or a Load More button below cards ("cards/cards-more").`,
  };

  return staticAddons[sectionContext] || "";
}

function sanitizeAndReconcileGroups(
  rawGroups: AiLayoutGroup[],
  inputNodes: AiLayoutInputNode[],
  allowedTemplates: Set<string>,
): AiLayoutGroup[] {
  const validInputIds = new Set(inputNodes.map((n) => n.id));
  const seenDonors = new Set<string>();

  const cleaned = rawGroups.map((g) => {
    const uniqueDonors: string[] = [];
    for (const id of g.childDonorIds || []) {
      if (validInputIds.has(id) && !seenDonors.has(id)) {
        seenDonors.add(id);
        uniqueDonors.push(id);
      }
    }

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

    return {
      ...g,
      libraryTemplateId: isValidTpl ? rawTpl : "none",
      libraryConfidence: confidence as "high" | "medium" | "none",
      slotBindings,
      childDonorIds: uniqueDonors,
    };
  });

  const missingIds = inputNodes
    .map((n) => n.id)
    .filter((id) => !seenDonors.has(id));

  if (missingIds.length > 0 && cleaned.length > 0) {
    const rootGroup = cleaned.find((g) => !g.parentId) || cleaned[0];
    rootGroup.childDonorIds.push(...missingIds);
  }

  return cleaned;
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
  const hasExplicitSelection = Array.isArray(params.allowedTemplateIds);
  const explicitTemplates = hasExplicitSelection
    ? Array.from(
        new Set(
          params.allowedTemplateIds!
            .map((id) => id.trim())
            .filter(Boolean),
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
        24,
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

    const userPrompt = `
Section context: ${sectionContext}.
Viewport/container width: ${params.containerWidth || 1440}px.
Total nodes: ${params.nodes.length}.${
      cleanImagePart
        ? annotatedImagePart
          ? `\nAttached above: (1) clean section screenshot and (2) Set-of-Mark annotated screenshot with numbered boxes matching each node's "mark" field.`
          : `\nAttached above: visual preview screenshot of the section.`
        : ""
    }
${boxesBlock}
Analyze these Figma nodes and group them into semantic layout containers:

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
                    description: "Unique group ID like g1, g2, g3",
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
      );

      const nodesById = new Map(params.nodes.map((n) => [n.id, n]));
      const childrenByParent = new Map<string, AiLayoutGroup[]>();
      for (const g of groups) {
        const pid = g.parentId || "";
        const list = childrenByParent.get(pid) || [];
        list.push(g);
        childrenByParent.set(pid, list);
      }

      const collectSubtreeIds = (group: AiLayoutGroup): string[] => {
        const ids = [...(group.childDonorIds || [])];
        for (const sub of childrenByParent.get(group.id) || []) {
          ids.push(...collectSubtreeIds(sub));
        }
        return Array.from(new Set(ids));
      };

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
          hasNestedSubgroups &&
          (tplId === "features/row-img-left" || tplId === "sections/tabs");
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
            tplId === "sections/tabs" ||
            tplId === "features/row-img-left" ||
            tplId === "sections/accordion" ||
            tplId === "inputs/search-f" ||
            tplId === "inputs/search-small"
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
        "sections/tabs": 2,
        "features/row-img-left": 2,
        "sections/accordion": 2,
        "features/soc": 2,
        soc: 2,
        "inputs/search-f": 2,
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

      const debugTrace: WireframeLayoutDebugTrace = {
        mode: traceMode,
        selectedTemplates: explicitTemplates,
        stage1aSummary: `Групп: ${groups.length}, кандидатов-паттернов: ${stage1aMatched.length}`,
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

  const fallbackGroups = sanitizeAndReconcileGroups(
    buildGeometricFallbackGroups(params.nodes, sectionContext),
    params.nodes,
    allowedTemplates,
  );

  return {
    success: true,
    groups: fallbackGroups,
    matchedTemplates: [],
    debugTrace: {
      mode: traceMode,
      selectedTemplates: explicitTemplates,
      stage1aSummary: `Fallback (геометрический): ${lastError || "Gemini недоступен"}`,
      stage1aMatched: [],
      stage1bRefined: [],
    },
    usedFallback: true,
    warning:
      lastError ||
      "Gemini временно недоступен — применён геометрический авто-лейаут",
  };
}