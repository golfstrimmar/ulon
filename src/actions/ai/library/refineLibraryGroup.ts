// actions/ai/library/refineLibraryGroup.ts

import { callGeminiJson } from "../geminiClient";
import type {
  AiLayoutInputNode,
  AiSlotBinding,
} from "../../generateWireframeLayoutAction";
import type { LibraryPatternSignature } from "./libraryPatterns";

export interface RefineLibraryGroupParams {
  apiKey: string;
  templateId: string;
  pattern?: LibraryPatternSignature;
  groupNodes: AiLayoutInputNode[];
  previewImagePart?: { inlineData: { mimeType: string; data: string } } | null;
}

export interface RefineLibraryGroupResult {
  valid: boolean;
  slotBindings: AiSlotBinding[];
  activeDonorId?: string;
  gridColumns?: number;
  summary: string;
}

function buildUserParts(
  text: string,
  previewImagePart?: { inlineData: { mimeType: string; data: string } } | null,
) {
  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [];
  if (previewImagePart) {
    parts.push(previewImagePart);
  }
  parts.push({ text });
  return parts;
}

/**
 * Этап 1B: Уточнение внутренней структуры (колонки, пункты, иконки)
 * строго для одной распознанной группы и её подмножества Figma-нод.
 */
export async function refineLibraryGroupSlots(
  params: RefineLibraryGroupParams,
): Promise<RefineLibraryGroupResult> {
  const { apiKey, templateId, groupNodes, previewImagePart, pattern } = params;
  const validIds = new Set(groupNodes.map((n) => n.id));

  if (groupNodes.length === 0) {
    return {
      valid: false,
      slotBindings: [],
      summary: "Откат: в группе нет нод",
    };
  }

  // ─── 1. features/ul-li-ul: точное разбиение на колонки (заголовок + список ссылок) ───
  if (templateId === "features/ul-li-ul") {
    const textNodes = groupNodes.filter(
      (n) => (n.role === "text" || n.role === "action") && (n.text || "").trim(),
    );
    if (textNodes.length < 2) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат ul-li-ul: меньше 2 текстовых нод",
      };
    }

    const prompt = `
You are refining the internal column structure of a multi-column directory/footer menu ("features/ul-li-ul").
Below are candidate Figma text nodes (with relative x, y, w, h, fontClass, text). Note: if unrelated standalone elements (like a brand copyright, tagline, phone, or separate horizontal bar) are present in the list, EXCLUDE them — include ONLY the multi-column directory columns.
Group the directory columns ordered left-to-right (by x).
Each column MUST have:
- "titleDonorId": the column heading node ID (top item of the column, usually bolder/larger or category header)
- "linkDonorIds": array of link node IDs strictly underneath that heading in top-to-bottom order (by y).
Use ONLY exact IDs from the provided nodes. Never mix links from different columns.

Nodes:
${JSON.stringify(textNodes)}
`;

    const body = {
      contents: [
        { role: "user", parts: buildUserParts(prompt, previewImagePart) },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
        responseSchema: {
          type: "OBJECT",
          properties: {
            columns: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  titleDonorId: { type: "STRING" },
                  linkDonorIds: {
                    type: "ARRAY",
                    items: { type: "STRING" },
                  },
                },
                required: ["titleDonorId", "linkDonorIds"],
              },
            },
          },
          required: ["columns"],
        },
      },
    };

    const { data } = await callGeminiJson<{
      columns?: Array<{ titleDonorId: string; linkDonorIds: string[] }>;
    }>({
      apiKey,
      body,
      timeoutMs: 20000,
      validate: (res) => Array.isArray(res.columns),
    });

    const cols = (data?.columns || [])
      .map((c) => ({
        titleDonorId: validIds.has(c.titleDonorId) ? c.titleDonorId : "",
        linkDonorIds: (c.linkDonorIds || []).filter(
          (id) => validIds.has(id) && id !== c.titleDonorId,
        ),
      }))
      .filter((c) => c.titleDonorId || c.linkDonorIds.length > 0);

    if (cols.length === 0) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат ul-li-ul: колонки не подтвердились",
      };
    }

    const slotBindings: AiSlotBinding[] = [];
    cols.forEach((col, idx) => {
      if (col.titleDonorId) {
        slotBindings.push({
          slot: `col_${idx}_title`,
          donorIds: [col.titleDonorId],
        });
      }
      if (col.linkDonorIds.length > 0) {
        slotBindings.push({
          slot: `col_${idx}_links`,
          donorIds: col.linkDonorIds,
        });
      }
    });

    const counts = cols.map((c) => c.linkDonorIds.length).join(", ");
    return {
      valid: true,
      slotBindings,
      summary: `${cols.length} кол. (ссылок: ${counts})`,
    };
  }

  // ─── 2. features/soc: точный список иконок соцсетей ───
  if (templateId === "features/soc" || templateId === "soc") {
    const svgCandidates = groupNodes.filter(
      (n) =>
        n.role === "svg" || (n.role === "image" && n.w <= 64 && n.h <= 64),
    );
    if (svgCandidates.length === 0) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат soc: нет SVG/иконок",
      };
    }

    // Если в группе только SVG-иконки — можно детерминированно отсортировать их слева направо
    if (svgCandidates.length === groupNodes.length) {
      const sortedIds = [...svgCandidates]
        .sort((a, b) => a.x - b.x)
        .map((n) => n.id);
      return {
        valid: true,
        slotBindings: [{ slot: "icons", donorIds: sortedIds }],
        summary: `${sortedIds.length} иконок (SVG)`,
      };
    }

    const prompt = `
You are refining a social icons strip ("features/soc").
From the nodes below, select ONLY the social icon SVG node IDs (role: "svg") belonging to the social links row, ordered left-to-right.
Nodes:
${JSON.stringify(groupNodes)}
`;

    const body = {
      contents: [
        { role: "user", parts: buildUserParts(prompt, previewImagePart) },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
        responseSchema: {
          type: "OBJECT",
          properties: {
            iconDonorIds: { type: "ARRAY", items: { type: "STRING" } },
          },
          required: ["iconDonorIds"],
        },
      },
    };

    const { data } = await callGeminiJson<{ iconDonorIds?: string[] }>({
      apiKey,
      body,
      timeoutMs: 18000,
    });

    const iconIds = (data?.iconDonorIds || []).filter((id) => validIds.has(id));
    const effective =
      iconIds.length > 0
        ? iconIds
        : [...svgCandidates].sort((a, b) => a.x - b.x).map((n) => n.id);

    return {
      valid: effective.length > 0,
      slotBindings: [{ slot: "icons", donorIds: effective }],
      summary: `${effective.length} иконок`,
    };
  }

  // ─── 3. features/menu-horisontal / header-menu: горизонтальный ряд ссылок ───
  if (
    templateId === "features/menu-horisontal" ||
    templateId === "features/header-menu"
  ) {
    const textNodes = groupNodes.filter(
      (n) => (n.role === "text" || n.role === "action") && (n.text || "").trim(),
    );
    if (textNodes.length < 2) {
      return {
        valid: false,
        slotBindings: [],
        summary: `Откат ${templateId}: меньше 2 пунктов`,
      };
    }

    const prompt = `
You are refining a horizontal menu ("${templateId}").
From the candidate nodes below, select ONLY the horizontal row of navigation/legal menu links (exclude unrelated standalone texts like copyright, phone, address, or brand descriptions), ordered left-to-right ("itemDonorIds"), and set "activeDonorId" if one item is visually highlighted as active (otherwise "").
Nodes:
${JSON.stringify(textNodes)}
`;

    const body = {
      contents: [
        { role: "user", parts: buildUserParts(prompt, previewImagePart) },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
        responseSchema: {
          type: "OBJECT",
          properties: {
            itemDonorIds: { type: "ARRAY", items: { type: "STRING" } },
            activeDonorId: { type: "STRING" },
          },
          required: ["itemDonorIds", "activeDonorId"],
        },
      },
    };

    const { data } = await callGeminiJson<{
      itemDonorIds?: string[];
      activeDonorId?: string;
    }>({
      apiKey,
      body,
      timeoutMs: 18000,
    });

    const itemIds = (data?.itemDonorIds || []).filter((id) => validIds.has(id));
    const effective =
      itemIds.length > 0
        ? itemIds
        : [...textNodes].sort((a, b) => a.x - b.x).map((n) => n.id);
    const activeId =
      data?.activeDonorId && validIds.has(data.activeDonorId)
        ? data.activeDonorId
        : "";

    return {
      valid: effective.length > 0,
      slotBindings: [{ slot: "menu_items", donorIds: effective }],
      activeDonorId: activeId,
      summary: `${effective.length} пунктов меню`,
    };
  }

  // ─── 3b. cards/cards-grid: сетка карточек (колонки + группировка нод по карточкам) ───
  if (templateId === "cards/cards-grid") {
    if (groupNodes.length < 4) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат cards-grid: слишком мало нод для сетки карточек",
      };
    }

    const prompt = `
You are refining a repeating grid/row of cards ("cards/cards-grid").
Below are candidate Figma nodes (with relative x, y, w, h, tag, role, fontClass, text).
1. Determine "columnsCount" (integer 1..6): how many cards sit side-by-side in one horizontal row visually.
2. Group ONLY the nodes belonging to the repeating cards into "cards" ordered in reading order (top-to-bottom, left-to-right). Exclude any unrelated section heading/subtitle or standalone CTA outside the cards.
For each card return "donorIds": ALL exact Figma node IDs that belong inside that card (images, icons, badges, titles, descriptions, prices, buttons, card background shapes — everything inside that card).
Use ONLY exact IDs from the provided nodes. Each node ID may appear in at most one card.

Nodes:
${JSON.stringify(groupNodes)}
`;

    const body = {
      contents: [
        { role: "user", parts: buildUserParts(prompt, previewImagePart) },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
        responseSchema: {
          type: "OBJECT",
          properties: {
            columnsCount: { type: "INTEGER" },
            cards: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  donorIds: {
                    type: "ARRAY",
                    items: { type: "STRING" },
                  },
                },
                required: ["donorIds"],
              },
            },
          },
          required: ["columnsCount", "cards"],
        },
      },
    };

    const { data } = await callGeminiJson<{
      columnsCount?: number;
      cards?: Array<{ donorIds: string[] }>;
    }>({
      apiKey,
      body,
      timeoutMs: 22000,
      validate: (res) => Array.isArray(res.cards),
    });

    const used = new Set<string>();
    const cards = (data?.cards || [])
      .map((c) => {
        const ids: string[] = [];
        for (const raw of c.donorIds || []) {
          if (raw && validIds.has(raw) && !used.has(raw)) {
            used.add(raw);
            ids.push(raw);
          }
        }
        return ids;
      })
      .filter((ids) => ids.length >= 2);

    if (cards.length < 2) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат cards-grid: найдено меньше 2 карточек",
      };
    }

    const slotBindings: AiSlotBinding[] = cards.map((ids, idx) => ({
      slot: `card_${idx}_nodes`,
      donorIds: ids,
    }));

    const rawCols = Number(data?.columnsCount);
    const gridColumns =
      Number.isFinite(rawCols) && rawCols >= 1 && rawCols <= 6
        ? Math.round(rawCols)
        : Math.min(4, cards.length);

    return {
      valid: true,
      slotBindings,
      gridColumns,
      summary: `${cards.length} карточек (${gridColumns} кол.)`,
    };
  }

  // ─── 4. Универсальное уточнение для остальных шаблонов (когда включена полная библиотека) ───
  const allowedSlots = pattern?.slots || ["title", "items", "images"];
  const prompt = `
Map the following Figma nodes of this group to the exact slots of template "${templateId}".
Allowed slot names: ${JSON.stringify(allowedSlots)}.
Expected parts: ${(pattern?.expectedParts || []).join(", ")}.
Nodes:
${JSON.stringify(groupNodes)}
`;

  const body = {
    contents: [
      { role: "user", parts: buildUserParts(prompt, previewImagePart) },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.15,
      responseSchema: {
        type: "OBJECT",
        properties: {
          slotBindings: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                slot: { type: "STRING" },
                donorIds: { type: "ARRAY", items: { type: "STRING" } },
              },
              required: ["slot", "donorIds"],
            },
          },
        },
        required: ["slotBindings"],
      },
    },
  };

  const { data } = await callGeminiJson<{ slotBindings?: AiSlotBinding[] }>({
    apiKey,
    body,
    timeoutMs: 20000,
  });

  const bindings = (data?.slotBindings || [])
    .map((sb) => ({
      slot: sb.slot,
      donorIds: (sb.donorIds || []).filter((id) => validIds.has(id)),
    }))
    .filter((sb) => sb.donorIds.length > 0);

  return {
    valid: bindings.length > 0,
    slotBindings: bindings,
    summary:
      bindings.length > 0
        ? `Слотов: ${bindings.length}`
        : "Откат: слоты не привязаны",
  };
}
