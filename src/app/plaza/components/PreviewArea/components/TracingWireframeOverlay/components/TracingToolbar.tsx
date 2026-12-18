"use client";

import React from "react";
import { CheckIcon, BoltIcon, SparklesIcon } from "@heroicons/react/24/outline";
import type { TracingSectionContext } from "@/actions/generateWireframeLayoutAction";

const SECTION_CONTEXT_OPTIONS: Array<{
  value: TracingSectionContext;
  label: string;
}> = [
  { value: "auto", label: "Auto" },
  { value: "header", label: "Header" },
];

interface TracingToolbarProps {
  figmaNodesCount: number;
  isAiTracing: boolean;
  sectionContext: TracingSectionContext;
  onChangeSectionContext: (ctx: TracingSectionContext) => void;
  onAutoTraceFigma: () => void;
  onAiTraceFigma: () => void;
  hasBoxes: boolean;
  onOpenCommitModal: () => void;
}

export function TracingToolbar({
  figmaNodesCount,
  isAiTracing,
  sectionContext,
  onChangeSectionContext,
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

      <select
        value={sectionContext}
        onChange={(e) =>
          onChangeSectionContext(e.target.value as TracingSectionContext)
        }
        disabled={isAiTracing}
        title="Контекст секции для AI Auto"
        className="px-1.5 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-violet-200 border border-violet-500/40 font-mono text-[10px] outline-none cursor-pointer"
      >
        {SECTION_CONTEXT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-zinc-900">
            {opt.label}
          </option>
        ))}
      </select>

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
