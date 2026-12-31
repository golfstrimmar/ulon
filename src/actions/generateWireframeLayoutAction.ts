// actions/generateWireframeLayoutAction.ts

"use server";

import { callGeminiJson } from "./ai/geminiClient";
import {
  CORE_LIBRARY_PATTERN_IDS,
  formatLibraryCandidatesForPrompt,
  selectCandidateLibraryPatterns,
} from "./ai/library/libraryPatterns";
import { refineLibraryGroupSlots } from "./ai/library/refineLibraryGroup";

export interface AiLayoutInputNode {
  id: string;
  tag: string;
  role: "image" | "svg" | "action" | "text";
  text?: string;
  fontClass?: string;
  hint?: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export type TracingSectionContext =
  "auto" | "header" | "hero" | "faq" | "form" | "gallery" | "slider" | "footer";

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

function parseBase64Image(
  dataUri: string,
): { mimeType: string; data: string } | null {
  const commaIdx = dataUri.indexOf(",");
  if (dataUri.startsWith("data:") && commaIdx !== -1) {
    const meta = dataUri.slice(5, commaIdx);
    const mimeType = (meta.split(";")[0] || "image/jpeg").toLowerCase();
    // Gemini inlineData не принимает image/svg+xml
    if (mimeType === "image/svg+xml") return null;
    const data = dataUri.slice(commaIdx + 1).trim();
    return data ? { mimeType, data } : null;
  }
  if (/^[A-Za-z0-9+/=]+$/.test(dataUri.trim().slice(0, 100))) {
    return { mimeType: "image/jpeg", data: dataUri.trim() };
  }
  return null;
}

function buildSystemPrompt(allowedTemplates: Set<string>): string {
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
    examples.push('an image-left + text-right row "features/row-img-left"');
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
    ? `\n   - For "sections/tabs": look for a horizontal row of 2-6 tab buttons at the top (text-only or icon+text, with one button visually active/highlighted by fill, border, underline, or accent color) immediately above ONE visible active tab content panel. Exclude any section heading/subtitle above the tab bar from the tabs group (keep it in the parent section). Inside the active tab panel below the buttons, preserve rich inner structure: if it contains a nested pattern (e.g. "cards/cards-grid" or a "sliders/*" slider) or multi-column/row blocks, keep those as child groups with parentId set to the "sections/tabs" group ID; put the tab button nodes (and any simple pane nodes) directly in the "sections/tabs" group.`
    : "";

  const rowImgLeftRule = allowedTemplates.has("features/row-img-left")
    ? `\n   - For "features/row-img-left": look for a horizontal two-column block (standalone, stacked in a list, or inside an open tab panel) with ONE image on the LEFT and a vertical stack of text elements on the RIGHT (heading, description, optional short meta/label, optional CTA button). Group ALL nodes of that single row (the left image + right text/button nodes + optional row background box) into ONE "div" group with "libraryTemplateId": "features/row-img-left", "libraryConfidence": "high". If multiple such rows are stacked vertically, create a separate "features/row-img-left" group for EACH row. Do NOT use this when the image is on the right or on top of the text, and do NOT include any overall section heading above the row(s).`
    : "";

  const searchFLibHint = allowedTemplates.has("inputs/search-f")
    ? ` Also set "libraryTemplateId": "inputs/search-f", "libraryConfidence": "high".`
    : "";
  const searchSmallLibHint = allowedTemplates.has("inputs/search-small")
    ? ` Also set "libraryTemplateId": "inputs/search-small", "libraryConfidence": "high".`
    : "";

  const rule8 = hasLibrary
    ? `8. Internal Library Matching ("libraryTemplateId", "libraryConfidence"):
   - Compare the visual preview image AND the node structure against the provided LIBRARY_CANDIDATES list.
   - Set "libraryTemplateId" to the matching template ID on the exact container group${examplesNote} ONLY when both visual appearance and expected parts genuinely match.${cardsGridRule}${tabsRule}${rowImgLeftRule}
   - Set "libraryConfidence" to "high" (unmistakable visual + structural match) or "medium" (strong structural match with minor differences).
   - If no template fits cleanly (for example, standalone logo, copyright text, single phone/email link, divider), set "libraryTemplateId": "none", "libraryConfidence": "none" — NEVER force a template onto standalone single nodes.
   - Do NOT compute detailed slotBindings on this step (a dedicated refinement pass will map slots after grouping). Keep all input donor IDs assigned in "childDonorIds" according to rule 2.`
    : `8. Internal Library Matching ("libraryTemplateId", "libraryConfidence"):
   - No library templates are enabled for this run. Always set "libraryTemplateId": "none" and "libraryConfidence": "none" on every group.`;

  return `
You are a Senior Frontend & UI Layout Architect.
Your job is to group flat Figma elements (with 1x screen coordinates x, y, w, h, tag, role, text, fontClass) into a clean semantic HTML layout tree${hasLibrary ? " AND match repeating/interactive UI patterns against our internal component library" : ""}.
When a visual preview screenshot of the section is provided in the input, carefully inspect BOTH the visual screenshot and the geometric nodes list before deciding grouping${hasLibrary ? " and library matches" : ""}.

RULES:
1. Output a FLAT array "groups" representing containers using "id" (e.g. "g1", "g2") and "parentId" ("" for root).
2. Place EVERY input node ID into "childDonorIds" of EXACTLY ONE group. Never invent new donor IDs, never duplicate an ID across groups, and never omit any input node ID.
3. Semantic Lists (<ul> / <li>):
   - Identify groups of repeating or semantically related list items: navigation links, feature blocks, cards, pricing plans, steps, grid items, testimonials, FAQ items, icon+text rows.
   - Cards/items inside the SAME <ul> MAY have slightly different inner content. If they visually and semantically form a series/grid/list of items in the section, group them into ONE <ul> with separate <li> groups inside.
   - NEVER put a section heading (h1/h2 above the list) or intro paragraph or standalone CTA button below the list inside <ul> — keep them outside <ul> as siblings inside the parent <section>/<div>.
   - Choose "direction" for <ul>: "row" (one horizontal line), "column" (vertical stack), "wrap" (2D grid).
   - Choose "listPreset" for <ul> ONLY when each <li> is a simple menu/nav/feature item: "a", "a-i", "i-span", "a-i-span", or "none" (always "none" for rich cards with headings + descriptions or images).
4. Layout Containers (<div> / <section> / <header> / <footer> / <nav>):
   - Create a root "section" (or "header"/"footer") group when appropriate.
   - When distinct blocks sit side-by-side (left column + right column), create a parent "div" with direction "row" and child column "div" groups with direction "column".
   - Do not create redundant empty wrapper groups that contain nothing and have no child groups.
5. Keep ordering natural (top-to-bottom, left-to-right).
6. Buttons (<button>):
   - Identify buttons where a short text label (or icon + text) sits inside/on a colored or bordered background that differs from the section background and text color, with inner padding. Group background and label into a container with tag "button" and direction "row".
7. Search Inputs ("search-f" vs "search-small"):
   - "search-f": magnifying glass icon paired with an elongated input box/border/background and/or placeholder text. Group all parts into ONE "div" with componentPreset "search-f".${searchFLibHint}
   - "search-small": standalone magnifying glass icon with NO elongated input box. Wrap it in its OWN "div" with componentPreset "search-small".${searchSmallLibHint}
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
Apply these header-specific rules:
1. Root container & Multi-tier Headers (1, 2, or 3 rows):
   - Single-row header: use tag "header" with direction "row" as the root group.
   - Multi-tier header (2 or 3 stacked horizontal bars, e.g. top contact/info/utility bar, main logo+nav+actions row, bottom category/search strip): use tag "header" with direction "column" as the root group, and wrap each horizontal tier top-to-bottom in its own "div" group with direction "row".
2. Separate header zones cleanly inside each row:
   - Logo / Brand: keep logo image/svg + brand text in its own "a" or "div" container, NEVER inside navigation <ul>.
   - Main Navigation Menu: wrap horizontal navigation links in <nav> -> <ul> -> <li> items with direction "row".
   - Actions / Utility blocks: CTA buttons, search, cart/profile icons, phone/contacts, language switchers go in separate "div" groups (direction "row") OUTSIDE navigation <ul>.
3. Horizontal Navigation Menu:
   - Group horizontal navigation links with matching typography into ONE "ul" group (direction: "row", listPreset: "a", componentPreset: "header-menu", libraryTemplateId: ${headerTpl}${headerTplConfidence}).${burgerNote}
   - Inspect the visual screenshot: if one navigation link is visually highlighted as active, set "activeDonorId" to that link's exact input node ID, else "".
`;
  }

