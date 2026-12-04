import type { HtmlNode } from "@/types/HtmlNode";
import type {
  ListDirection,
  ListItemPreset,
  WireframeBox,
} from "@/app/plaza/components/PreviewArea/models/wireframeTreeCompiler";

export interface PresetMeta {
  value: ListItemPreset;
  title: string;
  description: string;
  tags: { tag: string; cls: string }[];
}

export interface DirectionMeta {
  value: ListDirection;
  icon: string;
  title: string;
  hint: string;
}

export const LIST_DIRECTION_OPTIONS: DirectionMeta[] = [
  {
    value: "auto",
    icon: "✨",
    title: "Авто",
    hint: "Как определилось",
  },
  {
    value: "row",
    icon: "→",
    title: "Вправо (в строку)",
    hint: "Колонки как <li> слева направо",
  },
  {
    value: "column",
    icon: "↓",
    title: "Вниз (в колонку)",
    hint: "Строки как <li> сверху вниз",
  },
  {
    value: "wrap",
    icon: "⊞",
    title: "Сетка (перенос)",
    hint: "Карточки flex-wrap: wrap",
  },
];

export const LIST_PRESET_OPTIONS: PresetMeta[] = [
  {
    value: "none",
    title: "Обычный",
    description: "Оставить как сгенерировано",
    tags: [
      { tag: "ul", cls: "bg-teal-950 text-teal-300 border-teal-600/70" },
      { tag: "li", cls: "bg-cyan-950 text-cyan-300 border-cyan-600/70" },
    ],
  },
  {
    value: "a",
    title: "Ссылка",
    description: "Без лишнего span",
    tags: [
      { tag: "ul", cls: "bg-teal-950 text-teal-300 border-teal-600/70" },
      { tag: "li", cls: "bg-cyan-950 text-cyan-300 border-cyan-600/70" },
      {
        tag: "a",
        cls: "bg-emerald-950 text-emerald-300 border-emerald-500/70",
      },
    ],
  },
  {
    value: "a-i",
    title: "Ссылка + иконка",
    description: "Текст прямо в a, иконка в i",
    tags: [
      { tag: "ul", cls: "bg-teal-950 text-teal-300 border-teal-600/70" },
      { tag: "li", cls: "bg-cyan-950 text-cyan-300 border-cyan-600/70" },
      {
        tag: "a",
        cls: "bg-emerald-950 text-emerald-300 border-emerald-500/70",
      },
      { tag: "i", cls: "bg-amber-950 text-amber-300 border-amber-500/70" },
    ],
  },
  {
    value: "i-span",
    title: "Иконка + текст",
    description: "Без ссылки (преимущества / пункты)",
    tags: [
      { tag: "ul", cls: "bg-teal-950 text-teal-300 border-teal-600/70" },
      { tag: "li", cls: "bg-cyan-950 text-cyan-300 border-cyan-600/70" },
      { tag: "i", cls: "bg-amber-950 text-amber-300 border-amber-500/70" },
      {
        tag: "span",
        cls: "bg-fuchsia-950 text-fuchsia-300 border-fuchsia-500/70",
      },
    ],
  },
  {
    value: "a-i-span",
    title: "Ссылка + иконка + текст",
    description: "Полная структура меню",
    tags: [
      { tag: "ul", cls: "bg-teal-950 text-teal-300 border-teal-600/70" },
      { tag: "li", cls: "bg-cyan-950 text-cyan-300 border-cyan-600/70" },
      {
        tag: "a",
        cls: "bg-emerald-950 text-emerald-300 border-emerald-500/70",
      },
      { tag: "i", cls: "bg-amber-950 text-amber-300 border-amber-500/70" },
      {
        tag: "span",
        cls: "bg-fuchsia-950 text-fuchsia-300 border-fuchsia-500/70",
      },
    ],
  },
];

function isInsideBox(inner: WireframeBox, outer: WireframeBox): boolean {
  return (
    inner.id !== outer.id &&
    inner.x >= outer.x - 4 &&
    inner.y >= outer.y - 4 &&
    inner.x + inner.width <= outer.x + outer.width + 4 &&
    inner.y + inner.height <= outer.y + outer.height + 4
  );
}

function getDonorText(node?: HtmlNode): string {
  if (!node) return "";
  if (node.text && node.text.trim()) return node.text.trim();
  if (Array.isArray(node.children)) {
    for (const ch of node.children) {
      const found = getDonorText(ch);
      if (found) return found;
    }
  }
  return "";
}

export interface UlListSummary {
  ulBox: WireframeBox;
  itemsCount: number;
  previews: string[];
}

export function buildUlListSummaries(
  ulBoxes: WireframeBox[],
  allBoxes: WireframeBox[],
  donorNodeByKey: Map<string, HtmlNode>,
): UlListSummary[] {
  const collectDescendantBoxes = (rootId: string): WireframeBox[] => {
    const result: WireframeBox[] = [];
    const queue = [rootId];
    const visited = new Set<string>([rootId]);

    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const b of allBoxes) {
        if (!visited.has(b.id) && b.parentId === cur) {
          visited.add(b.id);
          result.push(b);
          queue.push(b.id);
        }
      }
    }
    return result;
  };

  return ulBoxes.map((ulBox) => {
    const directByParent = allBoxes.filter((b) => b.parentId === ulBox.id);
    const directItems =
      directByParent.length > 0
        ? directByParent
        : allBoxes.filter(
            (b) =>
              isInsideBox(b, ulBox) &&
              (b.tag === "li" ||
                !allBoxes.some(
                  (other) =>
                    other.id !== ulBox.id &&
                    other.id !== b.id &&
                    isInsideBox(other, ulBox) &&
                    isInsideBox(b, other),
                )),
          );

    const descendants = collectDescendantBoxes(ulBox.id);
    const searchPool = descendants.length > 0 ? descendants : directItems;

    const previews: string[] = [];
    for (const b of searchPool) {
      if (!b.donorKey) continue;
      const txt = getDonorText(donorNodeByKey.get(b.donorKey));
      if (txt && !previews.includes(txt)) {
        previews.push(txt);
        if (previews.length >= 3) break;
      }
    }

    return {
      ulBox,
      itemsCount: directItems.length,
      previews,
    };
  });
}
