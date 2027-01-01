"use client";

import React, { useMemo } from "react";
import type { HtmlNode } from "@/types/HtmlNode";
import {
  WireframeTracerOverlay,
  type ResizeHandle,
} from "@/features/wireframe-tracer";
import type {
  ListDirection,
  ListItemPreset,
  WireframeBox,
} from "@/app/plaza/components/PreviewArea/models/wireframeTreeCompiler";
import { TracingClassModal } from "./components/TracingClassModal";

const AVAILABLE_TAGS = [
  "",
  "section",
  "div",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "p",
  "span",
  "a",
  "button",
  "is",
  "ul",
  "li",
  "i",
  "fieldset",
] as const;

const LIST_PRESET_OPTIONS: {
  value: ListItemPreset;
  label: string;
  title: string;
}[] = [
  { value: "none", label: "li", title: "Обычный список (как сгенерировано)" },
  { value: "a", label: "li > a", title: "Ссылка без лишнего span" },
  { value: "a-i", label: "li > a > i", title: "Текст в a, иконка в i" },
  {
    value: "i-span",
    label: "li > i + span",
    title: "Иконка + текст без ссылки",
  },
  {
    value: "a-i-span",
    label: "li > a > i + span",
    title: "Полная структура: ссылка + иконка + текст",
  },
];

const LIST_DIRECTION_OPTIONS: {
  value: ListDirection;
  label: string;
  title: string;
}[] = [
  { value: "auto", label: "✨ Авто", title: "Как определилось" },
  {
    value: "row",
    label: "→ В строку",
    title: "Колонки как <li> слева направо",
  },
  {
    value: "column",
    label: "↓ В колонку",
    title: "Строки как <li> сверху вниз",
  },
  { value: "wrap", label: "⊞ Сетка", title: "Карточки flex-wrap: wrap" },
];

const LIST_ROLE_LABELS: Record<string, string> = {
  none: "li",
  a: "li > a",
  "a-i": "li > a > i",
  "i-span": "li > i + span",
  "a-i-span": "li > a > i + span",
};

const noopPointer = () => {};

interface TracingWireframeOverlayProps {
  isActive: boolean;
  viewportWidth: number | string;
  viewportHeight: number;
  boxes: WireframeBox[];
  donorNodeByKey: Map<string, HtmlNode>;
  selectedBoxId: string | null;
  setSelectedBoxId: (id: string | null) => void;
  currentBox: {
    startX: number;
    startY: number;
    curX: number;
    curY: number;
  } | null;
  handlePointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  handlePointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  finishDrawing: (e?: React.PointerEvent<HTMLDivElement>) => void;
  handlePointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
  onStartMoveBox?: (
    box: WireframeBox,
    e: React.PointerEvent<HTMLElement>,
  ) => void;
  onStartResizeBox?: (
    box: WireframeBox,
    handle: ResizeHandle,
    e: React.PointerEvent<HTMLElement>,
  ) => void;
  onUpdateTag: (id: string, tag: string) => void;
  onUpdateListPreset: (id: string, preset: ListItemPreset) => void;
  onUpdateListDirection: (id: string, direction: ListDirection) => void;
  onToggleFlex: (id: string, e: React.MouseEvent) => void;
  onDeleteBox: (id: string, e: React.MouseEvent) => void;
  mounted: boolean;
  isClassModalOpen: boolean;
  setIsClassModalOpen: (open: boolean) => void;
  sectionClassInput: string;
  setSectionClassInput: (val: string) => void;
  isCommitting: boolean;
  onCommit: (sectionClassName: string) => void;
}

