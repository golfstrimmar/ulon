import {
  BREAKPOINTS,
  type BreakpointItem,
} from "@/app/plaza/components/PreviewArea/types/breakpoints";

export type BreakpointCategory =
  | "corridors"
  | "max_width"
  | "min_width"
  | "orientation";

export interface BreakpointMediaItem {
  selector: string;
  label: string;
  segment: string;
  category: BreakpointCategory;
  description: string;
  icon?: string;
}

/**
 * Основные отрезки (диапазоны), построенные строго по границам из breakpoints.ts:
 * 2xl: 1536px  => отрезок ≥ 1536px
 * xl:  1280px  => отрезок 1280px – 1535px
 * lg:  1024px  => отрезок 1024px – 1279px
 * md:  768px   => отрезок 768px – 1023px
 * sm:  640px   => отрезок 640px – 767px
 * xs:  480px   => отрезок 480px – 639px (в breakpoints.ts xs=375, max-width: 639px)
 * xxs: 320px   => отрезок ≤ 479px (в breakpoints.ts xxs=320, max-width: 479px)
 */
export const QUICK_BREAKPOINTS = [
  {
    id: "2xl",
    label: "2XL",
    segment: "≥1536px",
    title: "2XL range: 1536px and above (large monitors)",
    mediaQuery: "@media (min-width: 1536px)",
  },
  {
    id: "xl",
    label: "XL",
    segment: "1280–1535px",
    title: "XL range: 1280px to 1535px (laptops & desktops)",
    mediaQuery: "@media (min-width: 1280px) and (max-width: 1535px)",
  },
  {
    id: "lg",
    label: "LG",
    segment: "1024–1279px",
    title: "LG range: 1024px to 1279px (ultrabooks / landscape tablets)",
    mediaQuery: "@media (min-width: 1024px) and (max-width: 1279px)",
  },
  {
    id: "md",
    label: "MD",
    segment: "768–1023px",
    title: "MD range: 768px to 1023px (portrait tablets)",
    mediaQuery: "@media (min-width: 768px) and (max-width: 1023px)",
  },
  {
    id: "sm",
    label: "SM",
    segment: "640–767px",
    title: "SM range: 640px to 767px (large phones landscape)",
    mediaQuery: "@media (min-width: 640px) and (max-width: 767px)",
  },
  {
    id: "xs",
    label: "XS",
    segment: "480–639px",
    title: "XS range: 480px to 639px (portrait phones)",
    mediaQuery: "@media (min-width: 480px) and (max-width: 639px)",
  },
  {
    id: "xxs",
    label: "XXS",
    segment: "≤479px",
    title: "XXS range: 0 to 479px (small screens / iPhone SE)",
    mediaQuery: "@media (max-width: 479px)",
  },
] as const;

export const BREAKPOINT_CATEGORY_LABELS: Record<BreakpointCategory, string> = {
  corridors: "Screen Ranges (Corridors)",
  max_width: "Desktop-first (max-width)",
  min_width: "Mobile-first (min-width)",
  orientation: "Screen Orientation",
};

