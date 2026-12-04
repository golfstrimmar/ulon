"use client";

import React from "react";
import type { HtmlNode } from "@/types/HtmlNode";

interface HudMessage {
  text: string;
  type?: "info" | "success" | "warning" | "error";
}

interface CanvasHudToastProps {
  hudMessage: HudMessage | null;
}

export function CanvasHudToast({ hudMessage }: CanvasHudToastProps) {
  if (!hudMessage) return null;

  return (
    <div className="absolute top-9 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-200 animate-in fade-in slide-in-from-top-2">
      <div
        className={`px-3 py-1.5 rounded-lg border shadow-2xl backdrop-blur-md text-xs font-mono font-medium flex items-center gap-2 ${
          hudMessage.type === "warning"
            ? "bg-amber-950/90 border-amber-500/60 text-amber-200"
            : hudMessage.type === "success"
              ? "bg-emerald-950/90 border-emerald-500/60 text-emerald-200"
              : "bg-zinc-900/90 border-indigo-500/60 text-zinc-200"
        }`}
      >
        <span className="size-2 rounded-full bg-current animate-ping" />
        <span>{hudMessage.text}</span>
      </div>
    </div>
  );
}

interface CanvasStatusBannersProps {
  activeSectionKey: string | null;
  isolatedNode: HtmlNode | null;
  onResetIsolatedSection: () => void;
  isArmingMarker: boolean;
  onCancelArmingMarker: () => void;
  isStyleTransplantMode: boolean;
  isBlendingStyles: boolean;
  onBlendStyles: () => void;
  onToggleStyleTransplantMode: () => void;
}

export function CanvasStatusBanners({
  activeSectionKey,
  isolatedNode,
  onResetIsolatedSection,
  isArmingMarker,
  onCancelArmingMarker,
  isStyleTransplantMode,
  isBlendingStyles,
  onBlendStyles,
  onToggleStyleTransplantMode,
}: CanvasStatusBannersProps) {
  return (
    <>
      {activeSectionKey && isolatedNode && (
        <div className="bg-zinc-900/95 border-b border-emerald-500/50 px-3 py-1.5 flex items-center justify-between text-xs font-mono text-emerald-200 shrink-0 shadow-lg">
          <div className="flex items-center gap-2 truncate">
            <span className="text-emerald-400 font-bold flex items-center gap-1">
              <span>🎯</span>
              <span>Изолированная секция:</span>
            </span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold text-[11px]">
              &lt;{isolatedNode.tag || "div"}&gt;
              {isolatedNode.class
                ? ` .${isolatedNode.class.trim().split(/\s+/)[0]}`
                : ""}
            </span>
            <span className="text-zinc-500 text-[11px] hidden md:inline truncate">
              {isolatedNode.text
                ? `"${isolatedNode.text.slice(0, 25)}"`
                : "Только эта секция на канвасе"}
            </span>
          </div>
          <button
            type="button"
            onClick={onResetIsolatedSection}
            title="Показать всю простынь (все блоки страницы)"
            className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white border border-zinc-700 hover:border-emerald-500/50 text-[11px] font-bold cursor-pointer flex items-center gap-1.5 transition active:scale-95 shrink-0 shadow-sm"
          >
            <span>🌐</span>
            <span>Показать всё</span>
          </button>
        </div>
      )}

      {isArmingMarker && (
        <div className="bg-rose-950/90 border-b border-rose-500/60 px-3 py-1 flex items-center justify-between text-xs font-mono text-rose-200 shrink-0">
          <span className="flex items-center gap-1.5 font-semibold">
            <span className="animate-pulse">📍</span>
            <span>Режим расстановки маркера: кликните по ноде на канвасе</span>
          </span>
          <button
            type="button"
            onClick={onCancelArmingMarker}
            className="px-2 py-0.5 rounded bg-rose-900/60 hover:bg-rose-800 text-[11px] border border-rose-500/40 text-rose-300 cursor-pointer"
          >
            Отмена (Esc)
          </button>
        </div>
      )}

      {isStyleTransplantMode && (
        <div className="bg-purple-950/90 border-b border-purple-500/60 px-3 py-1.5 flex items-center justify-between text-xs font-mono text-purple-200 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-sm">⚡</span>
            <span className="font-semibold text-purple-100">AI Styler:</span>
            <span className="text-purple-300 text-[11px] hidden sm:inline">
              Слева (Pane 1) — донор Figma &bull; Справа (Pane 2) — интерактивный пресет
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isBlendingStyles}
              onClick={onBlendStyles}
              className={`px-3 py-1 rounded font-bold text-[11px] border transition flex items-center gap-1.5 cursor-pointer ${
                isBlendingStyles
                  ? "bg-purple-850/50 border-purple-500/50 text-purple-300 cursor-wait animate-pulse"
                  : "bg-purple-600 hover:bg-purple-500 text-white border-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.5)] active:scale-95"
              }`}
            >
              <span>{isBlendingStyles ? "⏳" : "🪄"}</span>
              <span>
                {isBlendingStyles ? "Стилизация..." : "Перенести стили (AI)"}
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleStyleTransplantMode}
              className="px-2 py-1 rounded bg-purple-900/60 hover:bg-purple-800 text-[11px] border border-purple-500/40 text-purple-300 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}
