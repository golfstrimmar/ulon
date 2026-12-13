"use client";

import React from "react";
import { CheckIcon, BoltIcon, SparklesIcon } from "@heroicons/react/24/outline";

interface TracingToolbarProps {
  figmaNodesCount: number;
  isAiTracing: boolean;
  onAutoTraceFigma: () => void;
  onAiTraceFigma: () => void;
  hasBoxes: boolean;
  onOpenCommitModal: () => void;
}

export function TracingToolbar({
  figmaNodesCount,
  isAiTracing,
  onAutoTraceFigma,
  onAiTraceFigma,
  hasBoxes,
  onOpenCommitModal,
}: TracingToolbarProps) {
  return (
    <div className="flex items-center gap-1 bg-zinc-950/80 p-0.5 rounded-lg border border-cyan-500/40 text-[10px] font-mono">
      <button
        type="button"
        onClick={onAutoTraceFigma}
        disabled={isAiTracing || figmaNodesCount === 0}
        className="px-2 py-0.5 rounded bg-emerald-600/25 hover:bg-emerald-600/40 disabled:opacity-40 text-emerald-300 border border-emerald-500/60 font-bold flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
        title="Быстрая геометрическая разметка из Figma"
      >
        <BoltIcon className="w-3 h-3" />
        <span>Auto Figma ({figmaNodesCount})</span>
      </button>

      <button
        type="button"
        onClick={onAiTraceFigma}
        disabled={isAiTracing || figmaNodesCount === 0}
        className="px-2 py-0.5 rounded bg-violet-600/30 hover:bg-violet-600/50 disabled:opacity-50 text-violet-200 border border-violet-400/70 font-bold flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
        title="Умная смысловая разметка через Gemini AI"
      >
        <SparklesIcon
          className={`w-3 h-3 ${isAiTracing ? "animate-spin" : ""}`}
        />
        <span>{isAiTracing ? "AI думает..." : "AI Auto"}</span>
      </button>

      <button
        type="button"
        disabled={!hasBoxes}
        onClick={onOpenCommitModal}
        className="px-2 py-0.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white font-bold rounded transition flex items-center gap-1 cursor-pointer whitespace-nowrap"
      >
        <CheckIcon className="w-3 h-3" />
        <span>Commit to Canvas</span>
      </button>
    </div>
  );
}
