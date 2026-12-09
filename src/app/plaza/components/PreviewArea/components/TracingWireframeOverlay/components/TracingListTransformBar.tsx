"use client";

import React from "react";
import { ListBulletIcon, TrashIcon } from "@heroicons/react/24/outline";
import type {
  ListDirection,
  ListItemPreset,
  WireframeBox,
} from "@/app/plaza/components/PreviewArea/models/wireframeTreeCompiler";
import {
  LIST_DIRECTION_OPTIONS,
  LIST_PRESET_OPTIONS,
} from "../../WireframeListPresetsModal";

interface TracingListTransformBarProps {
  ulBox: WireframeBox;
  childrenCount: number;
  onSelectPreset: (boxId: string, preset: ListItemPreset) => void;
  onSelectDirection: (boxId: string, direction: ListDirection) => void;
  onDissolveUl: (boxId: string) => void;
}

function formatPresetFormula(tags: { tag: string; cls: string }[]): string {
  const inner = tags.filter((t) => t.tag !== "ul");
  let out = "";
  for (let i = 0; i < inner.length; i++) {
    const cur = inner[i].tag;
    if (i === 0) {
      out = cur;
      continue;
    }
    const prev = inner[i - 1].tag;
    const sep = cur === "span" && prev === "i" ? " + " : " > ";
    out += `${sep}${cur}`;
  }
  return out;
}

export function TracingListTransformBar({
  ulBox,
  childrenCount,
  onSelectPreset,
  onSelectDirection,
  onDissolveUl,
}: TracingListTransformBarProps) {
  const activePreset = ulBox.listItemPreset || "none";
  const activeDir = ulBox.listDirection || "auto";

  return (
    <div
      data-wireframe-ui="true"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="absolute bottom-12 left-1/2 -translate-x-1/2 z-50 max-w-[96%] flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-950/95 border border-teal-500/70 shadow-[0_12px_40px_rgba(0,0,0,0.85)] backdrop-blur-md cursor-default text-[11px] font-mono"
    >
      <div className="flex items-center gap-1.5 text-teal-300 font-bold shrink-0">
        <ListBulletIcon className="w-4 h-4" />
        <span>&lt;ul&gt;</span>
        <span className="px-1.5 py-0.5 rounded bg-teal-950 border border-teal-600/60 text-teal-200 text-[10px]">
          {childrenCount} &lt;li&gt;
        </span>
      </div>

      <span className="w-px h-4 bg-zinc-800 shrink-0" />

      {/* Направление списка */}
      <div className="flex items-center gap-1 shrink-0">
        {LIST_DIRECTION_OPTIONS.map((dir) => {
          const isActive = activeDir === dir.value;
          return (
            <button
              key={dir.value}
              type="button"
              onClick={() => onSelectDirection(ulBox.id, dir.value)}
              title={`${dir.title}: ${dir.hint}`}
              className={`px-1.5 py-0.5 rounded border transition cursor-pointer ${
                isActive
                  ? "bg-cyan-600 text-white border-cyan-400 font-bold"
                  : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-600"
              }`}
            >
              {dir.icon} {dir.title.split(" ")[0]}
            </button>
          );
        })}
      </div>

      <span className="w-px h-4 bg-zinc-800 shrink-0" />

      {/* Трансформация элементов списка на лету */}
      <div className="flex flex-wrap items-center gap-1">
        {LIST_PRESET_OPTIONS.map((preset) => {
          const isActive = activePreset === preset.value;
          const formula = formatPresetFormula(preset.tags);

          return (
            <button
              key={preset.value}
              type="button"
              onClick={() => onSelectPreset(ulBox.id, preset.value)}
              title={`${preset.title} — ${preset.description}`}
              className={`px-2 py-0.5 rounded border transition cursor-pointer flex items-center gap-1 ${
                isActive
                  ? "bg-teal-600 text-white border-teal-300 font-bold shadow-[0_0_8px_rgba(20,184,166,0.45)]"
                  : "bg-zinc-900 text-zinc-300 border-zinc-700 hover:bg-zinc-800 hover:border-teal-500/60"
              }`}
            >
              <span>{formula}</span>
              <span className="text-[9px] opacity-75 font-sans">
                ({preset.title})
              </span>
            </button>
          );
        })}
      </div>

      <span className="w-px h-4 bg-zinc-800 shrink-0" />

      <button
        type="button"
        onClick={() => onDissolveUl(ulBox.id)}
        className="px-1.5 py-0.5 rounded border border-red-900/60 bg-red-950/40 hover:bg-red-900/60 text-red-300 hover:text-white transition cursor-pointer flex items-center gap-1 shrink-0"
        title="Удалить обёртку <ul> и вернуть элементам исходные теги и структуру"
      >
        <TrashIcon className="w-3.5 h-3.5" />
        <span>Растворить</span>
      </button>
    </div>
  );
}
