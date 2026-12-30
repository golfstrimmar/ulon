// actions/generateWireframeLayoutAction.ts

"use server";

import { callGeminiJson } from "./ai/geminiClient";
import {
  formatLibraryCandidatesForPrompt,
  selectCandidateLibraryPatterns,
} from "./ai/library/libraryPatterns";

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
}

export interface GenerateWireframeLayoutResult {
  success: boolean;
  groups?: AiLayoutGroup[];
  matchedTemplates?: Array<{
    groupId: string;
    templateId: string;
    confidence: "high" | "medium";
  }>;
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

const SYSTEM_PROMPT = `
You are a Senior Frontend & UI Layout Architect.
Your job is to group flat Figma elements (with 1x screen coordinates x, y, w, h, tag, role, text, fontClass) into a clean semantic HTML layout tree AND match repeating/interactive UI patterns against our internal component library.
When a visual preview screenshot of the section is provided in the input, carefully inspect BOTH the visual screenshot and the geometric nodes list before deciding grouping and library matches.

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
   - "search-f": magnifying glass icon paired with an elongated input box/border/background and/or placeholder text. Group all parts into ONE "div" with componentPreset "search-f".
   - "search-small": standalone magnifying glass icon with NO elongated input box. Wrap it in its OWN "div" with componentPreset "search-small".
8. Internal Library Matching ("libraryTemplateId", "libraryConfidence", "slotBindings"):
   - Compare the visual preview image AND the node structure against the provided LIBRARY_CANDIDATES list.
   - Set "libraryTemplateId" to the matching template ID on the exact container group (root section OR nested sub-group like a form, accordion, tabs, review grid, checkbox, select, social icons) ONLY when both visual appearance and expected parts genuinely match.
   - Set "libraryConfidence" to "high" (unmistakable visual + structural match) or "medium" (strong structural match with minor differences).
   - If no template fits cleanly, set "libraryTemplateId": "none", "libraryConfidence": "none", and "slotBindings": [] — NEVER force a wrong template on unrelated layout.
   - When matched ("libraryTemplateId" != "none"), populate "slotBindings" mapping each template slot name (e.g. "title", "item_titles", "item_bodies", "tab_labels", "tab_contents", "images", "label", "placeholder", "submit") to the exact input donor IDs belonging to that slot (in visual reading order). Note: all input IDs must STILL remain assigned in "childDonorIds" of groups according to rule 2.
`;

const HEADER_CONTEXT_PROMPT = `
SECTION CONTEXT: HEADER (Website Top Navigation Bar)
Apply these header-specific rules:
1. Root container: Use tag "header" (with direction "row") as the root group.
2. Separate header zones cleanly:
   - Logo / Brand (left): keep logo image/svg + brand text in its own "a" or "div" container, NEVER inside navigation <ul>.
   - Main Navigation Menu: wrap navigation links in <nav> -> <ul> -> <li> items with direction "row".
   - Right-side Actions: CTA buttons, search, cart/profile icons, language switchers in a separate "div" (direction "row") OUTSIDE navigation <ul>.
3. Component Preset for Horizontal Navigation Menu:
   - Group horizontal text links with matching typography into ONE "ul" group (direction: "row", listPreset: "a", componentPreset: "header-menu", libraryTemplateId: "features/header-menu").
   - Inspect the visual screenshot: if one navigation link is visually highlighted as active, set "activeDonorId" to that link's exact input node ID, else "".
`;

const CONTEXT_ADDONS: Partial<Record<TracingSectionContext, string>> = {
  header: HEADER_CONTEXT_PROMPT,
  faq: `SECTION CONTEXT: FAQ / ACCORDION / TABS. Pay close attention to collapsible rows with chevron/plus icons ("sections/accordion", "sections/tab-uno") or tab switches ("sections/tabs", "sections/tabs-horisontal").`,
  form: `SECTION CONTEXT: FORM / INPUTS. Identify the outer form ("forms/contact-form", "forms/form-request", "forms/shild") AND nested controls ("inputs/input-field", "inputs/f-check", "inputs/fieldset-radio", "sections/custom-select").`,
  slider: `SECTION CONTEXT: SLIDER / CAROUSEL. Look at the visual preview for arrows, dots, horizontal card strips ("sliders/carousel", "sliders/swiper-center-scale"), main photo + thumbnails ("sliders/double-slider"), or hero banner slides ("sliders/bunner-slider").`,
  gallery: `SECTION CONTEXT: GALLERY / GRID. Look for category filter pills/buttons above cards ("galleryes/gallery", "galleryes/gallery-popup") or a Load More button below cards ("cards/cards-more").`,
};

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
  const matchLibrary = params.matchLibrary !== false;

  const candidates = matchLibrary
    ? await selectCandidateLibraryPatterns(params.nodes, sectionContext, 24)
    : [];
  const candidateIds = candidates.map((c) => c.id);
  const allowedTemplates = new Set(candidateIds);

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

    const contextAddon = CONTEXT_ADDONS[sectionContext] || "";
    const libraryPromptBlock =
      candidates.length > 0
        ? `\nLIBRARY_CANDIDATES (match ONLY if visual + structural match is clear, otherwise "none"):\n${formatLibraryCandidatesForPrompt(candidates)}`
        : "";

    const fullSystemPrompt = [SYSTEM_PROMPT, contextAddon, libraryPromptBlock]
      .filter(Boolean)
      .join("\n");

    const userPrompt = `
Section context: ${sectionContext}.
Viewport/container width: ${params.containerWidth || 1440}px.
Total nodes: ${params.nodes.length}.${params.previewImage ? "\nA visual preview screenshot of the section is attached above. Compare BOTH the visual screenshot and node coordinates against LIBRARY_CANDIDATES and semantic layout rules." : ""}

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
                  slotBindings: {
                    type: "ARRAY",
                    description:
                      "Mapping of matched library template slots to input donor IDs (empty if libraryTemplateId is 'none')",
                    items: {
                      type: "OBJECT",
                      properties: {
                        slot: { type: "STRING" },
                        donorIds: {
                          type: "ARRAY",
                          items: { type: "STRING" },
                        },
                      },
                      required: ["slot", "donorIds"],
                    },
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
                  "slotBindings",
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

      return {
        success: true,
        groups,
        matchedTemplates,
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
    usedFallback: true,
    warning:
      lastError ||
      "Gemini временно недоступен — применён геометрический авто-лейаут",
  };
}
