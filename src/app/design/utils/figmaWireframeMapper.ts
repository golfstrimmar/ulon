import type {
  AiLayoutInputNode,
  ManualSkeletonGroup,
  TracingSectionContext,
} from "@/actions/generateWireframeLayoutAction";
import type { FigmaDonorSnapshot } from "@/actions/hydrateWireframeLibraryAction";
import type { AnnotatableManualBox } from "@/app/design/utils/annotateFigmaPreview";
import {
  enrichStructureWithSvgAndShapes,
  extractStructureFromJson,
  type FigmaStructureItem,
} from "@/app/design/models/figmaTextNode.model";
import { extractImagesFromJson } from "@/app/design/models/figmaImageNode.model";
import {
  extractSvgsFromJson,
  isCssBoxSvg,
} from "@/app/design/models/figmaSvgNode.model";

export interface LibraryTemplateOption {
  id: string;
  label: string;
  title: string;
  group: "Для шапки" | "Общие" | "Формы и инпуты" | "Кнопки";
}

export const LIBRARY_TEMPLATE_OPTIONS: readonly LibraryTemplateOption[] = [
  {
    id: "features/ul-li-ul",
    label: "ul-li-ul",
    title: "Многоколоночный каталог ссылок",
    group: "Общие",
  },
  {
    id: "features/soc",
    label: "soc",
    title: "Ряд иконок соцсетей",
    group: "Общие",
  },
  {
    id: "features/menu-horisontal",
    label: "menu-horisontal",
    title: "Горизонтальное меню / ссылки",
    group: "Общие",
  },
  {
    id: "cards/cards-grid",
    label: "cards-grid",
    title: "Сетка или ряд карточек",
    group: "Общие",
  },
  {
    id: "sections/accordion",
    label: "accordion",
    title: "Аккордеон / FAQ",
    group: "Общие",
  },
  {
    id: "features/row-img-left",
    label: "row-img-left",
    title: "Картинка слева + текст справа",
    group: "Общие",
  },
  {
    id: "features/header-menu",
    label: "header-menu",
    title: "Меню шапки + встроенный мобильный бургер",
    group: "Для шапки",
  },
  {
    id: "inputs/search-f",
    label: "search-f",
    title: "Поле поиска с кнопкой",
    group: "Для шапки",
  },
  {
    id: "inputs/search-small",
    label: "search-small",
    title: "Иконка поиска с выпадающим инпутом",
    group: "Для шапки",
  },
  {
    id: "inputs/input-underline",
    label: "input-underline",
    title: "Текстовый инпут с нижней линией",
    group: "Формы и инпуты",
  },
  {
    id: "inputs/textarea",
    label: "textarea",
    title: "Многострочное текстовое поле",
    group: "Формы и инпуты",
  },
  {
    id: "inputs/textarea-field",
    label: "textarea-field",
    title: "Многострочное поле с плавающим лейблом",
    group: "Формы и инпуты",
  },
  {
    id: "inputs/range-wrap-js",
    label: "range-wrap-js",
    title: "Ползунок диапазона (range slider)",
    group: "Формы и инпуты",
  },
  {
    id: "buttons/button",
    label: "button",
    title: "Базовая кнопка",
    group: "Кнопки",
  },
  {
    id: "buttons/button-primary",
    label: "button-primary",
    title: "Акцентная кнопка с иконкой",
    group: "Кнопки",
  },
  {
    id: "buttons/button-grey",
    label: "button-grey",
    title: "Светлая/серая скруглённая кнопка",
    group: "Кнопки",
  },
  {
    id: "buttons/button-teal",
    label: "button-teal",
    title: "Контурная кнопка (outline)",
    group: "Кнопки",
  },
  {
    id: "buttons/button-anker",
    label: "button-anker",
    title: "Якорная кнопка-скролл",
    group: "Кнопки",
  },
  {
    id: "buttons/button-svg-l",
    label: "button-svg-l",
    title: "Иконочная кнопка (влево / квадрат-круг)",
    group: "Кнопки",
  },
  {
    id: "buttons/button-svg-r",
    label: "button-svg-r",
    title: "Иконочная кнопка (вправо)",
    group: "Кнопки",
  },
];

export const ALL_LIBRARY_TEMPLATE_IDS = LIBRARY_TEMPLATE_OPTIONS.map(
  (t) => t.id,
);

export interface DesignManualBox {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tag?: string;
  hintDirection?: "auto" | "row" | "column" | "wrap";
}

export interface PagePreviewSectionRect {
  sectionId: string;
  sectionName: string;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
}

