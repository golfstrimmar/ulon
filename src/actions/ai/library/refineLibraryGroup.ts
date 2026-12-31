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
Below are candidate Figma nodes (with relative x, y, w, h, tag, role, fontClass, text, hint).
1. Identify the horizontal row of tab buttons across the top of the tabs component, ordered left-to-right ("tabs"):
   - "labelDonorId": exact node ID of the tab button text label.
   - "iconDonorId": exact node ID of the icon (role "svg" or small icon image) inside that same tab button, or "" if the tab button has no icon.
   - "boxDonorId": exact node ID of an empty background/underline shape node strictly for that single tab button if one exists in the list, otherwise "".
2. Set "activeTabIndex" (0-based integer into "tabs") to the tab that is visually active/selected in the screenshot (highlighted background, accent color, underline, or active state).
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
        { role: "user", parts: buildUserParts(prompt, previewImagePart) },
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

    // Гарантируем порядок вкладок слева направо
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

  // ─── 3d. features/row-img-left: картинка слева + колонка текста справа ───
  if (templateId === "features/row-img-left") {
    const imgNodes = groupNodes.filter((n) => n.role === "image");
    const textNodes = groupNodes.filter(
      (n) => (n.role === "text" || n.role === "action") && (n.text || "").trim(),
    );
    if (imgNodes.length === 0 || textNodes.length === 0) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат row-img-left: нужна картинка слева и текст справа",
      };
    }

    const prompt = `
You are refining a two-column "image on the left + text column on the right" block ("features/row-img-left").
Below are candidate Figma nodes (with relative x, y, w, h, tag, role, fontClass, text, hint).
1. Pick "imageDonorId": exact node ID of the image/photo on the left side of this row.
2. Pick the right-hand column elements (ONLY from nodes positioned to the right of that image; exclude any overall section heading above the row):
   - "titleDonorId": exact node ID of the main heading (e.g. largest/top heading) on the right, or "" if none.
   - "descriptionDonorIds": array of paragraph/body text node IDs on the right ordered top-to-bottom (by y), or [].
   - "metaDonorId": optional short meta/eyebrow/label/date/badge text node ID on the right, or "".
   - "ctaDonorIds": optional CTA button node ID(s) on the right (the button label node ID + its optional button background shape ID), or [].
3. Pick "rowBgDonorId": optional single empty background shape node ID that encloses the entire row, or "".
Use ONLY exact IDs from the provided nodes. Each node ID may appear in at most one place.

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
            imageDonorId: { type: "STRING" },
            titleDonorId: { type: "STRING" },
            descriptionDonorIds: { type: "ARRAY", items: { type: "STRING" } },
            metaDonorId: { type: "STRING" },
            ctaDonorIds: { type: "ARRAY", items: { type: "STRING" } },
            rowBgDonorId: { type: "STRING" },
          },
          required: [
            "imageDonorId",
            "titleDonorId",
            "descriptionDonorIds",
            "metaDonorId",
            "ctaDonorIds",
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
    if (!imgNode || imgNode.role !== "image") {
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
    const rowBgId = claimOne(data?.rowBgDonorId);

    const rightIds = [titleId, metaId, ...descIds, ...ctaIds].filter(Boolean);
    const rightTextNodes = rightIds
      .map((id) => nodeById.get(id))
      .filter(
        (n): n is AiLayoutInputNode =>
          Boolean(n) && (n!.role === "text" || n!.role === "action"),
      );

    if (rightTextNodes.length === 0) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат row-img-left: нет текстовых нод справа",
      };
    }

    // Геометрическая проверка: картинка действительно слева от правого текстового столбца
    const imgCenterX = imgNode.x + imgNode.w / 2;
    const avgRightX =
      rightTextNodes.reduce((s, n) => s + n.x + n.w / 2, 0) /
      rightTextNodes.length;
    if (avgRightX <= imgCenterX) {
      return {
        valid: false,
        slotBindings: [],
        summary: "Откат row-img-left: картинка не слева от текста",
      };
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
    if (rowBgId) slotBindings.push({ slot: "row_bg", donorIds: [rowBgId] });

    return {
      valid: true,
      slotBindings,
      summary: `картинка слева + ${rightTextNodes.length} элем. справа`,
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
