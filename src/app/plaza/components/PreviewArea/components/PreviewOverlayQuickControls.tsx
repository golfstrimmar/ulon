"use client";

import React from "react";

interface PreviewOverlayQuickControlsProps {
  previewOpacity: number;
  onChangeOpacity: (opacity: number) => void;
  align: "left" | "center";
  offsetX: number;
  onCenterImage: () => void;
  onStepOffset: (delta: number) => void;
  onSetOffsetX: (x: number) => void;
  onSetAlignCenter: () => void;
  onWheelOffset: (e: React.WheelEvent) => void;
}

export function PreviewOverlayQuickControls({
  previewOpacity,
  onChangeOpacity,
  align,
  offsetX,
  onCenterImage,
  onStepOffset,
  onSetOffsetX,
  onSetAlignCenter,
  onWheelOffset,
}: PreviewOverlayQuickControlsProps) {
  return (
    <>
      <div
        className="hidden md:flex items-center gap-1.5 px-2 py-0.5 rounded bg-zinc-950/80 border border-zinc-800 text-[10px] font-mono text-zinc-400"
        title="Preview opacity for reference comparison"
      >
        <span className="text-zinc-400">Opacity:</span>
        <input
          type="range"
          min="0"
          max="100"
          step="1"
          value={previewOpacity}
          onChange={(e) => onChangeOpacity(Number(e.target.value))}
          className="w-16 h-1.5 accent-indigo-500 cursor-pointer"
        />
        <span className="w-7 text-right text-indigo-300 font-bold">
          {previewOpacity}%
        </span>
      </div>

      <div
        className="hidden md:flex items-center gap-1.5 px-2 py-0.5 rounded bg-zinc-950/80 border border-zinc-800 text-[10px] font-mono text-zinc-400"
        title="Center & horizontal alignment. Use slider or buttons for 1px steps"
      >
        <button
          type="button"
          onClick={onCenterImage}
          title="Snap to exact center (0px)"
          className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition ${
            align === "center" && offsetX === 0
              ? "bg-indigo-600/30 text-indigo-300 border border-indigo-500/50"
              : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
          }`}
        >
          Center
        </button>

        <button
          type="button"
          onClick={() => onStepOffset(-1)}
          title="Move 1px Left"
          className="w-4 h-4 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold flex items-center justify-center transition leading-none active:scale-95"
        >
          −
        </button>

        <span className="text-zinc-400 select-none">X:</span>

        <input
          type="range"
          min="-300"
          max="300"
          step="1"
          value={offsetX}
          onWheel={onWheelOffset}
          onChange={(e) => {
            if (align !== "center") onSetAlignCenter();
            onSetOffsetX(Number(e.target.value));
          }}
          className="w-36 md:w-48 h-1.5 accent-indigo-500 cursor-pointer"
        />

        <button
          type="button"
          onClick={() => onStepOffset(1)}
          title="Move 1px Right"
          className="w-4 h-4 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold flex items-center justify-center transition leading-none active:scale-95"
        >
          +
        </button>

        <button
          type="button"
          onClick={() => onSetOffsetX(0)}
          onWheel={onWheelOffset}
          title="Click to reset X offset to 0px"
          className="w-12 text-right text-indigo-300 font-bold hover:text-white transition cursor-pointer select-none"
        >
          {offsetX > 0 ? `+${offsetX}` : offsetX}px
        </button>
      </div>
    </>
  );
}
