// actions/detectSectionPatternsByImageAction.ts

"use server";

import { callGeminiJson } from "./ai/geminiClient";
import {
  formatLibraryCandidatesForPrompt,
  getAllLibraryPatterns,
} from "./ai/library/libraryPatterns";

export type DetectedSectionKind =
  | "header"
  | "nav"
  | "hero"
  | "features"
  | "services"
  | "stats"
  | "faq"
  | "tabs"
  | "testimonials"
  | "pricing"
  | "form"
  | "gallery"
  | "slider"
  | "team"
  | "cta"
  | "footer"
  | "custom";

export type DetectedLayoutVariant =
  | "centered"
  | "split-left"
  | "split-right"
  | "grid"
  | "rows"
  | "columns"
  | "bento";

export interface DetectedExtractedItem {
  primary: string;
  secondary: string;
}

export interface DetectedLibraryModule {
  templateId: string;
  alternatives: string[];
  confidence: "high" | "medium" | "low";
  region: "full-section" | "top" | "left" | "center" | "right" | "bottom";
  visualReason: string;
  extractedTitle: string;
  extractedSubtitle: string;
  extractedItems: DetectedExtractedItem[];
}

export interface DetectSectionPatternsParams {
  previewImage: string;
  sectionName?: string;
}

export interface DetectSectionPatternsResult {
  success: boolean;
  summary?: string;
  sectionKind?: DetectedSectionKind;
  layoutVariant?: DetectedLayoutVariant;
  detectedModules?: DetectedLibraryModule[];
  error?: string;
}

function parseBase64Image(
  dataUri: string,
): { mimeType: string; data: string } | null {
  const commaIdx = dataUri.indexOf(",");
  if (dataUri.startsWith("data:") && commaIdx !== -1) {
    const meta = dataUri.slice(5, commaIdx);
    const mimeType = (meta.split(";")[0] || "image/jpeg").toLowerCase();
    if (mimeType === "image/svg+xml") return null;
    const data = dataUri.slice(commaIdx + 1).trim();
    return data ? { mimeType, data } : null;
  }
  if (/^[A-Za-z0-9+/=]+$/.test(dataUri.trim().slice(0, 100))) {
    return { mimeType: "image/jpeg", data: dataUri.trim() };
  }
  return null;
}

const VISION_SYSTEM_PROMPT = `
You are a Senior UI Pattern Recognition Architect.
You receive a screenshot of ONE website section (from Figma or a webpage) and a catalog of our internal component library templates (LIBRARY_CATALOG).
Your ONLY job is to visually inspect the image and recognize which library patterns appear in this section (either as the whole section OR as nested sub-modules inside it).

RULES:
1. Visual-First Classification:
   - Determine the overall "sectionKind" ("header", "hero", "features", "faq", "tabs", "testimonials", "pricing", "form", "gallery", "slider", "footer", "cta", etc.) and "layoutVariant" ("centered", "split-left", "split-right", "grid", "rows", "columns", "bento").
   - Look closely at the visual UI details:
     * Buttons ("buttons/*"): ANY area bounded by a visible border OR a drop shadow (even with transparent or white background) that contains short text inside with padding between the text and the border/shadow box MUST be recognized as a button ("buttons/button", "buttons/button-teal", "buttons/button-grey", "buttons/button-primary", "buttons/button-anker", "buttons/button-svg-l", "buttons/button-svg-r").
     * Button Navigation ("nav"): when 2 or more adjacent buttons stand side-by-side or tightly grouped together (forming a navigation bar, filter bar, or switch strip), recognize them as a <nav> navigation group of buttons (reflect "nav" in sectionKind or visualReason and list the buttons cleanly).
     * Other UI patterns: chevron/plus arrows (accordion), prev/next slider arrows & dots, thumbnail strips under main photo (double-slider), category filter pills above grids (gallery), Load More button below grid (cards-more), checkboxes/radios/dropdown arrows/search bars/5-star ratings, range sliders ("inputs/range-wrap-js": horizontal line/track with a thumb/runner of any shape on it and a value indicator nearby), social icon strips (soc), vertical link columns vs horizontal link bars.
2. Recognize Both Whole Sections & Nested Sub-Modules:
   - A single section can contain multiple library modules. For example:
     * A footer screenshot may contain several vertical link columns ("features/menu-vertical"), a social icons row ("soc"), a horizontal legal links row ("features/menu-horisontal"), and/or an inline newsletter bar ("forms/shild").
     * A header screenshot may contain "features/header-menu", "inputs/search-f" or "inputs/search-small", "sections/custom-select", "soc".
     * A contact section may contain "forms/contact-form" with nested "inputs/input-field" and "inputs/f-check".
   - If multiple identical sub-modules appear (e.g. 3 vertical footer link columns), you can list each distinct column or group them cleanly with their extracted items.
3. Honest Confidence & Alternatives:
   - Use "high" when visual cues unambiguously match the template, "medium" when likely, "low" when tentative.
   - Populate "alternatives" (0 to 2 closest templateIds from LIBRARY_CATALOG) if another library template looks visually similar (e.g. "sections/tab-uno" vs "sections/accordion").
   - If the screenshot is purely custom artwork/text with NO matching library pattern, return an empty "detectedModules" array [] — never force-fit an unrelated template.
4. Content Extraction From Image:
   - Read the visible text directly from the image into "extractedTitle", "extractedSubtitle", and "extractedItems" ({ primary, secondary }) in the same language as shown in the image:
     * Accordion/FAQ: primary = question, secondary = visible answer (or "").
     * Menu / Links: primary = link label, secondary = "".
     * Reviews: primary = author name & role, secondary = quote text.
     * Cards / Slides: primary = card heading, secondary = card description/price.
     * Forms / Inputs: primary = field label/placeholder or button text, secondary = field type/note.
     * Social icons ("soc"): primary = platform name if recognizable (e.g. "Telegram", "YouTube"), secondary = "".
5. Output ONLY valid JSON matching the schema.
`;

