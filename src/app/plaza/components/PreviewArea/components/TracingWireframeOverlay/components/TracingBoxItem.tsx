"use client";

import React from "react";
import type { HtmlNode } from "@/types/HtmlNode";
import type {
  ListDirection,
  ListItemPreset,
  WireframeBox,
} from "@/app/plaza/components/PreviewArea/models/wireframeTreeCompiler";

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

const CONTAINER_TAGS = new Set([
  "section",
  "header",
  "footer",
  "main",
  "nav",
  "aside",
  "article",
  "div",
  "ul",
  "ol",
  "fieldset",
]);

interface TracingBoxItemProps {
  box: WireframeBox;
  isSelected: boolean;
  donor: HtmlNode | null;
  parentUlBox?: WireframeBox | null;
  onSelect: () => void;
  onUpdateTag: (id: string, tag: string) => void;
  onUpdateListPreset: (id: string, preset: ListItemPreset) => void;
  onUpdateListDirection: (id: string, direction: ListDirection) => void;
  onToggleFlex: (id: string, e: React.MouseEvent) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
}

export function TracingBoxItem({
  box,
  isSelected,
  donor,
  parentUlBox,
  onSelect,
  onUpdateTag,
  onUpdateListPreset,
  onUpdateListDirection,
  onToggleFlex,
  onDelete,
}: TracingBoxItemProps) {
  const effectiveTag = (box.tag || donor?.tag || "").trim();
  const tagLower = effectiveTag.toLowerCase();
  const isUlBox = tagLower === "ul";
  const isLiBox = tagLower === "li";

  const listRoleLabel =
    !isUlBox && parentUlBox
      ? LIST_ROLE_LABELS[parentUlBox.listItemPreset || "none"] || "li"
      : null;

  const ulPresetLabel =
    isUlBox && box.listItemPreset && box.listItemPreset !== "none"
      ? LIST_ROLE_LABELS[box.listItemPreset]
      : null;

  const isFlexBox = Boolean(box.style && /display\s*:\s*flex/i.test(box.style));

  const activePreset: ListItemPreset = box.listItemPreset || "none";
  const activeDirection: ListDirection = box.listDirection || "auto";

  const isContainerLayer =
    !donor &&
    (isUlBox ||
      CONTAINER_TAGS.has(tagLower) ||
      (!tagLower && box.width * box.height > 12000));

  const zIndexClass = isSelected
    ? "z-40"
    : isUlBox && box.parentId
      ? "z-[17]"
      : isUlBox || isContainerLayer
        ? "z-10"
        : isLiBox
          ? "z-[15]"
          : "z-20";

  const borderStyleClass = isUlBox
    ? isSelected
      ? "border-teal-300 bg-teal-500/20 ring-2 ring-cyan-300/80 shadow-[0_0_20px_rgba(20,184,166,0.45)]"
      : "border-teal-400 bg-teal-500/15 hover:border-teal-300 shadow-[0_0_12px_rgba(20,184,166,0.25)]"
    : isSelected
      ? "border-cyan-400 bg-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.45)]"
      : listRoleLabel || isLiBox
        ? "border-emerald-400/80 border-dashed bg-emerald-500/10 hover:border-emerald-300"
        : isFlexBox
          ? "border-fuchsia-400/80 bg-fuchsia-500/10 hover:border-fuchsia-300"
          : donor
            ? "border-amber-400/80 bg-amber-500/10 hover:border-amber-300"
            : "border-cyan-500/60 bg-cyan-950/20 hover:border-cyan-400/90";

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      className={`group absolute border-2 transition-all cursor-pointer ${zIndexClass} ${borderStyleClass}`}
      style={{
        left: box.x,
        top: box.y,
        width: box.width,
        height: box.height,
      }}
    >
      {/* Выступающая кликабельная плашка <ul> — всегда видна поверх дочерних <li> */}
      {isUlBox && (
        <button
          type="button"
          data-wireframe-ui="true"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          style={{
            position: "absolute",
            top: box.y < 24 ? 2 : -22,
            left: -2,
          }}
          className={`px-1.5 py-0.5 rounded-t border font-mono text-[10px] font-bold leading-none whitespace-nowrap z-30 cursor-pointer flex items-center gap-1 shadow-md transition ${
            isSelected
              ? "bg-teal-500 text-zinc-950 border-teal-200"
              : "bg-teal-950/95 text-teal-200 border-teal-400 hover:bg-teal-700 hover:text-white"
          }`}
          title="Выбрать список <ul>"
        >
          <span>ul</span>
          {ulPresetLabel && (
            <span className="opacity-85">· {ulPresetLabel}</span>
          )}
        </button>
      )}

      {/* Бейдж ширины сверху (при наведении или выделении) */}
      <div
        style={{
          position: "absolute",
          top: box.y < 24 ? 4 : -22,
          left: "50%",
          transform: "translateX(-50%)",
          pointerEvents: "none",
        }}
        className={`px-1.5 py-0.5 bg-zinc-950/90 text-cyan-300 border border-cyan-500/60 rounded text-[10px] font-mono font-medium shadow-md leading-none whitespace-nowrap z-30 transition-opacity ${
          isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        }`}
      >
        {Math.round(box.width)}px
      </div>

      {/* Бейдж высоты слева (при наведении или выделении) */}
      <div
        style={{
          position: "absolute",
          left: box.x < 44 ? 4 : -6,
          top: "50%",
          transform: box.x < 44 ? "translateY(-50%)" : "translate(-100%, -50%)",
          pointerEvents: "none",
        }}
        className={`px-1.5 py-0.5 bg-zinc-950/90 text-cyan-300 border border-cyan-500/60 rounded text-[10px] font-mono font-medium shadow-md leading-none whitespace-nowrap z-30 transition-opacity ${
          isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        }`}
      >
        {Math.round(box.height)}px
      </div>

      {/* Компактная плашка тега (без текста донора внутри) */}
      {!isUlBox && (
        <div className="absolute top-0.5 left-0.5 flex items-center font-mono text-[10px] pointer-events-none">
          {listRoleLabel ? (
            <span className="px-1 py-0.5 rounded font-bold bg-emerald-950/95 border border-emerald-400/80 text-emerald-200 shrink-0 leading-none">
              {listRoleLabel}
            </span>
          ) : (
            <span
              className={`px-1 py-0.5 rounded font-bold border shrink-0 leading-none ${
                effectiveTag
                  ? "bg-indigo-950/85 border-indigo-500/80 text-indigo-300"
                  : "bg-zinc-900/85 border-dashed border-zinc-500 text-zinc-400"
              }`}
            >
              {effectiveTag || "empty"}
            </span>
          )}
        </div>
      )}

      {/* Панель выбора тега (+ конструкция списка, если выбран тег ul) */}
      {isSelected && (
        <div
          data-wireframe-ui="true"
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-full left-0 mt-0.5 flex flex-col gap-1 bg-zinc-950/95 border border-zinc-700 p-1 rounded-lg shadow-xl z-50 text-[10px] font-mono w-max"
        >
          <div className="flex items-center gap-1">
            {AVAILABLE_TAGS.map((t) => (
              <button
                key={t || "empty"}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateTag(box.id, t);
                }}
                className={`px-1.5 py-0.5 rounded border transition cursor-pointer ${
                  box.tag === t
                    ? "bg-cyan-600 text-white font-bold border-cyan-400"
                    : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:bg-zinc-800 hover:text-white"
                }`}
              >
                {t || "empty"}
              </button>
            ))}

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

            <button
              type="button"
              onClick={(e) => onDelete(box.id, e)}
              className="px-1 text-red-400 hover:text-white rounded hover:bg-red-900/40 ml-1 cursor-pointer"
              title="Delete box"
            >
              ✕
            </button>
          </div>

          {isUlBox && (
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
          )}
        </div>
      )}
    </div>
  );
}