  if (sectionContext === "footer") {
    const footerRules: string[] = [
      '1. Root container: Use tag "footer" (with direction "column") as the root group.',
    ];
    let idx = 2;
    if (allowedTemplates.has("features/ul-li-ul")) {
      footerRules.push(
        `${idx++}. Multi-column link directory ("features/ul-li-ul"):\n   - If you see 2 or more side-by-side columns where each column has a category heading on top and vertical links underneath, group ALL of those columns together under ONE parent "ul" group (direction: "row") and set its "libraryTemplateId": "features/ul-li-ul" and "libraryConfidence": "high".`,
      );
    }
    if (allowedTemplates.has("features/soc")) {
      footerRules.push(
        `${idx++}. Social media icons strip ("features/soc"):\n   - If you see a compact horizontal row of 2 or more small SVG icons (social networks like Telegram, VK, YouTube, Instagram, X, WhatsApp, etc.), group those SVG/icon nodes into ONE "ul" group (direction: "row"), put their exact input node IDs into "childDonorIds" of this group, and set "libraryTemplateId": "features/soc", "libraryConfidence": "high".`,
      );
    }
    if (allowedTemplates.has("features/menu-horisontal")) {
      footerRules.push(
        `${idx++}. Horizontal links bar ("features/menu-horisontal"):\n   - If you see ANY horizontal row of 2 or more short navigation, category, or legal text links (e.g. "Политика конфиденциальности", "Условия", "О компании", "Контакты", or top-row footer nav links) sitting on roughly the same Y coordinate, group them into ONE "ul" group (direction: "row"), put their exact IDs into "childDonorIds", and set "libraryTemplateId": "features/menu-horisontal", "libraryConfidence": "high". Do NOT leave horizontal link strips as ungrouped custom text nodes.`,
      );
    }
    footerRules.push(
      `${idx}. Standalone elements (brand logo, tagline, copyright text, single phone/email, CTA button) keep "libraryTemplateId": "none".`,
    );
    return `\nSECTION CONTEXT: FOOTER (Website Footer)\nApply these footer-specific rules:\n${footerRules.join("\n")}\n`;
  }

