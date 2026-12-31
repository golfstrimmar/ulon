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

  // ─── 3c. sections/tabs: кнопки табов (с иконками или без), активный таб и содержимое открытой вкладки ───
  if (templateId === "sections/tabs") {
    const textNodes = groupNodes.filter(
      (n) => (n.role === "text" || n.role === "action") && (n.text || "").trim(),
    );
    if (textNodes.length < 2) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат tabs: меньше 2 текстовых нод",
      };
    }

    const prompt = `
You are refining a horizontal tabs component ("sections/tabs") from Figma nodes and its visual screenshot.
${somNote}${buildBoxesNote(containerBoxes)}Below are candidate Figma nodes (with mark, relative x, y, w, h, tag, role, fontClass, styleSummary, parentFrameId, text, hint).
1. Identify the horizontal row of tab buttons across the top of the tabs component, ordered left-to-right ("tabs"):
   - "labelDonorId": exact node ID of the tab button text label.
   - "iconDonorId": exact node ID of the icon (role "svg" or small icon image) inside that same tab button, or "" if the tab button has no icon.
   - "boxDonorId": exact node ID of an empty background/underline shape node strictly for that single tab button if one exists in the list, otherwise "".
2. Set "activeTabIndex" (0-based integer into "tabs") to the tab that is visually active/selected in the screenshot (highlighted background, accent color, underline, bold style, or active state).
3. Collect "paneDonorIds": ALL exact node IDs belonging to the currently open tab content panel directly below the tab bar (headings, paragraphs, images, icons, card elements, slider elements, buttons, inner boxes).
   - EXCLUDE any overall section heading/intro located ABOVE the tab bar.
   - EXCLUDE all tab button nodes (labels, tab icons, tab boxes).
   - EXCLUDE any single huge outer background box that wraps the entire tabs component.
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
            tabs: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  labelDonorId: { type: "STRING" },
                  iconDonorId: { type: "STRING" },
                  boxDonorId: { type: "STRING" },
                },
                required: ["labelDonorId", "iconDonorId", "boxDonorId"],
              },
            },
            activeTabIndex: { type: "INTEGER" },
            paneDonorIds: {
              type: "ARRAY",
              items: { type: "STRING" },
            },
          },
          required: ["tabs", "activeTabIndex", "paneDonorIds"],
        },
      },
    };

    const { data } = await callGeminiJson<{
      tabs?: Array<{
        labelDonorId: string;
        iconDonorId: string;
        boxDonorId: string;
      }>;
      activeTabIndex?: number;
      paneDonorIds?: string[];
    }>({
      apiKey,
      body,
      timeoutMs: 22000,
      validate: (res) => Array.isArray(res.tabs),
    });

    const nodeById = new Map(groupNodes.map((n) => [n.id, n]));
    const usedIds = new Set<string>();
    const rawTabs = data?.tabs || [];

    const rawActiveIdx = Number(data?.activeTabIndex);
    const preferredActiveLabelId =
      Number.isFinite(rawActiveIdx) &&
      rawActiveIdx >= 0 &&
      rawActiveIdx < rawTabs.length
        ? rawTabs[Math.round(rawActiveIdx)]?.labelDonorId
        : undefined;

    const validTabs: Array<{
      labelDonorId: string;
      iconDonorId: string;
      boxDonorId: string;
      x: number;
    }> = [];

    for (const item of rawTabs) {
      const lblId = (item.labelDonorId || "").trim();
      const lblNode = nodeById.get(lblId);
      if (
        !lblId ||
        !lblNode ||
        usedIds.has(lblId) ||
        (lblNode.role !== "text" && lblNode.role !== "action")
      ) {
        continue;
      }
      usedIds.add(lblId);

      let iconId = (item.iconDonorId || "").trim();
      const iconNode = iconId ? nodeById.get(iconId) : undefined;
      if (
        !iconId ||
        !iconNode ||
        usedIds.has(iconId) ||
        (iconNode.role !== "svg" &&
          !(iconNode.role === "image" && iconNode.w <= 64 && iconNode.h <= 64))
      ) {
        iconId = "";
      } else {
        usedIds.add(iconId);
      }

      let boxId = (item.boxDonorId || "").trim();
      const boxNode = boxId ? nodeById.get(boxId) : undefined;
      if (!boxId || !boxNode || usedIds.has(boxId)) {
        boxId = "";
      } else {
        usedIds.add(boxId);
      }

      validTabs.push({
        labelDonorId: lblId,
        iconDonorId: iconId,
        boxDonorId: boxId,
        x: lblNode.x,
      });
    }

    if (validTabs.length < 2) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат tabs: подтверждено меньше 2 вкладок",
      };
    }

    validTabs.sort((a, b) => a.x - b.x);

    const activeIdx = preferredActiveLabelId
      ? Math.max(
          0,
          validTabs.findIndex((t) => t.labelDonorId === preferredActiveLabelId),
        )
      : 0;
    const activeDonorId = validTabs[activeIdx].labelDonorId;

    const paneIds: string[] = [];
    for (const rawPid of data?.paneDonorIds || []) {
      const pid = (rawPid || "").trim();
      if (pid && validIds.has(pid) && !usedIds.has(pid)) {
        usedIds.add(pid);
        paneIds.push(pid);
      }
    }

    const slotBindings: AiSlotBinding[] = [
      {
        slot: "tab_labels",
        donorIds: validTabs.map((t) => t.labelDonorId),
      },
    ];

    let iconsCount = 0;
    validTabs.forEach((t, idx) => {
      if (t.iconDonorId) {
        iconsCount += 1;
        slotBindings.push({
          slot: `tab_${idx}_icon`,
          donorIds: [t.iconDonorId],
        });
      }
      if (t.boxDonorId) {
        slotBindings.push({
          slot: `tab_${idx}_box`,
          donorIds: [t.boxDonorId],
        });
      }
    });

    if (paneIds.length > 0) {
      slotBindings.push({
        slot: "tab_pane_nodes",
        donorIds: paneIds,
      });
    }

    const iconsNote = iconsCount > 0 ? `иконок: ${iconsCount}` : "без иконок";
    return {
      valid: true,
      slotBindings,
      activeDonorId,
      summary: `${validTabs.length} табов (${iconsNote}, активный #${activeIdx + 1}, нод во вкладке: ${paneIds.length})`,
    };
  }

  // ─── 3d. features/row-img-left: картинка/визуал слева + колонка контента справа (в т.ч. вложенные подгруппы) ───
  if (templateId === "features/row-img-left") {
    const visualCandidates = groupNodes.filter(
      (n) =>
        (n.role === "image" && n.w >= 28 && n.h >= 28) ||
        (n.role === "svg" && n.w >= 40 && n.h >= 40),
    );
    const textNodes = groupNodes.filter(
      (n) => (n.role === "text" || n.role === "action") && (n.text || "").trim(),
    );

    if (visualCandidates.length === 0 || (textNodes.length === 0 && !hasNestedSubgroups)) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат row-img-left: нужна картинка/визуал слева и контент справа",
      };
    }

    const prompt = `
You are refining a two-column "image on the left + content column on the right" block ("features/row-img-left").
${somNote}${buildBoxesNote(containerBoxes)}Below are candidate Figma nodes directly assigned to this group (with mark, relative x, y, w, h, tag, role, fontClass, styleSummary, parentFrameId, text, hint). Note: there may also be nested child groups on the right side (handled separately).
1. Pick "imageDonorId": exact node ID of the primary visual/image/logo on the LEFT side of this row (role "image", or a large graphic "svg").
2. Pick the right-hand column elements located to the RIGHT of that image (exclude any overall section heading above the row):
   - "titleDonorId": exact node ID of the main heading on the right (if a flat heading exists), or "".
   - "descriptionDonorIds": array of paragraph/body text node IDs on the right ordered top-to-bottom, or [].
   - "metaDonorId": optional short meta/eyebrow/label/date/badge text node ID on the right, or "".
   - "ctaDonorIds": optional CTA button node ID(s) on the right, or [].
   - "otherRightDonorIds": any other leftover node IDs on the right (extra links, small icons, copyright, contact lines) that belong in the right column.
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
        !(imgNode.role === "svg" && imgNode.w >= 40 && imgNode.h >= 40))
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