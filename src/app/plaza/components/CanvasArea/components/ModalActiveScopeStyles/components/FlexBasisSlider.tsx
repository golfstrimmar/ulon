"use client";

import React from "react";
import { FLEX_PERCENT_PRESETS } from "../constants/displayOptions";

interface FlexBasisSliderProps {
  flexPercent: number | null;
  onChange: (val: number) => void;
  onCommit: (overrideVal?: number) => void;
  onPresetClick: (val: number) => void;
  onReset: () => void;
}

export function FlexBasisSlider({
  flexPercent,
  onChange,
  onCommit,
  onPresetClick,
  onReset,
}: FlexBasisSliderProps) {
  return (
    <div className="flex flex-col gap-1.5 pt-1.5 border-t border-zinc-800">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[9px] font-mono text-zinc-400 w-14 truncate">
            flex:
          </span>
          <button
            type="button"
            onClick={onReset}
            className={`w-3.5 h-3.5 flex items-center justify-center rounded text-[9px] border transition cursor-pointer ${
              flexPercent !== null
                ? "border-zinc-700 text-zinc-400 hover:text-red-400"
                : "border-zinc-800 text-zinc-700 opacity-40 cursor-not-allowed"
            }`}
            title="Reset flex"
          >
            ✕
          </button>
        </div>

        <code className="text-cyan-400 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800 font-mono text-[9px] font-semibold">
          {flexPercent !== null
            ? `flex: 0 0 ${flexPercent.toFixed(1)}%;`
            : "flex: none"}
        </code>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="range"
          min={0.1}
          max={100}
          step={0.1}
          value={flexPercent ?? 100}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          onPointerUp={() => onCommit()}
          onKeyUp={() => onCommit()}
          className="flex-1 accent-cyan-500 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
        />
        <div className="flex items-center gap-0.5 bg-zinc-900 border border-zinc-800 rounded px-1.5 py-0.5 w-18 shrink-0">
          <input
            type="number"
            min={0.1}
            max={100}
            step={0.1}
            value={flexPercent !== null ? flexPercent : ""}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              if (!isNaN(v)) {
                onChange(v);
                onCommit(v);
              }
            }}
            placeholder="%"
            className="w-full bg-transparent text-right text-[10px] font-mono text-white focus:outline-none"
          />
          <span className="text-[9px] font-mono text-zinc-500">%</span>
        </div>
      </div>

      <div className="flex items-center gap-1 flex-wrap">
        {FLEX_PERCENT_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => onPresetClick(preset)}
            className={`px-1.5 py-0.5 rounded text-[9px] font-mono border transition cursor-pointer ${
              flexPercent !== null && Math.abs(flexPercent - preset) < 0.1
                ? "bg-cyan-600 border-cyan-400 text-white font-bold"
                : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
            }`}
          >
            {preset}%
          </button>
        ))}
      </div>
    </div>
  );
}
