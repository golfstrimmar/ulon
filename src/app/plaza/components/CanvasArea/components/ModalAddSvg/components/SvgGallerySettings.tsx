"use client";

import React from "react";
import {
  PRESET_HEIGHTS,
  type SvgColorMode,
  type SvgItem,
  type SvgOutputMode,
} from "../svgModel";

interface SvgGallerySettingsProps {
  svgItems: SvgItem[];
  selectedCount: number;
  outputMode: SvgOutputMode;
  setOutputMode: (mode: SvgOutputMode) => void;
  targetWidth: number;
  targetHeight: number;
  lockAspectRatio: boolean;
  setLockAspectRatio: (locked: boolean) => void;
  wrapperClass: string;
  setWrapperClass: (cls: string) => void;
  colorMode: SvgColorMode;
  setColorMode: (mode: SvgColorMode) => void;
  customColor: string;
  setCustomColor: (color: string) => void;
  onSelectAll: (val: boolean) => void;
  onAddMoreClick: () => void;
  onResetAll: () => void;
  onToggleSelect: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onHeightChange: (h: number) => void;
  onWidthChange: (w: number) => void;
}

function sanitizeSvgForPreview(rawSvg: string): string {
  return rawSvg
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

export function SvgGallerySettings({
  svgItems,
  selectedCount,
  outputMode,
  setOutputMode,
  targetWidth,
  targetHeight,
  lockAspectRatio,
  setLockAspectRatio,
  wrapperClass,
  setWrapperClass,
  colorMode,
  setColorMode,
  customColor,
  setCustomColor,
  onSelectAll,
  onAddMoreClick,
  onResetAll,
  onToggleSelect,
  onRemoveItem,
  onHeightChange,
  onWidthChange,
}: SvgGallerySettingsProps) {
  return (
    <div className="w-full flex flex-col gap-5">
      {/* Панель управления выбранными иконками */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-neutral-900 border border-neutral-800 rounded-xl p-3 px-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-neutral-300">
            Loaded: <b className="text-white">{svgItems.length}</b> icons
          </span>
          <span className="text-neutral-600">|</span>
          <span className="text-xs font-medium text-blue-400">
            Selected: <b>{selectedCount}</b>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onSelectAll(true)}
            className="text-xs text-neutral-400 hover:text-white px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 transition cursor-pointer"
          >
            Select All
          </button>
          <button
            onClick={() => onSelectAll(false)}
            className="text-xs text-neutral-400 hover:text-white px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 transition cursor-pointer"
          >
            Deselect All
          </button>
          <button
            onClick={onAddMoreClick}
            className="text-xs text-blue-400 hover:text-blue-300 px-2.5 py-1 rounded bg-blue-950/60 border border-blue-800/60 transition cursor-pointer font-medium"
          >
            + Add More Files
          </button>
          <button
            onClick={onResetAll}
            className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded bg-red-950/40 border border-red-900/40 transition cursor-pointer"
          >
            Clear All
          </button>
        </div>
      </div>

      {/* Сетка превью иконок */}
      <div className="w-full max-h-[300px] overflow-y-auto custom-scrollbar p-2 bg-neutral-950 border border-neutral-800/80 rounded-2xl grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
        {svgItems.map((item) => (
          <div
            key={item.id}
            onClick={() => onToggleSelect(item.id)}
            className={`relative group p-3 rounded-xl border flex flex-col items-center justify-between gap-2 transition cursor-pointer ${
              item.selected
                ? "bg-neutral-900 border-blue-500/80 shadow-md ring-1 ring-blue-500/30"
                : "bg-neutral-950/60 border-neutral-800 opacity-60 hover:opacity-100"
            }`}
          >
            <input
              type="checkbox"
              checked={item.selected}
              onChange={() => {}}
              className="absolute top-2 left-2 rounded border-neutral-700 bg-neutral-800 text-blue-600 accent-blue-500 cursor-pointer pointer-events-none"
            />

            <button
              onClick={(e) => {
                e.stopPropagation();
                onRemoveItem(item.id);
              }}
              title="Delete"
              className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 text-neutral-400 hover:text-red-400 text-xs p-1 rounded transition"
            >
              ✕
            </button>

            <div className="w-14 h-14 flex items-center justify-center p-1.5 bg-neutral-900/80 rounded-lg my-1">
              <div
                className="w-full h-full flex items-center justify-center"
                style={{
                  color:
                    colorMode === "custom"
                      ? customColor
                      : colorMode === "currentcolor"
                        ? "#ffffff"
                        : undefined,
                }}
                dangerouslySetInnerHTML={{
                  __html: sanitizeSvgForPreview(item.rawClean),
                }}
              />
            </div>

            <span
              title={item.name}
              className="text-[10px] text-neutral-400 font-mono text-center truncate max-w-full"
            >
              {item.name}
            </span>
          </div>
        ))}
      </div>

      {/* Общие настройки для всех выбранных иконок */}
      <div className="w-full bg-neutral-900/60 border border-neutral-800 rounded-xl p-4 flex flex-col gap-4">
        <div className="flex flex-col gap-2 pb-3 border-b border-neutral-800">
          <span className="text-xs font-bold text-neutral-400 tracking-wider">
            Способ сохранения (Output Mode):
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setOutputMode("inline-wrapper")}
              className={`p-2.5 rounded-xl border text-left flex flex-col gap-0.5 transition cursor-pointer ${
                outputMode === "inline-wrapper"
                  ? "bg-blue-600/10 border-blue-500 text-white"
                  : "bg-neutral-800/60 border-neutral-700 text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <span className="text-xs font-semibold text-neutral-200">
                🧩 Inline SVG (&lt;i&gt; + &lt;svg&gt;)
              </span>
              <span className="text-[10px] text-neutral-400">
                Полноценное дерево нод. Доступ к классам и hover в холсте.
              </span>
            </button>

            <button
              onClick={() => setOutputMode("image-datauri")}
              className={`p-2.5 rounded-xl border text-left flex flex-col gap-0.5 transition cursor-pointer ${
                outputMode === "image-datauri"
                  ? "bg-blue-600/10 border-blue-500 text-white"
                  : "bg-neutral-800/60 border-neutral-700 text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <span className="text-xs font-semibold text-neutral-200">
                🖼️ Векторный &lt;img&gt; (Data-URI)
              </span>
              <span className="text-[10px] text-neutral-400">
                Компактная одиночная нода без искажений.
              </span>
            </button>
          </div>
        </div>

        {/* Размеры */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs text-neutral-300">
            <span>Размеры для всех иконок:</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setLockAspectRatio(!lockAspectRatio)}
                className={`px-2 py-0.5 rounded text-[11px] border transition cursor-pointer ${
                  lockAspectRatio
                    ? "bg-blue-600/20 border-blue-500 text-blue-300 font-semibold"
                    : "bg-neutral-800 border-neutral-700 text-neutral-400"
                }`}
              >
                {lockAspectRatio ? "🔒 Квадрат (1:1)" : "🔓 Свободный"}
              </button>
              <span className="font-mono text-blue-400 font-semibold">
                {targetWidth} × {targetHeight} px
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-[11px] text-neutral-400">
                <span>Высота:</span>
                <span className="font-mono text-neutral-200">
                  {targetHeight}px
                </span>
              </div>
              <input
                type="range"
                min="12"
                max="120"
                value={targetHeight}
                onChange={(e) => onHeightChange(parseInt(e.target.value, 10))}
                className="h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-[11px] text-neutral-400">
                <span>Ширина:</span>
                <span className="font-mono text-neutral-200">
                  {targetWidth}px
                </span>
              </div>
              <input
                type="range"
                min="12"
                max="120"
                value={targetWidth}
                onChange={(e) => onWidthChange(parseInt(e.target.value, 10))}
                className="h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] text-neutral-500 mr-1">Пресеты:</span>
            {PRESET_HEIGHTS.map((h) => (
              <button
                key={h}
                onClick={() => onHeightChange(h)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono transition cursor-pointer ${
                  targetHeight === h
                    ? "bg-blue-600 text-white font-bold"
                    : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300"
                }`}
              >
                {h}px
              </button>
            ))}
          </div>
        </div>

        {/* Цвета */}
        <div className="flex flex-col gap-2 pt-2 border-t border-neutral-800/80">
          <span className="text-xs text-neutral-300 font-medium">
            Цветовой режим:
          </span>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setColorMode("original")}
              className={`px-3 py-2 rounded-lg border text-left text-xs transition cursor-pointer ${
                colorMode === "original"
                  ? "bg-emerald-600/15 border-emerald-500 text-emerald-300 font-semibold"
                  : "bg-neutral-800 border-neutral-700 text-neutral-400 hover:text-neutral-200"
              }`}
            >
              🎨 Оригинал (1:1)
            </button>

            <button
              onClick={() => setColorMode("currentcolor")}
              className={`px-3 py-2 rounded-lg border text-left text-xs transition cursor-pointer ${
                colorMode === "currentcolor"
                  ? "bg-blue-600/15 border-blue-500 text-blue-300 font-semibold"
                  : "bg-neutral-800 border-neutral-700 text-neutral-400 hover:text-neutral-200"
              }`}
            >
              🔤 currentColor
            </button>

            <button
              onClick={() => setColorMode("custom")}
              className={`px-3 py-2 rounded-lg border text-left text-xs transition cursor-pointer ${
                colorMode === "custom"
                  ? "bg-purple-600/15 border-purple-500 text-purple-300 font-semibold"
                  : "bg-neutral-800 border-neutral-700 text-neutral-400 hover:text-neutral-200"
              }`}
            >
              🎯 Свой цвет
            </button>
          </div>

          {colorMode === "custom" && (
            <div className="flex items-center gap-3 pt-1">
              <input
                type="color"
                value={customColor}
                onChange={(e) => setCustomColor(e.target.value)}
                className="w-8 h-8 rounded border border-neutral-700 bg-neutral-800 cursor-pointer"
              />
              <input
                type="text"
                value={customColor}
                onChange={(e) => setCustomColor(e.target.value)}
                className="w-32 px-2.5 py-1 bg-neutral-800 border border-neutral-700 rounded text-xs font-mono text-neutral-200"
              />
            </div>
          )}
        </div>

        {outputMode === "inline-wrapper" && (
          <div className="flex flex-col gap-1 pt-2 border-t border-neutral-800/80">
            <label className="text-xs text-neutral-400">
              CSS класс обёртки &lt;i&gt;:
            </label>
            <input
              type="text"
              value={wrapperClass}
              onChange={(e) => setWrapperClass(e.target.value)}
              className="w-full px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-xs text-neutral-200 font-mono outline-none focus:border-blue-500"
            />
          </div>
        )}
      </div>
    </div>
  );
}