export const BREAKPOINT_LIBRARY: BreakpointMediaItem[] = [
  // ─── 1. ОТРЕЗКИ (ДИАПАЗОНЫ) ────────────────────────────────────────────────
  {
    selector: "@media (min-width: 1536px)",
    label: "2XL",
    segment: "≥ 1536px",
    category: "corridors",
    description: "Desktop HD, large monitors",
    icon: "🖥️",
  },
  {
    selector: "@media (min-width: 1280px) and (max-width: 1535px)",
    label: "XL",
    segment: "1280px – 1535px",
    category: "corridors",
    description: "Desktops & laptops",
    icon: "💻",
  },
  {
    selector: "@media (min-width: 1024px) and (max-width: 1279px)",
    label: "LG",
    segment: "1024px – 1279px",
    category: "corridors",
    description: "Ultrabooks, landscape tablets",
    icon: "💻",
  },
  {
    selector: "@media (min-width: 768px) and (max-width: 1023px)",
    label: "MD",
    segment: "768px – 1023px",
    category: "corridors",
    description: "Portrait tablets (iPad)",
    icon: "📟",
  },
  {
    selector: "@media (min-width: 640px) and (max-width: 767px)",
    label: "SM",
    segment: "640px – 767px",
    category: "corridors",
    description: "Landscape phones",
    icon: "📱",
  },
  {
    selector: "@media (min-width: 480px) and (max-width: 639px)",
    label: "XS",
    segment: "480px – 639px",
    category: "corridors",
    description: "Standard phones",
    icon: "📱",
  },
  {
    selector: "@media (max-width: 479px)",
    label: "XXS",
    segment: "≤ 479px",
    category: "corridors",
    description: "Compact phones",
    icon: "📱",
  },

  // ─── 2. DESKTOP-FIRST (MAX-WIDTH) ─────────────────────────────────────────
  {
    selector: "@media (max-width: 1535px)",
    label: "max-width: 1535px",
    segment: "≤ 1535px",
    category: "max_width",
    description: "Below 2XL (≤ 1535px)",
  },
  {
    selector: "@media (max-width: 1279px)",
    label: "max-width: 1279px",
    segment: "≤ 1279px",
    category: "max_width",
    description: "Below XL (≤ 1279px)",
  },
  {
    selector: "@media (max-width: 1023px)",
    label: "max-width: 1023px",
    segment: "≤ 1023px",
    category: "max_width",
    description: "Below LG (≤ 1023px)",
  },
  {
    selector: "@media (max-width: 767px)",
    label: "max-width: 767px",
    segment: "≤ 767px",
    category: "max_width",
    description: "Below MD (≤ 767px)",
  },
  {
    selector: "@media (max-width: 639px)",
    label: "max-width: 639px",
    segment: "≤ 639px",
    category: "max_width",
    description: "Below SM (≤ 639px)",
  },
  {
    selector: "@media (max-width: 479px)",
    label: "max-width: 479px",
    segment: "≤ 479px",
    category: "max_width",
    description: "Below XS (≤ 479px)",
  },

  // ─── 3. MOBILE-FIRST (MIN-WIDTH) ──────────────────────────────────────────
  {
    selector: "@media (min-width: 480px)",
    label: "min-width: 480px",
    segment: "≥ 480px",
    category: "min_width",
    description: "XS and up (≥ 480px)",
  },
  {
    selector: "@media (min-width: 640px)",
    label: "min-width: 640px",
    segment: "≥ 640px",
    category: "min_width",
    description: "SM and up (≥ 640px)",
  },
  {
    selector: "@media (min-width: 768px)",
    label: "min-width: 768px",
    segment: "≥ 768px",
    category: "min_width",
    description: "MD and up (≥ 768px)",
  },
  {
    selector: "@media (min-width: 1024px)",
    label: "min-width: 1024px",
    segment: "≥ 1024px",
    category: "min_width",
    description: "LG and up (≥ 1024px)",
  },
  {
    selector: "@media (min-width: 1280px)",
    label: "min-width: 1280px",
    segment: "≥ 1280px",
    category: "min_width",
    description: "XL and up (≥ 1280px)",
  },
  {
    selector: "@media (min-width: 1536px)",
    label: "min-width: 1536px",
    segment: "≥ 1536px",
    category: "min_width",
    description: "2XL and up (≥ 1536px)",
  },

  // ─── 4. ОРИЕНТАЦИЯ ────────────────────────────────────────────────────────
  {
    selector: "@media (orientation: landscape)",
    label: "orientation: landscape",
    segment: "landscape",
    category: "orientation",
    description: "Landscape orientation",
  },
  {
    selector: "@media (orientation: portrait)",
    label: "orientation: portrait",
    segment: "portrait",
    category: "orientation",
    description: "Portrait orientation",
  },
];

/**
 * Возвращает читаемое обозначение отрезка (имя и диапазон) для медиа-запроса
 */
export function getSegmentDisplay(mediaQuery: string): {
  name?: string;
  segment: string;
} {
  const normalized = normalizeMediaQuery(mediaQuery);
  const foundQuick = QUICK_BREAKPOINTS.find(
    (bp) => normalizeMediaQuery(bp.mediaQuery) === normalized
  );
  if (foundQuick) {
    return { name: foundQuick.label, segment: foundQuick.segment };
  }

  // Парсим диапазон min-width и max-width
  const minMatch = normalized.match(/min-width:\s*(\d+)px/);
  const maxMatch = normalized.match(/max-width:\s*(\d+)px/);

  if (minMatch && maxMatch) {
    return { segment: `${minMatch[1]}–${maxMatch[1]}px` };
  }
  if (minMatch && !maxMatch) {
    return { segment: `≥${minMatch[1]}px` };
  }
  if (maxMatch && !minMatch) {
    return { segment: `≤${maxMatch[1]}px` };
  }

  return { segment: normalized.replace(/^@media\s*/, "") };
}

/**
 * Нормализует пробелы в строке медиа-запроса для надёжного сравнения
 */
export function normalizeMediaQuery(str: string): string {
  if (!str) return "";
  return str.trim().replace(/\s+/g, " ");
}

/**
 * Извлекает все @media селекторы, присутствующие в SCSS коде класса
 */
export function extractExistingMediaQueries(scssText: string): string[] {
  if (!scssText) return [];
  const found = new Set<string>();
  const regex = /(?:^|\n)\s*(@media[^{]+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(scssText)) !== null) {
    found.add(normalizeMediaQuery(match[1]));
  }
  return Array.from(found);
}

/**
 * Форматирует произвольный ввод пользователя в валидный @media (...) селектор
 */
export function formatMediaQueryInput(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("@media")) {
    return normalizeMediaQuery(trimmed);
  }

  if (trimmed.startsWith("(")) {
    return normalizeMediaQuery(`@media ${trimmed}`);
  }

  return normalizeMediaQuery(`@media (${trimmed})`);
}

export const PREVIEW_BREAKPOINT_OFFSET_PX = 2;

/**
 * Строит @media (max-width: Npx) на основе текущей рабочей ширины превью + небольшой запас
 */
export function buildPreviewMaxWidthMediaQuery(
  workingWidth: number,
  offsetPx: number = PREVIEW_BREAKPOINT_OFFSET_PX,
): { maxWidth: number; selector: string } {
  const maxWidth = Math.max(1, Math.round(workingWidth) + offsetPx);
  return {
    maxWidth,
    selector: `@media (max-width: ${maxWidth}px)`,
  };
}
