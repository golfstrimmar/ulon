"use client";

import React from "react";
import { formatFileSize, type ImageItem } from "../imageModel";

interface ImageQueuePanelProps {
  imageItems: ImageItem[];
  activeId: string;
  selectedCount: number;
  totalActiveBytes: number;
  totalSavedPercent: number;
  outputFormat: string;
  quality: number;
  onSelectActive: (id: string) => void;
  onToggleSelect: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onAddClick: () => void;
  onClearAll: () => void;
  onChangeFormat: (fmt: string) => void;
  onChangeQuality: (q: number) => void;
}

export function ImageQueuePanel({
  imageItems,
  activeId,
  selectedCount,
  totalActiveBytes,
  totalSavedPercent,
  outputFormat,
  quality,
  onSelectActive,
  onToggleSelect,
  onRemoveItem,
  onAddClick,
  onClearAll,
  onChangeFormat,
  onChangeQuality,
}: ImageQueuePanelProps) {
  return (
    <div className="w-full lg:w-96 flex flex-col gap-3 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 overflow-hidden">
      {/* Batch Top Bar */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
        <span className="text-xs font-bold text-zinc-300">
          Images Queue ({imageItems.length})
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onAddClick}
            className="text-xs text-indigo-400 hover:text-indigo-300 px-2 py-0.5 rounded bg-indigo-950 border border-indigo-800/80 font-bold transition"
          >
            + Add
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs text-red-400 hover:text-red-300 px-2 py-0.5 rounded bg-red-950/40 border border-red-900/50 transition"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Thumbnails Scrollable List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-2 pr-1 min-h-[160px]">
        {imageItems.map((item) => {
          const isCurrent = item.id === activeId;
          return (
            <div
              key={item.id}
              onClick={() => onSelectActive(item.id)}
              className={`p-2 rounded-xl border flex items-center justify-between gap-2 transition cursor-pointer ${
                isCurrent
                  ? "bg-zinc-800/90 border-indigo-500 shadow-md ring-1 ring-indigo-500/40"
                  : "bg-zinc-950/50 border-zinc-800 hover:bg-zinc-800/50"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <input
                  type="checkbox"
                  checked={item.selected}
                  onChange={(e) => {
                    e.stopPropagation();
                    onToggleSelect(item.id);
                  }}
                  className="rounded border-zinc-700 bg-zinc-800 text-indigo-600 accent-indigo-500 cursor-pointer"
                />
                <div className="size-10 rounded bg-zinc-950 border border-zinc-800 flex items-center justify-center overflow-hidden shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.activeBase64}
                    alt={item.name}
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs text-zinc-200 font-medium truncate">
                    {item.name}
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">
                    {item.activeMeta.sizeFormatted} •{" "}
                    {item.activeMeta.dimensions}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveItem(item.id);
                }}
                className="text-zinc-500 hover:text-red-400 text-xs p-1 rounded transition"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>

      {/* Compression Parameters Box */}
      <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl p-3 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-zinc-400">Compression</span>
          <select
            value={outputFormat}
            onChange={(e) => onChangeFormat(e.target.value)}
            className="bg-zinc-900 text-zinc-200 border border-zinc-700 rounded px-2 py-0.5 text-xs outline-none cursor-pointer focus:border-indigo-500 font-mono"
          >
            <option value="image/webp">WEBP (Recommended)</option>
            <option value="image/jpeg">JPEG</option>
            <option value="image/png">PNG (Lossless)</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-xs text-zinc-300">
            <span>Quality:</span>
            <span className="font-mono text-indigo-400 font-bold">
              {Math.round(quality * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="0.1"
            max="1"
            step="0.05"
            value={quality}
            disabled={outputFormat === "image/png"}
            onChange={(e) => onChangeQuality(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 disabled:opacity-40"
          />
        </div>
      </div>

      {/* Batch Savings Summary */}
      {selectedCount > 0 && (
        <div className="flex items-center justify-between p-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono">
          <span className="text-zinc-400">Total size:</span>
          <div className="flex items-center gap-1.5">
            <span className="text-emerald-400 font-bold">
              {formatFileSize(totalActiveBytes)}
            </span>
            {totalSavedPercent > 0 && (
              <span className="text-[10px] text-emerald-500 font-bold">
                (-{totalSavedPercent}%)
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