export interface PagePreviewBounds {
  minX: number;
  minY: number;
  pageWidth: number;
  pageHeight: number;
  sections: PagePreviewSectionRect[];
}

export interface SectionManualMappingResult {
  annotatableManualBoxes: AnnotatableManualBox[];
  manualSkeleton: ManualSkeletonGroup[];
}

export interface PreparedFigmaSectionForAi {
  sectionId: string;
  sectionName: string;
  x: number;
  y: number;
  width: number;
  height: number;
  previewImage?: string;
  suggestedContext: TracingSectionContext;
  nodes: AiLayoutInputNode[];
  donorsById: Record<string, FigmaDonorSnapshot>;
}

function guessSectionContext(name?: string): TracingSectionContext {
  const n = (name || "").toLowerCase();
  if (/header|nav|navbar|шапк|меню/.test(n)) return "header";
  if (/hero|banner|первый экран/.test(n)) return "hero";
  if (/faq|accordion|вопрос/.test(n)) return "faq";
  if (/form|contact|request|форм|заяв/.test(n)) return "form";
  if (/gallery|cases|portfolio|галере/.test(n)) return "gallery";
  if (/slider|carousel|слайдер/.test(n)) return "slider";
  if (/footer|подвал|футер/.test(n)) return "footer";
  return "auto";
}

export function extractSectionsForAiMatching(
  parsedJson: unknown,
): PreparedFigmaSectionForAi[] {
  if (!parsedJson) return [];

  const rawStructure = extractStructureFromJson(parsedJson);
  if (rawStructure.length === 0) return [];

  const enriched = enrichStructureWithSvgAndShapes(rawStructure, parsedJson);
  const allImages = extractImagesFromJson(parsedJson);
  const allSvgs = extractSvgsFromJson(parsedJson).filter(
    (s) => !isCssBoxSvg(s),
  );

  return enriched.map((sec, idx) => {
    const secId = sec.id || `sec-${idx}`;
    const secOriginX = typeof sec.x === "number" ? sec.x : 0;
    const secOriginY = typeof sec.y === "number" ? sec.y : 0;

    const nodes: AiLayoutInputNode[] = [];
    const donorsById: Record<string, FigmaDonorSnapshot> = {};
    const seenIds = new Set<string>();

    const walkStruct = (item: FigmaStructureItem, isRoot = false) => {
      const hasChildren =
        Array.isArray(item.children) && item.children.length > 0;
      const text = (item.text || "").trim();

      if (!isRoot && (text || !hasChildren)) {
        const id = item.id || `node-${nodes.length + 1}`;
        if (!seenIds.has(id)) {
          seenIds.add(id);
          const tag = (item.tag || "div").toLowerCase();
          const role: AiLayoutInputNode["role"] =
            tag === "button" || tag === "a" ? "action" : "text";

          nodes.push({
            id,
            tag,
            role,
            text: text || undefined,
            fontClass: item.className || undefined,
            hint: item.name || undefined,
            x: Math.round((item.x ?? secOriginX) - secOriginX),
            y: Math.round((item.y ?? secOriginY) - secOriginY),
            w: Math.round(item.width ?? 0),
            h: Math.round(item.height ?? 0),
          });

          donorsById[id] = {
            id,
            tag,
            role,
            text,
            className: item.className,
          };
        }
      }

      if (hasChildren) {
        for (const ch of item.children!) {
          walkStruct(ch, false);
        }
      }
    };

    walkStruct(sec, true);

    for (const img of allImages) {
      if (img.sectionId && img.sectionId !== secId) continue;
      const id = img.id || `img-${nodes.length + 1}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      nodes.push({
        id,
        tag: "img",
        role: "image",
        hint: img.name || "image",
        x: Math.round((img.x ?? secOriginX) - secOriginX),
        y: Math.round((img.y ?? secOriginY) - secOriginY),
        w: Math.round(img.width ?? 0),
        h: Math.round(img.height ?? 0),
      });

      donorsById[id] = {
        id,
        tag: "img",
        role: "image",
        src: img.data,
        alt: img.name,
      };
    }

    for (const svg of allSvgs) {
      if (svg.sectionId && svg.sectionId !== secId) continue;
      const id = svg.id || `svg-${nodes.length + 1}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      nodes.push({
        id,
        tag: "svg",
        role: "svg",
        hint: svg.name || "icon",
        x: Math.round((svg.x ?? secOriginX) - secOriginX),
        y: Math.round((svg.y ?? secOriginY) - secOriginY),
        w: Math.round(svg.width ?? 0),
        h: Math.round(svg.height ?? 0),
      });

      donorsById[id] = {
        id,
        tag: "svg",
        role: "svg",
        alt: svg.name,
      };
    }

    nodes.sort((a, b) => (Math.abs(a.y - b.y) > 8 ? a.y - b.y : a.x - b.x));

    return {
      sectionId: secId,
      sectionName: sec.name || `Section ${idx + 1}`,
      x: Math.round(secOriginX),
      y: Math.round(secOriginY),
      width: Math.round(sec.width ?? 1440),
      height: Math.round(sec.height ?? 600),
      previewImage: sec.preview,
      suggestedContext: guessSectionContext(sec.name),
      nodes,
      donorsById,
    };
  });
}

