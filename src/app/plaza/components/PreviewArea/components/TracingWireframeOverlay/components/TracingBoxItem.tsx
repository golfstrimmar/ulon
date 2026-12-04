"use client";

import React from "react";
import type { HtmlNode } from "@/types/HtmlNode";
import {
  isImageWrapperNode,
  type WireframeBox,
} from "@/app/plaza/components/PreviewArea/models/wireframeTreeCompiler";
import {
  LIST_DIRECTION_OPTIONS,
  LIST_PRESET_OPTIONS,
} from "../../WireframeListPresetsModal";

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

interface TracingBoxItemProps {
  box: WireframeBox;
  isSelected: boolean;
  donor: HtmlNode | null;
  onSelect: () => void;
  onUpdateTag: (id: string, tag: string) => void;
  onToggleFlex: (id: string, e: React.MouseEvent) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
  onDetachDonor: (id: string, e: React.MouseEvent) => void;
}

export function TracingBoxItem({
  box,
  isSelected,
  donor,
  onSelect,
  onUpdateTag,
  onToggleFlex,
  onDelete,
  onDetachDonor,
}: TracingBoxItemProps) {
  const effectiveTag = box.tag || donor?.tag || "";
  const isUlBox = effectiveTag.toLowerCase() === "ul";

  const activePreset = box.listItemPreset || "none";
  const presetMeta =
    activePreset !== "none"
      ? LIST_PRESET_OPTIONS.find((p) => p.value === activePreset)
      : null;

  const activeDir = box.listDirection || "auto";
  const dirMeta =
    activeDir !== "auto"
      ? LIST_DIRECTION_OPTIONS.find((d) => d.value === activeDir)
      : null;

  const isFlexBox = Boolean(
    box.style && /display\s*:\s*flex/i.test(box.style),
  );
  const donorLabel = donor
    ? donor.text?.trim() ||
      (donor.tag === "img" || isImageWrapperNode(donor)
        ? "[img]"
        : `<${donor.tag}>`)
    : "";

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      className={`group absolute border-2 transition-all cursor-pointer ${
        isSelected
          ? "border-cyan-400 bg-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.4)] z-30"
          : isUlBox
            ? "border-teal-400/80 bg-teal-500/10 hover:border-teal-300 z-20"
            : isFlexBox
              ? "border-fuchsia-400/80 bg-fuchsia-500/10 hover:border-fuchsia-300 z-20"
              : donor
                ? "border-amber-400/80 bg-amber-500/10 hover:border-amber-300 z-20"
                : "border-cyan-500/60 bg-cyan-950/20 hover:border-cyan-400/90 z-20"
      }`}
      style={{
        left: box.x,
        top: box.y,
        width: box.width,
        height: box.height,
      }}
    >
      {/* Бейдж ширины сверху */}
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

      {/* Бейдж высоты слева */}
      <div
        style={{
          position: "absolute",
          left: box.x < 44 ? 4 : -6,
          top: "50%",
          transform:
            box.x < 44 ? "translateY(-50%)" : "translate(-100%, -50%)",
          pointerEvents: "none",
        }}
        className={`px-1.5 py-0.5 bg-zinc-950/90 text-cyan-300 border border-cyan-500/60 rounded text-[10px] font-mono font-medium shadow-md leading-none whitespace-nowrap z-30 transition-opacity ${
          isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        }`}
      >
        {Math.round(box.height)}px
      </div>

      {/* Компактные бейджи */}
      <div className="absolute top-0.5 left-0.5 right-0.5 flex items-center gap-1 font-mono text-[10px] overflow-hidden pointer-events-none">
        <span
          className={`px-1 py-0.5 rounded font-bold border shrink-0 leading-none ${
            isUlBox
              ? "bg-teal-950/90 border-teal-500 text-teal-200"
              : effectiveTag
                ? "bg-indigo-950/90 border-indigo-500/80 text-indigo-300"
                : "bg-zinc-900/85 border-dashed border-zinc-500 text-zinc-400"
          }`}
        >
          {effectiveTag || "empty"}
        </span>

        {dirMeta && (
          <span className="px-1 py-0.5 rounded font-bold bg-cyan-900/90 border border-cyan-400/70 text-cyan-100 shrink-0 leading-none">
            {dirMeta.icon}
          </span>
        )}

        {presetMeta && (
          <span className="px-1 py-0.5 rounded font-bold bg-teal-900/90 border border-teal-400/70 text-teal-100 shrink-0 leading-none">
            {presetMeta.title}
          </span>
        )}

        {isFlexBox && (
          <span
            className={`px-1 py-0.5 rounded font-bold bg-fuchsia-950/90 border border-fuchsia-500/70 text-fuchsia-300 shrink-0 leading-none transition-opacity ${
              isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
          >
            flex
          </span>
        )}

        {donor && (
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-500/70 text-amber-200 truncate max-w-full leading-none pointer-events-auto transition-opacity ${
              isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
          >
            <span className="truncate font-sans">{donorLabel}</span>
            <button
              type="button"
              data-wireframe-ui="true"
              onClick={(e) => onDetachDonor(box.id, e)}
              className="text-amber-300 hover:text-white font-bold shrink-0 cursor-pointer"
              title="Detach donor"
            >
              ✕
            </button>
          </span>
        )}
      </div>

      {/* Панель выбора тега */}
      {isSelected && (
        <div
          data-wireframe-ui="true"
          className="absolute top-full left-0 flex items-center gap-1 bg-zinc-950 border border-zinc-700 p-0.5 rounded-lg shadow-xl z-40 text-[10px] font-mono"
        >
          {AVAILABLE_TAGS.map((t) => (
            <button
              key={t || "empty"}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onUpdateTag(box.id, t);
              }}
              className={`px-1.5 py-0.5 rounded border transition ${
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
            className={`px-1.5 py-0.5 rounded border transition ${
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
            className="px-1 text-red-400 hover:text-white rounded hover:bg-red-900/40 ml-1"
            title="Delete box"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
