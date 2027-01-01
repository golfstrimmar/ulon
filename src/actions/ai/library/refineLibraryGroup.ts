import { callGeminiJson } from "../geminiClient";
import type {
  AiLayoutInputNode,
  AiSlotBinding,
} from "../../generateWireframeLayoutAction";
import type { LibraryPatternSignature } from "./libraryPatterns";

export interface InlineImagePart {
  inlineData: { mimeType: string; data: string };
}

export interface RefineContainerBox {
  id: string;
  name?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  styleSummary?: string;
}

export interface RefineLibraryGroupParams {
  apiKey: string;
  templateId: string;
  pattern?: LibraryPatternSignature;
  groupNodes: AiLayoutInputNode[];
  hasNestedSubgroups?: boolean;
  containerBoxes?: RefineContainerBox[];
  previewImagePart?: InlineImagePart | null;
  annotatedImagePart?: InlineImagePart | null;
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
  previewImagePart?: InlineImagePart | null,
  annotatedImagePart?: InlineImagePart | null,
) {
  const parts: Array<{ text: string } | InlineImagePart> = [];
  if (previewImagePart) {
    parts.push(previewImagePart);
  }
  if (annotatedImagePart) {
    parts.push(annotatedImagePart);
  }
  parts.push({ text });
  return parts;
}

function buildBoxesNote(boxes?: RefineContainerBox[]): string {
  if (!boxes || boxes.length === 0) return "";
  return `\nVisual container boxes / backgrounds / borders near this group:\n${JSON.stringify(boxes.slice(0, 30))}\n`;
}

/**
 * Этап 1B: Уточнение внутренней структуры (колонки, пункты, иконки)
 * строго для одной распознанной группы и её подмножества Figma-нод.
 */
