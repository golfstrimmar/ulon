"use client";

import React from "react";
import {
  XMarkIcon,
  CheckIcon,
  TrashIcon,
  ArrowsPointingOutIcon,
  BoltIcon,
  ListBulletIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";

interface TracingToolbarProps {
  useSnap: boolean;
  onToggleSnap: () => void;
  figmaNodesCount: number;
  isAiTracing: boolean;
  figmaScaleMode: "auto" | "1x" | "2x";
  onChangeScaleMode: (mode: "auto" | "1x" | "2x") => void;
  onAutoTraceFigma: () => void;
  onAiTraceFigma: () => void;
  ulCount: number;
  configuredUlCount: number;
  onOpenListModal: () => void;
  boxesCount: number;
  onClearAll: () => void;
  onOpenCommitModal: () => void;
  onExit: () => void;
}

export function TracingToolbar({
  useSnap,
  onToggleSnap,
  figmaNodesCount,
  isAiTracing,
  figmaScaleMode,
  onChangeScaleMode,
  onAutoTraceFigma,
  onAiTraceFigma,
  ulCount,
  configuredUlCount,
  onOpenListModal,
  boxesCount,
  onClearAll,
  onOpenCommitModal,
  onExit,
}: TracingToolbarProps) {
  return (
    <div
      data-wireframe-ui="true"
      className="absolute w-full bottom-0 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 p-1.5 px-3 rounded-xl bg-zinc-950/90 border border-cyan-500/50 shadow-2xl backdrop-blur-md cursor-default text-xs font-mono"
    >
      <span className="text-cyan-400 font-bold flex items-center gap-1.5">
        <ArrowsPointingOutIcon className="w-4 h-4" />
        <span>Tracing Mode</span>
      </span>

      <span className="w-px h-3.5 bg-zinc-800" />

      <button
        type="button"
        onClick={onToggleSnap}
        className={`px-2 py-0.5 rounded border transition ${
          useSnap
            ? "bg-cyan-950/80 border-cyan-500/70 text-cyan-300 font-bold"
            : "bg-zinc-800 border-zinc-700 text-zinc-400"
        }`}
      >
        {useSnap ? "Snap 8px: ON" : "Snap: OFF"}
      </button>

      {figmaNodesCount > 0 && (
        <>
          <span className="w-px h-3.5 bg-zinc-800" />
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onAutoTraceFigma}
              disabled={isAiTracing}
              className="px-2.5 py-0.5 rounded bg-emerald-600/25 hover:bg-emerald-600/40 disabled:opacity-40 text-emerald-300 border border-emerald-500/60 font-bold flex items-center gap-1 transition cursor-pointer"
              title="Быстрая геометрическая разметка из Figma"
            >
              <BoltIcon className="w-3.5 h-3.5" />
              <span>Auto Figma ({figmaNodesCount})</span>
            </button>

            <button
              type="button"
              onClick={onAiTraceFigma}
              disabled={isAiTracing}
              className="px-2.5 py-0.5 rounded bg-violet-600/30 hover:bg-violet-600/50 disabled:opacity-50 text-violet-200 border border-violet-400/70 font-bold flex items-center gap-1 transition cursor-pointer shadow-[0_0_10px_rgba(139,92,246,0.3)]"
              title="Умная смысловая разметка через Gemini AI (распознаёт разнородные карточки, списки и колонки)"
            >
              <SparklesIcon
                className={`w-3.5 h-3.5 ${isAiTracing ? "animate-spin" : ""}`}
              />
              <span>{isAiTracing ? "AI думает..." : "AI Auto"}</span>
            </button>

            <select
              value={figmaScaleMode}
              onChange={(e) =>
                onChangeScaleMode(e.target.value as "auto" | "1x" | "2x")
              }
              className="bg-zinc-900 text-zinc-300 border border-zinc-700 rounded px-1 py-0.5 text-[10px] outline-none cursor-pointer"
              title="Figma overlay scale"
            >
              <option value="auto">Auto</option>
              <option value="1x">1x</option>
              <option value="2x">2x</option>
            </select>
          </div>
        </>
      )}

      {ulCount > 0 && (
        <>
          <span className="w-px h-3.5 bg-zinc-800" />
          <button
            type="button"
            onClick={onOpenListModal}
            className={`px-2.5 py-0.5 rounded border font-bold flex items-center gap-1.5 transition cursor-pointer ${
              configuredUlCount > 0
                ? "bg-teal-950/90 border-teal-400 text-teal-200"
                : "bg-teal-950/60 border-teal-400/70 text-teal-300 hover:border-teal-300 animate-pulse shadow-[0_0_10px_rgba(45,212,191,0.3)]"
            }`}
            title="Настроить направление и состав (a / i / span) для найденных <ul> списков"
          >
            <ListBulletIcon className="w-3.5 h-3.5" />
            <span>
              Списки ({ulCount})
              {configuredUlCount > 0 ? ` · ${configuredUlCount}✓` : ""}
            </span>
          </button>
        </>
      )}

      <span className="w-px h-3.5 bg-zinc-800" />

      <span className="text-zinc-400">{boxesCount} box(es)</span>

      {boxesCount > 0 && (
        <button
          type="button"
          onClick={onClearAll}
          className="p-1 text-zinc-400 hover:text-red-400 rounded hover:bg-zinc-800 transition"
          title="Clear all"
        >
          <TrashIcon className="w-4 h-4" />
        </button>
      )}

      <span className="w-px h-3.5 bg-zinc-800" />

      <button
        type="button"
        disabled={boxesCount === 0}
        onClick={onOpenCommitModal}
        className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white font-bold rounded-lg transition shadow-md shadow-cyan-950 flex items-center gap-1 cursor-pointer"
      >
        <CheckIcon className="w-4 h-4" />
        <span>Commit to Canvas</span>
      </button>

      <button
        type="button"
        onClick={onExit}
        className="p-1 text-zinc-400 hover:text-white rounded hover:bg-zinc-800 transition"
        title="Exit"
      >
        <XMarkIcon className="w-4 h-4" />
      </button>
    </div>
  );
}