/**
 * Вычисляет общие 1x-границы склеенного главного скриншота и позицию каждой секции внутри него.
 */
export function computePagePreviewBounds(
  parsedJson: unknown,
): PagePreviewBounds | null {
  if (!parsedJson) return null;
  const structure = extractStructureFromJson(parsedJson);
  if (structure.length === 0) return null;

  const withPreview = structure.filter(
    (s) => typeof s.preview === "string" && s.preview.length > 0,
  );
  const basis = withPreview.length > 0 ? withPreview : structure;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const item of basis) {
    const x = typeof item.x === "number" && Number.isFinite(item.x) ? item.x : 0;
    const y = typeof item.y === "number" && Number.isFinite(item.y) ? item.y : 0;
    const w =
      typeof item.width === "number" &&
      Number.isFinite(item.width) &&
      item.width > 0
        ? item.width
        : 1440;
    const h =
      typeof item.height === "number" &&
      Number.isFinite(item.height) &&
      item.height > 0
        ? item.height
        : 600;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x + w > maxX) maxX = x + w;
    if (y + h > maxY) maxY = y + h;
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null;

  const pageWidth = Math.max(1, Math.ceil(maxX - minX));
  const pageHeight = Math.max(1, Math.ceil(maxY - minY));

  const sections: PagePreviewSectionRect[] = structure.map((item, idx) => {
    const x = typeof item.x === "number" && Number.isFinite(item.x) ? item.x : 0;
    const y = typeof item.y === "number" && Number.isFinite(item.y) ? item.y : 0;
    const w =
      typeof item.width === "number" &&
      Number.isFinite(item.width) &&
      item.width > 0
        ? item.width
        : 1440;
    const h =
      typeof item.height === "number" &&
      Number.isFinite(item.height) &&
      item.height > 0
        ? item.height
        : 600;

    return {
      sectionId: item.id || `sec-${idx}`,
      sectionName: item.name || `Section ${idx + 1}`,
      offsetX: Math.round(x - minX),
      offsetY: Math.round(y - minY),
      width: Math.round(w),
      height: Math.round(h),
    };
  });

  return {
    minX,
    minY,
    pageWidth,
    pageHeight,
    sections,
  };
}

export function isNodeInsideManualRect(
  node: { x: number; y: number; w: number; h: number },
  box: { x: number; y: number; w: number; h: number },
  tol = 8,
): boolean {
  const cx = node.x + node.w / 2;
  const cy = node.y + node.h / 2;
  if (
    cx >= box.x - tol &&
    cx <= box.x + box.w + tol &&
    cy >= box.y - tol &&
    cy <= box.y + box.h + tol
  ) {
    return true;
  }

  const ix1 = Math.max(node.x, box.x);
  const iy1 = Math.max(node.y, box.y);
  const ix2 = Math.min(node.x + node.w, box.x + box.w);
  const iy2 = Math.min(node.y + node.h, box.y + box.h);
  if (ix2 <= ix1 || iy2 <= iy1) return false;

  const nodeArea = Math.max(1, node.w * node.h);
  const interArea = (ix2 - ix1) * (iy2 - iy1);
  return interArea / nodeArea >= 0.5;
}

function isBoxCenterInsideParent(
  child: { x: number; y: number; w: number; h: number },
  parent: { x: number; y: number; w: number; h: number },
  tol = 6,
): boolean {
  const childArea = Math.max(1, child.w * child.h);
  const parentArea = Math.max(1, parent.w * parent.h);
  if (parentArea <= childArea * 1.05) return false;

  const cx = child.x + child.w / 2;
  const cy = child.y + child.h / 2;
  return (
    cx >= parent.x - tol &&
    cx <= parent.x + parent.w + tol &&
    cy >= parent.y - tol &&
    cy <= parent.y + parent.h + tol
  );
}

/**
 * Проецирует рамки, нарисованные поверх общего скриншота страницы,
 * в локальные 1x-координаты конкретной секции и привязывает её ноды-доноры.
 */