export async function refineLibraryGroupSlots(
  params: RefineLibraryGroupParams,
): Promise<RefineLibraryGroupResult> {
  const {
    apiKey,
    templateId,
    groupNodes,
    hasNestedSubgroups = false,
    containerBoxes,
    previewImagePart,
    annotatedImagePart,
    pattern,
  } = params;
  const validIds = new Set(groupNodes.map((n) => n.id));

  if (groupNodes.length === 0 && !hasNestedSubgroups) {
    return {
      valid: false,
      slotBindings: [],
      summary: "Откат: в группе нет нод",
    };
  }

  const somNote = annotatedImagePart
    ? "An annotated Set-of-Mark screenshot is also attached where each node's `mark` number is drawn inside its colored box. Match visual elements using their `mark` number and coordinates.\n"
    : "";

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
${somNote}Below are candidate Figma text nodes (with mark, relative x, y, w, h, fontClass, styleSummary, parentFrameId, text).
Note: if unrelated standalone elements (like a brand copyright, tagline, phone, or separate horizontal bar) are present in the list, EXCLUDE them — include ONLY the multi-column directory columns.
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
        {
          role: "user",
          parts: buildUserParts(prompt, previewImagePart, annotatedImagePart),
        },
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

    if (cols.length < 2 && !(cols.length === 1 && cols[0].linkDonorIds.length >= 2)) {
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
    if (svgCandidates.length < 2) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат soc: меньше 2 компактных иконок",
      };
    }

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
${somNote}From the nodes below, select ONLY the social icon SVG node IDs (role: "svg") belonging to the social links row, ordered left-to-right.
Nodes:
${JSON.stringify(groupNodes)}
`;

    const body = {
      contents: [
        {
          role: "user",
          parts: buildUserParts(prompt, previewImagePart, annotatedImagePart),
        },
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
      iconIds.length >= 2
        ? iconIds
        : [...svgCandidates].sort((a, b) => a.x - b.x).map((n) => n.id);

    return {
      valid: effective.length >= 2,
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
You are refining a single-row horizontal menu ("${templateId}").
${somNote}From the candidate nodes below, select ONLY the horizontal row of navigation/legal menu links sitting on the SAME horizontal line (exclude unrelated standalone texts like copyright, phone, address, or vertical multi-column directory items), ordered left-to-right ("itemDonorIds"), and set "activeDonorId" if one item is visually highlighted as active (otherwise "").
Nodes:
${JSON.stringify(textNodes)}
`;

    const body = {
      contents: [
        {
          role: "user",
          parts: buildUserParts(prompt, previewImagePart, annotatedImagePart),
        },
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

    const nodeById = new Map(textNodes.map((n) => [n.id, n]));
    const rawItemIds = (data?.itemDonorIds || []).filter((id) =>
      validIds.has(id),
    );
    const chosenNodes = (
      rawItemIds.length > 0
        ? rawItemIds
            .map((id) => nodeById.get(id))
            .filter((n): n is AiLayoutInputNode => Boolean(n))
        : [...textNodes]
    ).sort((a, b) => a.x - b.x);

    // Геометрическая проверка горизонтальности: все пункты на одной линии по Y
    if (chosenNodes.length >= 2) {
      const yCenters = chosenNodes
        .map((n) => n.y + n.h / 2)
        .sort((a, b) => a - b);
      const medianY = yCenters[Math.floor(yCenters.length / 2)];
      const sameRowNodes = chosenNodes.filter(
        (n) => Math.abs(n.y + n.h / 2 - medianY) <= 24,
      );
      if (sameRowNodes.length < 2) {
        return {
          valid: false,
          slotBindings: [],
          summary: `Откат ${templateId}: пункты не лежат в одной горизонтальной строке`,
        };
      }
      const effectiveIds = sameRowNodes.map((n) => n.id);
      const activeId =
        data?.activeDonorId && effectiveIds.includes(data.activeDonorId)
          ? data.activeDonorId
          : "";
      return {
        valid: true,
        slotBindings: [{ slot: "menu_items", donorIds: effectiveIds }],
        activeDonorId: activeId,
        summary: `${effectiveIds.length} пунктов меню`,
      };
    }

    return {
      valid: false,
      slotBindings: [],
      summary: `Откат ${templateId}: недостаточно пунктов в строке`,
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
${somNote}${buildBoxesNote(containerBoxes)}Below are candidate Figma nodes (with mark, relative x, y, w, h, tag, role, fontClass, styleSummary, parentFrameId, text).
1. Determine "columnsCount" (integer 1..6): how many cards sit side-by-side in one horizontal row visually.
2. Group ONLY the nodes belonging to the repeating composite cards into "cards" ordered in reading order (top-to-bottom, left-to-right). Exclude any unrelated section heading/subtitle or standalone CTA outside the cards.
For each card return "donorIds": ALL exact Figma node IDs that belong inside that card (images, icons, badges, titles, descriptions, prices, buttons, card background shapes — everything inside that card).
Use ONLY exact IDs from the provided nodes. Each node ID may appear in at most one card.

Nodes:
${JSON.stringify(groupNodes)}
`;

    const body = {
      contents: [
        {
          role: "user",
          parts: buildUserParts(prompt, previewImagePart, annotatedImagePart),
        },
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

  // ─── 3d. features/row-img-left: картинка/визуал слева + контент любой сложности справа (блоки, 2-3 колонки, плитки) ───
  if (templateId === "features/row-img-left") {
    const visualCandidates = groupNodes.filter(
      (n) =>
        (n.role === "image" && n.w >= 28 && n.h >= 28) ||
        (n.role === "svg" && n.w >= 36 && n.h >= 36),
    );
    const textNodes = groupNodes.filter(
      (n) => (n.role === "text" || n.role === "action") && (n.text || "").trim(),
    );

    if (
      visualCandidates.length === 0 ||
      (textNodes.length === 0 && !hasNestedSubgroups && groupNodes.length < 2)
    ) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат row-img-left: нужна картинка/визуал слева и контент справа",
      };
    }

    const prompt = `
You are refining a horizontal split block with an image/visual on the LEFT and arbitrary content on the RIGHT at the same horizontal level ("features/row-img-left").
${somNote}${buildBoxesNote(containerBoxes)}Below are candidate Figma nodes directly assigned to this group (with mark, relative x, y, w, h, tag, role, fontClass, styleSummary, parentFrameId, text, hint). Note: there may also be nested child groups on the right side (2 columns, 3 columns, tiles, card grids, or stacked blocks — handled separately).
1. Pick "imageDonorId": exact node ID of the LEFTMOST primary visual/image/illustration/logo on the LEFT side of this row (role "image", or a large graphic "svg").
2. Collect ALL elements located to the RIGHT of that left image at the same horizontal level (the right side may be a single column, multiple stacked blocks, 2 columns, 3 columns, or a tile grid; exclude any overall section heading above the split):
   - "titleDonorId": exact node ID of the main heading on the right (if a flat heading exists), or "".
   - "descriptionDonorIds": array of paragraph/body text node IDs on the right ordered top-to-bottom, or [].
   - "metaDonorId": optional short meta/eyebrow/label/date/badge text node ID on the right, or "".
   - "ctaDonorIds": optional CTA button node ID(s) on the right, or [].
   - "otherRightDonorIds": ALL other flat node IDs on the right (extra texts, card/tile items, images, icons, links, copyright, contact lines) that belong to the right-hand area.
3. Pick "rowBgDonorId": optional single empty background shape node ID that encloses the entire row, or "".
Use ONLY exact IDs from the provided nodes. Each node ID may appear in at most one place.

Nodes:
${JSON.stringify(groupNodes)}
`;

    const body = {
      contents: [
        {
          role: "user",
          parts: buildUserParts(prompt, previewImagePart, annotatedImagePart),
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
        responseSchema: {
          type: "OBJECT",
          properties: {
            imageDonorId: { type: "STRING" },
            titleDonorId: { type: "STRING" },
            descriptionDonorIds: { type: "ARRAY", items: { type: "STRING" } },
            metaDonorId: { type: "STRING" },
            ctaDonorIds: { type: "ARRAY", items: { type: "STRING" } },
            otherRightDonorIds: { type: "ARRAY", items: { type: "STRING" } },
            rowBgDonorId: { type: "STRING" },
          },
          required: [
            "imageDonorId",
            "titleDonorId",
            "descriptionDonorIds",
            "metaDonorId",
            "ctaDonorIds",
            "otherRightDonorIds",
            "rowBgDonorId",
          ],
        },
      },
    };

    const { data } = await callGeminiJson<{
      imageDonorId?: string;
      titleDonorId?: string;
      descriptionDonorIds?: string[];
      metaDonorId?: string;
      ctaDonorIds?: string[];
      otherRightDonorIds?: string[];
      rowBgDonorId?: string;
    }>({
      apiKey,
      body,
      timeoutMs: 20000,
    });

    const nodeById = new Map(groupNodes.map((n) => [n.id, n]));
    const used = new Set<string>();

    const imgId = (data?.imageDonorId || "").trim();
    const imgNode = imgId ? nodeById.get(imgId) : undefined;
    if (
      !imgNode ||
      (imgNode.role !== "image" &&
        !(imgNode.role === "svg" && imgNode.w >= 36 && imgNode.h >= 36))
    ) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат row-img-left: не подтверждена картинка слева",
      };
    }
    used.add(imgNode.id);

    const claimOne = (rawId?: string): string => {
      const id = (rawId || "").trim();
      const n = id ? nodeById.get(id) : undefined;
      if (!n || used.has(id)) return "";
      used.add(id);
      return id;
    };

    const titleId = claimOne(data?.titleDonorId);
    const metaId = claimOne(data?.metaDonorId);
    const descIds = (data?.descriptionDonorIds || [])
      .map((id) => claimOne(id))
      .filter(Boolean);
    const ctaIds = (data?.ctaDonorIds || [])
      .map((id) => claimOne(id))
      .filter(Boolean);
    const otherRightIds = (data?.otherRightDonorIds || [])
      .map((id) => claimOne(id))
      .filter(Boolean);
    const rowBgId = claimOne(data?.rowBgDonorId);

    const rightIds = [
      titleId,
      metaId,
      ...descIds,
      ...ctaIds,
      ...otherRightIds,
    ].filter(Boolean);
    const rightNodes = rightIds
      .map((id) => nodeById.get(id))
      .filter((n): n is AiLayoutInputNode => Boolean(n));

    if (rightNodes.length === 0 && !hasNestedSubgroups) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат row-img-left: нет контента справа",
      };
    }

    // Геометрическая проверка: если есть плоские правые ноды, картинка должна быть левее и пересекаться по Y
    if (rightNodes.length > 0) {
      const imgCenterX = imgNode.x + imgNode.w / 2;
      const avgRightX =
        rightNodes.reduce((s, n) => s + n.x + n.w / 2, 0) / rightNodes.length;
      if (avgRightX <= imgCenterX) {
        return {
          valid: false,
          slotBindings: [],
          summary: "Откат row-img-left: картинка не слева от правого блока",
        };
      }

      const rightMinY = Math.min(...rightNodes.map((n) => n.y));
      const rightMaxY = Math.max(...rightNodes.map((n) => n.y + n.h));
      const yOverlap =
        Math.min(imgNode.y + imgNode.h, rightMaxY) - Math.max(imgNode.y, rightMinY);
      if (yOverlap < -48) {
        return {
          valid: false,
          slotBindings: [],
          summary: "Откат row-img-left: картинка и правый блок не в одном горизонтальном уровне",
        };
      }
    }

    const slotBindings: AiSlotBinding[] = [
      { slot: "image", donorIds: [imgNode.id] },
    ];
    if (titleId) slotBindings.push({ slot: "title", donorIds: [titleId] });
    if (descIds.length > 0) {
      slotBindings.push({ slot: "descriptions", donorIds: descIds });
    }
    if (metaId) slotBindings.push({ slot: "meta", donorIds: [metaId] });
    if (ctaIds.length > 0) {
      slotBindings.push({ slot: "cta", donorIds: ctaIds });
    }
    if (otherRightIds.length > 0) {
      slotBindings.push({ slot: "right_nodes", donorIds: otherRightIds });
    }
    if (rowBgId) slotBindings.push({ slot: "row_bg", donorIds: [rowBgId] });

    const rightCountLabel = hasNestedSubgroups
      ? `${rightNodes.length} элем. + вложенные группы`
      : `${rightNodes.length} элем.`;
    return {
      valid: true,
      slotBindings,
      summary: `картинка слева + ${rightCountLabel} справа`,
    };
  }

  // ─── 3e. sections/accordion: вертикальный список вопросов с шевроном/плюсом справа ───
  if (templateId === "sections/accordion") {
    const textNodes = groupNodes.filter(
      (n) => (n.role === "text" || n.role === "action") && (n.text || "").trim(),
    );
    if (textNodes.length < 2) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат accordion: меньше 2 текстовых нод",
      };
    }

    const prompt = `
You are refining a vertical FAQ / collapsible accordion ("sections/accordion").
${somNote}${buildBoxesNote(containerBoxes)}Below are candidate Figma nodes (with mark, relative x, y, w, h, tag, role, styleSummary, svgKind, text).
Extract ONLY the accordion items stacked top-to-bottom:
- "titleDonorId": question / header text node ID of that accordion row.
- "bodyDonorId": optional visible expanded answer text node ID directly below that question, or "" if collapsed.
Exclude any section title above the accordion and exclude arrow/chevron SVG icons.
Nodes:
${JSON.stringify(groupNodes)}
`;

    const body = {
      contents: [
        {
          role: "user",
          parts: buildUserParts(prompt, previewImagePart, annotatedImagePart),
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
        responseSchema: {
          type: "OBJECT",
          properties: {
            items: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  titleDonorId: { type: "STRING" },
                  bodyDonorId: { type: "STRING" },
                },
                required: ["titleDonorId", "bodyDonorId"],
              },
            },
          },
          required: ["items"],
        },
      },
    };

    const { data } = await callGeminiJson<{
      items?: Array<{ titleDonorId: string; bodyDonorId: string }>;
    }>({
      apiKey,
      body,
      timeoutMs: 20000,
    });

    const nodeById = new Map(groupNodes.map((n) => [n.id, n]));
    const used = new Set<string>();
    const pairs: Array<{ title: AiLayoutInputNode; bodyId: string }> = [];

    for (const it of data?.items || []) {
      const tid = (it.titleDonorId || "").trim();
      const tNode = nodeById.get(tid);
      if (
        !tid ||
        !tNode ||
        used.has(tid) ||
        (tNode.role !== "text" && tNode.role !== "action")
      ) {
        continue;
      }
      used.add(tid);
      const bid = (it.bodyDonorId || "").trim();
      const bNode = bid ? nodeById.get(bid) : undefined;
      const validBodyId =
        bNode && !used.has(bid) && (bNode.role === "text" || bNode.role === "action")
          ? bid
          : "";
      if (validBodyId) used.add(validBodyId);
      pairs.push({ title: tNode, bodyId: validBodyId });
    }

    // Геометрическая проверка: заголовки должны идти вертикально (на разных Y, схожем X)
    if (pairs.length < 2) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат accordion: меньше 2 строк",
      };
    }

    pairs.sort((a, b) => a.title.y - b.title.y);
    const ySpan = pairs[pairs.length - 1].title.y - pairs[0].title.y;
    if (ySpan < 24) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат accordion: строки лежат горизонтально, а не вертикально",
      };
    }

    const slotBindings: AiSlotBinding[] = [
      {
        slot: "item_titles",
        donorIds: pairs.map((p) => p.title.id),
      },
    ];
    const bodyIds = pairs.map((p) => p.bodyId).filter(Boolean);
    if (bodyIds.length > 0) {
      slotBindings.push({ slot: "item_bodies", donorIds: bodyIds });
    }

    return {
      valid: true,
      slotBindings,
      summary: `${pairs.length} строк аккордеона`,
    };
  }

  // ─── 3f. inputs/search-f vs inputs/search-small: точная проверка наличия рамки/плейсхолдера ───
  if (templateId === "inputs/search-f") {
    const svgIcon = groupNodes.find((n) => n.role === "svg");
    const placeholderNode = groupNodes.find(
      (n) => (n.role === "text" || n.role === "action") && (n.text || "").trim(),
    );
    const hasElongatedBox = Boolean(
      containerBoxes?.some((b) => b.w >= 90 && b.h >= 22 && b.h <= 72),
    );
    const hasWideGroup =
      groupNodes.some((n) => n.w >= 90) || hasElongatedBox;

    if (!svgIcon && !placeholderNode) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат search-f: нет лупы или текста",
      };
    }
    if (!placeholderNode && !hasWideGroup) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат search-f: это компактная иконка (search-small), а не инпут",
      };
    }

    const slotBindings: AiSlotBinding[] = [];
    if (placeholderNode) {
      slotBindings.push({
        slot: "placeholder",
        donorIds: [placeholderNode.id],
      });
    }
    if (svgIcon) {
      slotBindings.push({ slot: "icon", donorIds: [svgIcon.id] });
    }

    return {
      valid: true,
      slotBindings,
      summary: placeholderNode
        ? `поиск с инпутом ("${placeholderNode.text}")`
        : "поиск с инпутом",
    };
  }

  if (templateId === "inputs/search-small") {
    const svgIcon = groupNodes.find(
      (n) => n.role === "svg" && n.w <= 56 && n.h <= 56,
    );
    const hasElongatedText = groupNodes.some(
      (n) => (n.role === "text" || n.role === "action") && (n.text || "").trim(),
    );
    if (!svgIcon || hasElongatedText) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат search-small: не компактная одиночная иконка",
      };
    }
    return {
      valid: true,
      slotBindings: [{ slot: "icon", donorIds: [svgIcon.id] }],
      summary: "компактная иконка поиска",
    };
  }

  // ─── 3g. inputs/range-wrap-js: линия/трек + бегунок любой формы на линии + индикатор значения рядом ───
  if (templateId === "inputs/range-wrap-js") {
    const prompt = `
You are refining a range slider control ("inputs/range-wrap-js") from Figma nodes and its screenshot.
${somNote}${buildBoxesNote(containerBoxes)}A range slider ALWAYS consists of:
- a horizontal line / track (1 full track bar, or 2 overlapping bars: background track + active filled segment),
- a draggable thumb / runner handle sitting ON that line (of ANY shape: circle, square, rounded rectangle, pill, vertical tick, or SVG),
- a nearby value indicator text (number, price, percentage, or unit positioned ABOVE, BELOW, or BESIDE the line),
- and optionally a descriptive field label text.

From the candidate nodes below, identify ONLY the nodes belonging to this range slider:
- "trackDonorIds": array of exact node IDs forming the horizontal track line(s).
- "thumbDonorId": exact node ID of the thumb/runner handle on the line, or "" if the track+thumb are merged into a single SVG.
- "valueDonorId": exact node ID of the nearby value indicator text (above, below, or beside the line), or "".
- "labelDonorId": optional field label text node ID, or "".
Use ONLY exact IDs from the provided nodes.

Nodes:
${JSON.stringify(groupNodes)}
`;

    const body = {
      contents: [
        {
          role: "user",
          parts: buildUserParts(prompt, previewImagePart, annotatedImagePart),
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
        responseSchema: {
          type: "OBJECT",
          properties: {
            trackDonorIds: { type: "ARRAY", items: { type: "STRING" } },
            thumbDonorId: { type: "STRING" },
            valueDonorId: { type: "STRING" },
            labelDonorId: { type: "STRING" },
          },
          required: [
            "trackDonorIds",
            "thumbDonorId",
            "valueDonorId",
            "labelDonorId",
          ],
        },
      },
    };

    const { data } = await callGeminiJson<{
      trackDonorIds?: string[];
      thumbDonorId?: string;
      valueDonorId?: string;
      labelDonorId?: string;
    }>({
      apiKey,
      body,
      timeoutMs: 20000,
    });

    const nodeById = new Map(groupNodes.map((n) => [n.id, n]));
    const used = new Set<string>();

    const trackIds: string[] = [];
    for (const rawId of data?.trackDonorIds || []) {
      const id = (rawId || "").trim();
      if (id && nodeById.has(id) && !used.has(id)) {
        used.add(id);
        trackIds.push(id);
      }
    }

    const claimSingle = (rawId?: string): string => {
      const id = (rawId || "").trim();
      if (!id || !nodeById.has(id) || used.has(id)) return "";
      used.add(id);
      return id;
    };

    const thumbId = claimSingle(data?.thumbDonorId);
    const valueId = claimSingle(data?.valueDonorId);
    const labelId = claimSingle(data?.labelDonorId);

    const hasTrack = trackIds.length > 0;
    const hasThumb = Boolean(thumbId);
    const hasSvgCombined =
      trackIds.some((id) => nodeById.get(id)?.role === "svg") ||
      groupNodes.some((n) => n.role === "svg" && n.w >= 48);

    if (!hasTrack && !hasThumb) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат range-wrap-js: не найдена линия трека и бегунок",
      };
    }

    if (!hasThumb && !hasSvgCombined && !valueId) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат range-wrap-js: голая линия без бегунка и индикатора",
      };
    }

    const slotBindings: AiSlotBinding[] = [];
    if (valueId) slotBindings.push({ slot: "value", donorIds: [valueId] });
    if (labelId) slotBindings.push({ slot: "label", donorIds: [labelId] });
    if (trackIds.length > 0) {
      slotBindings.push({ slot: "track", donorIds: trackIds });
    }
    if (thumbId) slotBindings.push({ slot: "thumb", donorIds: [thumbId] });

    const valueText = valueId ? nodeById.get(valueId)?.text : "";
    return {
      valid: true,
      slotBindings,
      summary: valueText
        ? `ползунок (значение: "${valueText}")`
        : "ползунок диапазона",
    };
  }

  // ─── 3h. buttons/*: детерминированная проверка и привязка слотов для кнопок ───
  if (templateId.startsWith("buttons/")) {
    const textNodes = groupNodes.filter(
      (n) => (n.role === "text" || n.role === "action") && (n.text || "").trim(),
    );
    const iconNodes = groupNodes.filter(
      (n) =>
        n.role === "svg" ||
        (n.role === "image" && n.w <= 48 && n.h <= 48),
    );
    const boxNodes = groupNodes.filter(
      (n) => n.role === "text" && !(n.text || "").trim(),
    );

    const isIconOnlyTpl =
      templateId === "buttons/button-svg-l" ||
      templateId === "buttons/button-svg-r";

    if (textNodes.length > 1 || iconNodes.length > 2) {
      return {
        valid: false,
        slotBindings: [],
        summary: `Откат ${templateId}: в одной кнопке должен быть максимум 1 текст (смежные кнопки не объединяются)`,
      };
    }

    if (textNodes.some((t) => (t.text || "").trim().length > 64)) {
      return {
        valid: false,
        slotBindings: [],
        summary: `Откат ${templateId}: слишком длинный текст для кнопки`,
      };
    }

    if (isIconOnlyTpl) {
      if (textNodes.length > 0 || iconNodes.length === 0) {
        return {
          valid: false,
          slotBindings: [],
          summary: `Откат ${templateId}: иконочная кнопка не должна содержать текст`,
        };
      }
      const slotBindings: AiSlotBinding[] = [
        { slot: "icon", donorIds: [iconNodes[0].id] },
      ];
      if (boxNodes[0]) {
        slotBindings.push({ slot: "box", donorIds: [boxNodes[0].id] });
      }
      return {
        valid: true,
        slotBindings,
        summary: "иконочная кнопка",
      };
    }

    if (textNodes.length === 0) {
      return {
        valid: false,
        slotBindings: [],
        summary: `Откат ${templateId}: у текстовой кнопки нет текста`,
      };
    }

    const slotBindings: AiSlotBinding[] = [
      { slot: "label", donorIds: [textNodes[0].id] },
    ];
    if (iconNodes[0]) {
      slotBindings.push({ slot: "icon", donorIds: [iconNodes[0].id] });
    }
    if (boxNodes[0]) {
      slotBindings.push({ slot: "box", donorIds: [boxNodes[0].id] });
    }

    return {
      valid: true,
      slotBindings,
      summary: iconNodes[0]
        ? `кнопка "${textNodes[0].text}" + иконка`
        : `кнопка "${textNodes[0].text}"`,
    };
  }

  // ─── 4. Универсальное уточнение для остальных шаблонов ───
  const allowedSlots = pattern?.slots || ["title", "items", "images"];
  const prompt = `
Map the following Figma nodes of this group to the exact slots of template "${templateId}".
${somNote}${buildBoxesNote(containerBoxes)}Allowed slot names: ${JSON.stringify(allowedSlots)}.
Expected parts: ${(pattern?.expectedParts || []).join(", ")}.
Nodes:
${JSON.stringify(groupNodes)}
`;

  const body = {
    contents: [
      {
        role: "user",
        parts: buildUserParts(prompt, previewImagePart, annotatedImagePart),
      },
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