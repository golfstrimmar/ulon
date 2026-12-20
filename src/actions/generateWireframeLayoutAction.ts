"use server";

import { CANDIDATE_MODELS } from "./aiSectionTokenUtils";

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

export type TracingSectionContext = "auto" | "header";

export type AiComponentPreset =
  | "none"
  | "menu-horisontal-active-point"
  | "burger"
  | "header-menu"
  | "search-f"
  | "search-small";

export interface AiLayoutGroup {
  id: string;
  parentId: string;
  tag: "section" | "div" | "ul" | "li" | "nav" | "header" | "footer" | "button";
  direction: "row" | "column" | "wrap" | "none";
  listPreset: "none" | "a" | "a-i" | "i-span" | "a-i-span";
  componentPreset?: AiComponentPreset;
  activeDonorId?: string;
  childDonorIds: string[];
}

export interface GenerateWireframeLayoutParams {
  nodes: AiLayoutInputNode[];
  containerWidth?: number;
  previewImage?: string;
  sectionContext?: TracingSectionContext;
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

function stripMarkdownFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

export interface GenerateWireframeLayoutResult {
  success: boolean;
  groups?: AiLayoutGroup[];
  error?: string;
}

const SYSTEM_PROMPT = `
You are a Senior Frontend & UI Layout Architect.
Your job is to group flat Figma elements (with 1x screen coordinates x, y, w, h, tag, role, text, fontClass) into a clean semantic HTML layout tree.
When a visual preview screenshot of the section is provided in the input, examine the image to visually verify layout containers, rows, columns, grids, lists (<ul> / <li>), cards, and button placements, and use both the visual image and the geometric nodes list to group elements into an optimal semantic HTML layout tree.

RULES:
1. Output a FLAT array "groups" representing containers using "id" (e.g. "g1", "g2") and "parentId" ("" for root).
2. Place EVERY input node ID into "childDonorIds" of EXACTLY ONE group. Never invent new donor IDs, never duplicate an ID across groups, and never omit any input node ID.
3. Semantic Lists (<ul> / <li>):
   - Identify groups of repeating or semantically related list items: navigation links, feature blocks, cards, pricing plans, steps, grid items, testimonials, FAQ items, icon+text rows.
   - IMPORTANT: Cards/items inside the SAME <ul> MAY have slightly different inner content! For example, item #1 might have [image, title, text, badge], while item #2 has [image, title, text], or item #1 has an icon and item #2 has a photo. If they visually and semantically form a series/grid/list of items in the section, group them into ONE <ul> with separate <li> groups inside!
   - NEVER put a section heading (e.g. h1/h2 above the list) or intro paragraph or standalone CTA button below the list inside <ul> — keep them outside <ul> as siblings inside the parent <section>/<div>.
   - Choose "direction" for <ul>:
     - "row": items arranged horizontally in one line.
     - "column": items stacked vertically one under another (each <li> may internally be a horizontal row like icon+text, or vertical stack).
     - "wrap": 2D grid of cards across multiple rows.
   - Choose "listPreset" for <ul> ONLY when each <li> is a simple menu/nav/feature item (not rich multi-paragraph cards with images):
     - "a": simple text links (ul > li > a)
     - "a-i": clickable icon+text links without extra span
     - "i-span": non-clickable icon + single text item (ul > li > i + span)
     - "a-i-span": clickable link with icon + text (ul > li > a > i + span)
     - "none": leave inner elements as-is (always use "none" for rich cards with headings + descriptions or images).
   - Set "componentPreset" to "none" and "activeDonorId" to "" unless a section-specific rule below instructs otherwise.
4. Layout Containers (<div> / <section> / <header> / <footer> / <nav>):
   - Create a root "section" (or "header"/"footer") group when appropriate.
   - When distinct blocks sit side-by-side (e.g. left text column + right image, or 2 columns), create a parent "div" with direction "row" and child column "div" groups with direction "column".
   - Do not create redundant empty wrapper groups that contain nothing and have no child groups.
5. Keep ordering natural (top-to-bottom, left-to-right).
6. Buttons (<button>):
   - Anywhere on the page (header, hero, cards, forms, CTA), identify buttons by these strict criteria:
     * A short text label (or icon + text) sitting inside/on a colored or bordered background that sharply differs from the main section background and from the text color, with inner padding between text and edges.
     * Regardless of what the text says or its font-weight (never classify it as h1..h6), group the background and label as a single container with tag "button" and direction "row".
7. Search Inputs ("search-f" vs "search-small"):
   - Anywhere on the page (header, hero, toolbar, catalog), look for a magnifying glass (search) icon and check its surrounding elements and geometry:
   - "search-f" (full search bar): A magnifying glass icon paired with an elongated rectangular input box/border/background and/or placeholder text (e.g. "Search", "Search...", "Поиск", "What are you looking for?"). Group all parts of the search bar (input background/frame, placeholder text, magnifying glass icon/button) into ONE "div" group with direction "row", listPreset "none", componentPreset "search-f", activeDonorId "".
   - "search-small" (compact search trigger): A standalone magnifying glass icon (or icon inside a small square/circle trigger ~16–56px, aspect ratio w/h < 1.6, or marked with hint "search-icon") with NO elongated input box or placeholder text attached. ALWAYS wrap even a single magnifying glass icon in its OWN "div" group (direction "row", listPreset "none", componentPreset "search-small", activeDonorId "") — never leave it as a bare leaf inside header or actions div.
   - Do NOT confuse a zoom/enlarge icon inside a photo/gallery card with a search input.
`;

const HEADER_CONTEXT_PROMPT = `
SECTION CONTEXT: HEADER (Website Top Navigation Bar)
Apply these header-specific rules:
1. Root container: Use tag "header" (with direction "row") as the root group.
2. Separate header zones cleanly:
   - Logo / Brand (left): keep logo image/svg + brand text in its own "a" or "div" container, NEVER inside the navigation <ul>.
   - Main Navigation Menu (center/left): wrap the navigation links in <nav> -> <ul> -> <li> items with direction "row".
   - Right-side Actions (right): login/sign-up buttons, CTA buttons, search/cart/profile icons, or language switchers must be in a separate "div" (direction "row") OUTSIDE the navigation <ul>. If a search icon or search bar is among the right-side actions, STILL wrap that search icon/bar in its own nested "div" with componentPreset "search-small" (for icon only) or "search-f" (for full search bar).
   - Mobile burger icon (if present) stays outside <ul>.
3. Component Preset for Horizontal Navigation Menu (MANDATORY when a row of nav links exists):
   - Find the horizontal row of text links with matching typography (same fontClass / font size) in the header (e.g. Home, About, Services, Pricing, Contact).
   - Group ALL those menu link nodes directly into ONE "ul" group (direction: "row", listPreset: "a", componentPreset: "header-menu"). Do NOT leave them as loose sibling nodes inside "header" or "div".
   - Inspect the visual screenshot and node styles: if one navigation link is visually highlighted as active (different text color, underline/border, pill background, or bolder weight), set "activeDonorId" to that link's exact input node ID. Otherwise set "activeDonorId" to "".
   - For any non-menu <ul> (or if not a horizontal text menu), set "componentPreset" to "none" and "activeDonorId" to "".
`;

const SECTION_CONTEXT_PROMPTS: Record<TracingSectionContext, string> = {
  auto: "",
  header: HEADER_CONTEXT_PROMPT,
};

export async function generateWireframeLayoutAction(
  params: GenerateWireframeLayoutParams,
): Promise<GenerateWireframeLayoutResult> {
  const apiKey = process.env.GEMINI_API_KEY?.replace(/^["']|["']$/g, "").trim();
  if (!apiKey) {
    return {
      success: false,
      error: "GEMINI_API_KEY is not defined in environment variables (.env)",
    };
  }

  if (!Array.isArray(params.nodes) || params.nodes.length === 0) {
    return {
      success: false,
      error: "No Figma nodes provided for AI layout",
    };
  }

  const parts: any[] = [];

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

  const sectionContext: TracingSectionContext = params.sectionContext || "auto";
  const contextAddon = SECTION_CONTEXT_PROMPTS[sectionContext] || "";
  const fullSystemPrompt = contextAddon
    ? `${SYSTEM_PROMPT}\n${contextAddon}`
    : SYSTEM_PROMPT;

  const userPrompt = `
Section context: ${sectionContext}.
Viewport/container width: ${params.containerWidth || 1440}px.
Total nodes: ${params.nodes.length}.${params.previewImage ? "\nA visual preview screenshot of the section is attached above. Use it to verify visual grouping, card boundaries, columns, headers, and list arrangements." : ""}

Analyze these Figma nodes and group them into semantic layout containers (section, div, ul, li, nav, etc.):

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
                activeDonorId: {
                  type: "STRING",
                  description:
                    "Exact input node ID of the visually active menu item, or empty string '' if none",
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

  let lastError = "Gemini did not return any layout groups";

  for (const model of CANDIDATE_MODELS) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errText = await response.text();
        lastError = `Gemini API error (${response.status}): ${errText.slice(0, 300)}`;
        continue;
      }

      const data = await response.json();
      const partsList = data?.candidates?.[0]?.content?.parts;
      const rawJson = Array.isArray(partsList)
        ? (partsList.find(
            (p: any) => !p?.thought && typeof p?.text === "string",
          )?.text ?? partsList[0]?.text)
        : undefined;

      if (!rawJson) {
        lastError = "Gemini did not return any layout groups";
        continue;
      }

      const parsed = JSON.parse(stripMarkdownFences(rawJson));
      const groups = Array.isArray(parsed?.groups) ? parsed.groups : [];

      return {
        success: true,
        groups,
      };
    } catch (err: any) {
      lastError =
        err?.name === "AbortError"
          ? "Gemini layout request timed out"
          : err?.message || String(err);
    }
  }

  return {
    success: false,
    error: lastError,
  };
}
