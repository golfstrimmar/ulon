export type ZoneLayoutVariantId =
  | "auto"
  | "full-width"
  | "grid-2"
  | "grid-3"
  | "grid-4"
  | "tiles"
  | "split-image-left"
  | "split-image-right"
  | "heading-stack"
  | "accordion"
  | "carousel";

export interface ZoneLayoutVariant {
  id: ZoneLayoutVariantId;
  label: string;
  shortDesc: string;
}

export const ZONE_LAYOUT_VARIANTS: ZoneLayoutVariant[] = [
  { id: "auto", label: "Авто", shortDesc: "Стандартная раскладка" },
  { id: "full-width", label: "Широкий", shortDesc: "Одна колонка во всю ширину" },
  { id: "grid-2", label: "2 колонки", shortDesc: "Сетка из 2 колонок" },
  { id: "grid-3", label: "3 колонки", shortDesc: "Сетка из 3 колонок" },
  { id: "grid-4", label: "4 колонки", shortDesc: "Плотная сетка" },
  { id: "tiles", label: "Плитка", shortDesc: "Мелкие квадратные плитки" },
  { id: "split-image-left", label: "Фото слева", shortDesc: "Картинка слева, контент справа" },
  { id: "split-image-right", label: "Фото справа", shortDesc: "Контент слева, картинка справа" },
  { id: "heading-stack", label: "Заголовок + стопка", shortDesc: "Крупный заголовок сверху" },
  { id: "accordion", label: "Аккордеон", shortDesc: "Сворачиваемые пункты" },
  { id: "carousel", label: "Карусель", shortDesc: "Горизонтальная лента" },
];

export function getZoneLayoutLabel(
  id: ZoneLayoutVariantId | undefined,
): string {
  if (!id) return "Авто";
  return ZONE_LAYOUT_VARIANTS.find((v) => v.id === id)?.label ?? "Авто";
}