export function mapPageManualBoxesToSection(params: {
  pageBounds: PagePreviewBounds;
  sectionId: string;
  manualBoxes: DesignManualBox[];
  canvasSize: { width: number; height: number };
  sectionNodes: Array<{ id: string; x: number; y: number; w: number; h: number }>;
}): SectionManualMappingResult | null {
  const { pageBounds, sectionId, manualBoxes, canvasSize, sectionNodes } =
    params;
  if (
    manualBoxes.length === 0 ||
    canvasSize.width <= 10 ||
    canvasSize.height <= 10
  ) {
    return null;
  }

  const secRect = pageBounds.sections.find((s) => s.sectionId === sectionId);
  if (!secRect) return null;

  const sx = pageBounds.pageWidth / canvasSize.width;
  const sy = pageBounds.pageHeight / canvasSize.height;

  const localRects: Array<{
    label: string;
    box: DesignManualBox;
    x: number;
    y: number;
    w: number;
    h: number;
  }> = [];

  manualBoxes.forEach((box, idx) => {
    const px = box.x * sx;
    const py = box.y * sy;
    const pw = box.width * sx;
    const ph = box.height * sy;
    const boxArea = Math.max(1, pw * ph);
    const secArea = Math.max(1, secRect.width * secRect.height);

    const ix1 = Math.max(px, secRect.offsetX);
    const iy1 = Math.max(py, secRect.offsetY);
    const ix2 = Math.min(px + pw, secRect.offsetX + secRect.width);
    const iy2 = Math.min(py + ph, secRect.offsetY + secRect.height);
    if (ix2 <= ix1 || iy2 <= iy1) return;

    const interArea = (ix2 - ix1) * (iy2 - iy1);
    const cx = px + pw / 2;
    const cy = py + ph / 2;
    const centerInSec =
      cx >= secRect.offsetX - 6 &&
      cx <= secRect.offsetX + secRect.width + 6 &&
      cy >= secRect.offsetY - 6 &&
      cy <= secRect.offsetY + secRect.height + 6;

    if (
      !centerInSec &&
      interArea / boxArea < 0.35 &&
      interArea / secArea < 0.35
    ) {
      return;
    }

    const lx = Math.max(0, Math.round(ix1 - secRect.offsetX));
    const ly = Math.max(0, Math.round(iy1 - secRect.offsetY));
    const lw = Math.max(4, Math.round(ix2 - ix1));
    const lh = Math.max(4, Math.round(iy2 - iy1));

    localRects.push({
      label: `M${idx + 1}`,
      box,
      x: lx,
      y: ly,
      w: lw,
      h: lh,
    });
  });

  if (localRects.length === 0) return null;

  localRects.sort((a, b) => {
    if (Math.abs(a.y - b.y) > 10) return a.y - b.y;
    if (Math.abs(a.x - b.x) > 10) return a.x - b.x;
    return b.w * b.h - a.w * a.h;
  });

  const parentByLabel = new Map<string, string>();
  for (const item of localRects) {
    const candidates = localRects
      .filter(
        (cand) =>
          cand.label !== item.label && isBoxCenterInsideParent(item, cand),
      )
      .sort((a, b) => a.w * a.h - b.w * b.h);
    parentByLabel.set(item.label, candidates[0]?.label || "");
  }

  const nodesByLabel = new Map<string, string[]>();
  for (const r of localRects) nodesByLabel.set(r.label, []);

  for (const node of sectionNodes) {
    const enclosing = localRects
      .filter((r) => isNodeInsideManualRect(node, r))
      .sort((a, b) => a.w * a.h - b.w * b.h);
    if (enclosing[0]) {
      nodesByLabel.get(enclosing[0].label)!.push(node.id);
    }
  }

  const annotatableManualBoxes: AnnotatableManualBox[] = localRects.map((r) => ({
    label: r.label,
    hint:
      r.box.hintDirection && r.box.hintDirection !== "auto"
        ? r.box.hintDirection
        : r.box.tag || undefined,
    x: r.x,
    y: r.y,
    w: r.w,
    h: r.h,
  }));

  const manualSkeleton: ManualSkeletonGroup[] = localRects.map((r) => ({
    id: r.label,
    parentId: parentByLabel.get(r.label) || "",
    label: r.label,
    hintTag: r.box.tag || "auto",
    hintDirection: r.box.hintDirection || "auto",
    hintTemplateId: "auto",
    x: r.x,
    y: r.y,
    w: r.w,
    h: r.h,
    containedNodeIds: nodesByLabel.get(r.label) || [],
  }));

  return {
    annotatableManualBoxes,
    manualSkeleton,
  };
}