export default function TracingWireframeOverlay({
  isActive,
  viewportWidth,
  viewportHeight,
  boxes,
  donorNodeByKey,
  selectedBoxId,
  setSelectedBoxId,
  currentBox,
  handlePointerDown,
  handlePointerMove,
  finishDrawing,
  handlePointerCancel,
  onStartMoveBox = noopPointer,
  onStartResizeBox = noopPointer,
  onUpdateTag,
  onUpdateListPreset,
  onUpdateListDirection,
  onToggleFlex,
  onDeleteBox,
  mounted,
  isClassModalOpen,
  setIsClassModalOpen,
  sectionClassInput,
  setSectionClassInput,
  isCommitting,
  onCommit,
}: TracingWireframeOverlayProps) {
  const { boxById, ulById } = useMemo(() => {
    const bMap = new Map(boxes.map((b) => [b.id, b]));
    const uMap = new Map<string, WireframeBox>();
    for (const box of boxes) {
      const donor = box.donorKey ? donorNodeByKey.get(box.donorKey) : null;
      const effectiveTag = (box.tag || donor?.tag || "").trim().toLowerCase();
      if (effectiveTag === "ul") uMap.set(box.id, box);
    }
    return { boxById: bMap, ulById: uMap };
  }, [boxes, donorNodeByKey]);

  const getParentUlBox = (box: WireframeBox): WireframeBox | null => {
    let curPid = box.parentId;
    const visited = new Set<string>();
    while (curPid && !visited.has(curPid)) {
      visited.add(curPid);
      const foundUl = ulById.get(curPid);
      if (foundUl) return foundUl;
      curPid = boxById.get(curPid)?.parentId;
    }
    return null;
  };

  return (
    <WireframeTracerOverlay<WireframeBox>
      isActive={isActive}
      viewportWidth={viewportWidth}
      viewportHeight={viewportHeight}
      boxes={boxes}
      selectedBoxId={selectedBoxId}
      currentBox={currentBox}
      availableTags={AVAILABLE_TAGS}
      emptyTagLabel="empty"
      backdropClassName="bg-black/40 backdrop-blur-[1px] overflow-hidden"
      onSelectBox={setSelectedBoxId}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrawing}
      onPointerCancel={handlePointerCancel}
      onStartMoveBox={onStartMoveBox}
      onStartResizeBox={onStartResizeBox}
      onUpdateTag={onUpdateTag}
      onDeleteBox={onDeleteBox}
      getBoxMeta={(box) => {
        const donor = box.donorKey
          ? (donorNodeByKey.get(box.donorKey) ?? null)
          : null;
        const effectiveTag = (box.tag || donor?.tag || "").trim();
        const tagLower = effectiveTag.toLowerCase();
        const isUlBox = tagLower === "ul";
        const isLiBox = tagLower === "li";
        const parentUlBox = !isUlBox ? getParentUlBox(box) : null;
        const listRoleLabel =
          !isUlBox && parentUlBox
            ? LIST_ROLE_LABELS[parentUlBox.listItemPreset || "none"] || "li"
            : null;
        const isFlexBox = Boolean(
          box.style && /display\s*:\s*flex/i.test(box.style),
        );

        return {
          displayTag: effectiveTag,
          badgeLabel: listRoleLabel || undefined,
          accentVariant: isUlBox
            ? "ul"
            : listRoleLabel || isLiBox
              ? "li"
              : isFlexBox
                ? "flex"
                : donor
                  ? "donor"
                  : "default",
        };
      }}
      renderTopBadgeExtras={(box) => {
        const donor = box.donorKey ? donorNodeByKey.get(box.donorKey) : null;
        const isUlBox =
          (box.tag || donor?.tag || "").trim().toLowerCase() === "ul";
        if (!isUlBox || !box.listItemPreset || box.listItemPreset === "none") {
          return null;
        }
        return (
          <span className="opacity-85">
            · {LIST_ROLE_LABELS[box.listItemPreset]}
          </span>
        );
      }}
      renderToolbarActions={(box) => {
        const isFlexBox = Boolean(
          box.style && /display\s*:\s*flex/i.test(box.style),
        );
        return (
          <button
            type="button"
            onClick={(e) => onToggleFlex(box.id, e)}
            className={`px-1.5 py-0.5 rounded border transition cursor-pointer ${
              isFlexBox
                ? "bg-fuchsia-600 text-white font-bold border-fuchsia-400"
                : "bg-zinc-900 text-fuchsia-300 border-zinc-800 hover:bg-zinc-800"
            }`}
            title="Toggle display: flex; flex-direction: row"
          >
            flex
          </button>
        );
      }}
      renderToolbarExtras={(box) => {
        const donor = box.donorKey ? donorNodeByKey.get(box.donorKey) : null;
        const isUlBox =
          (box.tag || donor?.tag || "").trim().toLowerCase() === "ul";
        if (!isUlBox) return null;

        const activePreset: ListItemPreset = box.listItemPreset || "none";
        const activeDirection: ListDirection = box.listDirection || "auto";

        return (
          <div className="flex flex-col gap-1 pt-1 border-t border-zinc-800">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-teal-300 font-bold mr-0.5">
                Состав &lt;li&gt;:
              </span>
              {LIST_PRESET_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  title={opt.title}
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateListPreset(box.id, opt.value);
                  }}
                  className={`px-1.5 py-0.5 rounded border transition cursor-pointer ${
                    activePreset === opt.value
                      ? "bg-teal-600 text-white font-bold border-teal-400"
                      : "bg-zinc-900 text-zinc-300 border-zinc-800 hover:bg-zinc-800 hover:border-teal-500/60"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-cyan-300 font-bold mr-0.5">
                Направление:
              </span>
              {LIST_DIRECTION_OPTIONS.map((dir) => (
                <button
                  key={dir.value}
                  type="button"
                  title={dir.title}
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateListDirection(box.id, dir.value);
                  }}
                  className={`px-1.5 py-0.5 rounded border transition cursor-pointer ${
                    activeDirection === dir.value
                      ? "bg-cyan-600 text-white font-bold border-cyan-400"
                      : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:bg-zinc-800 hover:text-white"
                  }`}
                >
                  {dir.label}
                </button>
              ))}
            </div>
          </div>
        );
      }}
    >
      <TracingClassModal
        isOpen={isClassModalOpen}
        mounted={mounted}
        sectionClassInput={sectionClassInput}
        onChangeInput={setSectionClassInput}
        isCommitting={isCommitting}
        onCommit={onCommit}
        onClose={() => setIsClassModalOpen(false)}
      />
    </WireframeTracerOverlay>
  );
}