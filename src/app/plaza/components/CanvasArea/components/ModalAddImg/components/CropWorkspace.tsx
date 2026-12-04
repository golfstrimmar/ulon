"use client";

import React from "react";
import type { AspectRatioPreset, CropBox, ImageItem } from "../imageModel";

interface CropWorkspaceProps {
  activeItem: ImageItem | null;
  crop: CropBox;
  aspectRatio: AspectRatioPreset;
  previewContainerRef: React.RefObject<HTMLDivElement | null>;
  onSetPreset: (ratio: AspectRatioPreset) => void;
  onApplyCrop: () => void;
  onResetCrop: () => void;
  onCropDrag: (e: React.PointerEvent<HTMLDivElement>) => void;
  onResizeHandle: (
    handle: "nw" | "ne" | "sw" | "se",
    e: React.PointerEvent,
  ) => void;
}

const CORNER_HANDLES: Array<{
  id: "nw" | "ne" | "sw" | "se";
  className: string;
}> = [
  { id: "nw", className: "-top-1.5 -left-1.5 cursor-nwse-resize" },
  { id: "ne", className: "-top-1.5 -right-1.5 cursor-nesw-resize" },
  { id: "sw", className: "-bottom-1.5 -left-1.5 cursor-nesw-resize" },
  { id: "se", className: "-bottom-1.5 -right-1.5 cursor-nwse-resize" },
];

export function CropWorkspace({
  activeItem,
  crop,
  aspectRatio,
  previewContainerRef,
  onSetPreset,
  onApplyCrop,
  onResetCrop,
  onCropDrag,
  onResizeHandle,
}: CropWorkspaceProps) {
  return (
    <div className="flex-1 bg-zinc-950 border border-zinc-800 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
      {/* Crop Toolbar */}
      <div className="h-10 px-4 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono text-zinc-400">Aspect:</span>
          {(["free", "1:1", "16:9", "4:3"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onSetPreset(r)}
              className={`px-2 py-0.5 rounded font-mono text-[11px] border transition ${
                aspectRatio === r
                  ? "bg-indigo-600 border-indigo-400 text-white font-bold"
                  : "bg-zinc-800 text-zinc-300 border-zinc-700 hover:bg-zinc-700"
              }`}
            >
              {r.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {activeItem?.isCropped && (
            <button
              type="button"
              onClick={onResetCrop}
              className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-zinc-700 text-xs font-mono transition"
            >
              Reset to Original
            </button>
          )}
          <button
            type="button"
            onClick={onApplyCrop}
            className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-mono font-bold text-xs transition shadow-md active:scale-95"
          >
            ✂️ Apply Crop
          </button>
        </div>
      </div>

      {/* Viewport Area with Image & Draggable Box */}
      <div className="flex-1 p-4 flex items-center justify-center overflow-hidden bg-zinc-950/60 select-none">
        {activeItem && (
          <div
            ref={previewContainerRef}
            className="relative max-w-full max-h-full flex items-center justify-center overflow-hidden rounded-lg shadow-xl border border-zinc-800"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeItem.originalBase64}
              alt="Crop target"
              className="max-h-[52vh] max-w-full object-contain pointer-events-none block"
            />

            <div
              onPointerDown={onCropDrag}
              className="absolute border-2 border-indigo-400 bg-indigo-500/10 cursor-move"
              style={{
                left: `${crop.x}%`,
                top: `${crop.y}%`,
                width: `${crop.width}%`,
                height: `${crop.height}%`,
                boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.65)",
              }}
            >
              {CORNER_HANDLES.map((h) => (
                <div
                  key={h.id}
                  onPointerDown={(e) => onResizeHandle(h.id, e)}
                  className={`absolute size-3.5 bg-white border-2 border-indigo-600 rounded-sm shadow ${h.className}`}
                />
              ))}

              <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 border border-indigo-300/20">
                <div className="border-r border-b border-indigo-300/20" />
                <div className="border-r border-b border-indigo-300/20" />
                <div className="border-b border-indigo-300/20" />
                <div className="border-r border-b border-indigo-300/20" />
                <div className="border-r border-b border-indigo-300/20" />
                <div className="border-b border-indigo-300/20" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Info Footer of Active Image */}
      {activeItem && (
        <div className="px-4 py-2 bg-zinc-900/80 border-t border-zinc-800 text-xs font-mono flex items-center justify-between text-zinc-400">
          <span className="truncate max-w-[280px]">{activeItem.name}</span>
          <div className="flex items-center gap-3">
            <span>{activeItem.activeMeta.dimensions}</span>
            <span className="text-emerald-400 font-bold">
              {activeItem.activeMeta.sizeFormatted}
            </span>
            {activeItem.isCropped && (
              <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold">
                Cropped
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