export async function detectSectionPatternsByImageAction(
  params: DetectSectionPatternsParams,
): Promise<DetectSectionPatternsResult> {
  const apiKey = process.env.GEMINI_API_KEY?.replace(/^["']|["']$/g, "").trim();
  if (!apiKey) {
    return {
      success: false,
      error: "GEMINI_API_KEY is not defined in environment variables (.env)",
    };
  }

  if (!params.previewImage?.trim()) {
    return {
      success: false,
      error: "Для Vision-распознавания требуется previewImage одной секции",
    };
  }

  const imgInfo = parseBase64Image(params.previewImage);
  if (!imgInfo) {
    return {
      success: false,
      error: "Некорректный формат изображения (ожидается PNG/JPEG/WEBP base64)",
    };
  }

  const allPatterns = await getAllLibraryPatterns();
  const allPatternIds = allPatterns.map((p) => p.id);
  const allowedSet = new Set(allPatternIds);

  const catalogBlock = formatLibraryCandidatesForPrompt(allPatterns);
  const systemPrompt = `${VISION_SYSTEM_PROMPT}\n\nLIBRARY_CATALOG:\n${catalogBlock}`;

  const userText = [
    params.sectionName
      ? `Optional Figma layer name: "${params.sectionName}"`
      : "",
    "Inspect the attached screenshot of this single section and identify all matching modules from LIBRARY_CATALOG.",
  ]
    .filter(Boolean)
    .join("\n");

  const body = {
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType: imgInfo.mimeType,
              data: imgInfo.data,
            },
          },
          { text: userText },
        ],
      },
    ],
    systemInstruction: {
      parts: [{ text: systemPrompt }],
    },
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.2,
      maxOutputTokens: 4096,
      responseSchema: {
        type: "OBJECT",
        properties: {
          summary: {
            type: "STRING",
            description:
              "1-sentence description of what is visually shown in this section",
          },
          sectionKind: {
            type: "STRING",
            enum: [
              "header",
              "nav",
              "hero",
              "features",
              "services",
              "stats",
              "faq",
              "tabs",
              "testimonials",
              "pricing",
              "form",
              "gallery",
              "slider",
              "team",
              "cta",
              "footer",
              "custom",
            ],
          },
          layoutVariant: {
            type: "STRING",
            enum: [
              "centered",
              "split-left",
              "split-right",
              "grid",
              "rows",
              "columns",
              "bento",
            ],
          },
          detectedModules: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                templateId: {
                  type: "STRING",
                  description: "Exact template ID from LIBRARY_CATALOG",
                },
                alternatives: {
                  type: "ARRAY",
                  items: { type: "STRING" },
                },
                confidence: {
                  type: "STRING",
                  enum: ["high", "medium", "low"],
                },
                region: {
                  type: "STRING",
                  enum: [
                    "full-section",
                    "top",
                    "left",
                    "center",
                    "right",
                    "bottom",
                  ],
                },
                visualReason: {
                  type: "STRING",
                },
                extractedTitle: {
                  type: "STRING",
                },
                extractedSubtitle: {
                  type: "STRING",
                },
                extractedItems: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    properties: {
                      primary: { type: "STRING" },
                      secondary: { type: "STRING" },
                    },
                    required: ["primary", "secondary"],
                  },
                },
              },
              required: [
                "templateId",
                "alternatives",
                "confidence",
                "region",
                "visualReason",
                "extractedTitle",
                "extractedSubtitle",
                "extractedItems",
              ],
            },
          },
        },
        required: [
          "summary",
          "sectionKind",
          "layoutVariant",
          "detectedModules",
        ],
      },
    },
  };

  type RawVisionResult = {
    summary?: string;
    sectionKind?: DetectedSectionKind;
    layoutVariant?: DetectedLayoutVariant;
    detectedModules?: DetectedLibraryModule[];
  };

  const { data, lastError } = await callGeminiJson<RawVisionResult>({
    apiKey,
    body,
    timeoutMs: 30000,
    validate: (res) =>
      typeof res.summary === "string" && Array.isArray(res.detectedModules),
  });

  if (!data) {
    return {
      success: false,
      error: lastError || "Vision recognition failed",
    };
  }

  const sanitizedModules = (data.detectedModules || [])
    .filter((m) => m && allowedSet.has(m.templateId))
    .map((m) => ({
      ...m,
      alternatives: (m.alternatives || []).filter(
        (alt) => alt !== m.templateId && allowedSet.has(alt),
      ),
    }));

  return {
    success: true,
    summary: data.summary,
    sectionKind: data.sectionKind,
    layoutVariant: data.layoutVariant,
    detectedModules: sanitizedModules,
  };
}