  if (allowedTemplates.size === 0) {
    return "";
  }

  const staticAddons: Partial<Record<TracingSectionContext, string>> = {
    faq: `SECTION CONTEXT: FAQ / ACCORDION / TABS. Pay close attention to collapsible rows with chevron/plus icons ("sections/accordion", "sections/tab-uno") or tab switches ("sections/tabs", "sections/tabs-horisontal").`,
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

  // Если AI случайно пропустил какие-то входные ноды — добавляем их в root-группу, чтобы ничего не потерялось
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

  // Группируем элементы в горизонтальные полосы по перекрытию Y-координат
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
      )
    : [];
  const candidateIds = candidates.map((c) => c.id);
  const allowedTemplates = new Set(candidateIds);
  const patternById = new Map(candidates.map((c) => [c.id, c]));

  const apiKey = process.env.GEMINI_API_KEY?.replace(/^["']|["']$/g, "").trim();

  let lastError = "";

  if (apiKey) {
    const parts: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [];

    if (params.previewImage) {
      const imgInfo = parseBase64Image(params.previewImage);
      if (imgInfo) {
        parts.push({
          inlineData: {
            mimeType: imgInfo.mimeType,
            data: imgInfo.data,
          },
        });
      }
    }

    const systemPrompt = buildSystemPrompt(allowedTemplates);
    const contextAddon = buildContextAddon(sectionContext, allowedTemplates);
    const libraryPromptBlock =
      candidates.length > 0
        ? `\nLIBRARY_CANDIDATES (match ONLY if visual + structural match is clear, otherwise "none"):\n${formatLibraryCandidatesForPrompt(candidates)}`
        : "";

    const fullSystemPrompt = [systemPrompt, contextAddon, libraryPromptBlock]
      .filter(Boolean)
      .join("\n");

    const userPrompt = `
Section context: ${sectionContext}.
Viewport/container width: ${params.containerWidth || 1440}px.
Total nodes: ${params.nodes.length}.${params.previewImage ? `\nA visual preview screenshot of the section is attached above. Compare BOTH the visual screenshot and node coordinates against ${candidates.length > 0 ? "LIBRARY_CANDIDATES and " : ""}semantic layout rules.` : ""}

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
        temperature: 0.25,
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

      // Подготовка карты нод и дерева для Этапа 1B (уточнение структуры библиотечных групп)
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

      const previewImagePart = parts.find(
        (p): p is { inlineData: { mimeType: string; data: string } } =>
          "inlineData" in p,
      );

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
        const subtreeIds = collectSubtreeIds(group);
        let groupNodes = subtreeIds
          .map((id) => nodesById.get(id))
          .filter((n): n is AiLayoutInputNode => Boolean(n));

        let recoveredFromPool = false;
        if (groupNodes.length === 0 && allowGlobalRecovery) {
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
          } else if (tplId === "cards/cards-grid") {
            groupNodes = params.nodes.filter(
              (n) => !claimedByLibraries.has(n.id),
            );
          } else if (tplId === "sections/tabs") {
            groupNodes = params.nodes.filter(
              (n) => !claimedByLibraries.has(n.id),
            );
          } else if (tplId === "features/row-img-left") {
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
          previewImagePart,
        });

        stage1bRefined.push({
          groupId: group.id,
          templateId: tplId,
          valid: refined.valid,
          summary: refined.summary,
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
          // Откат в обычную кастомную сборку, если внутренняя структура не подтвердилась
          group.libraryTemplateId = "none";
          group.libraryConfidence = "none";
          group.slotBindings = [];
        }
      };

      // 1. Сначала параллельно уточняем группы, у которых уже есть свои ноды
      await Promise.all(
        nonEmptyLibGroups.map((group) => processLibraryGroup(group, false)),
      );

      // 2. Пустые библиотечные группы (модель наметила паттерн по скриншоту, но оставила ID в g1)
      // уточняем последовательно по приоритету, чтобы не конфликтовать за одни и те же ноды
      const RECOVERY_PRIORITY: Record<string, number> = {
        "features/ul-li-ul": 1,
        "cards/cards-grid": 1,
        "sections/tabs": 2,
        "features/row-img-left": 2,
        "features/soc": 2,
        soc: 2,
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

  // Геометрический fallback на случай 503/недоступности Gemini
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
