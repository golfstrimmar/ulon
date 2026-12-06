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
}

export function CanvasStatusBanners({
  activeSectionKey,
  isolatedNode,
  onResetIsolatedSection,
  isArmingMarker,
  onCancelArmingMarker,
}: CanvasStatusBannersProps) {
  return (
    <>
      {activeSectionKey && isolatedNode && (
        <div className="bg-zinc-900/95 border-b border-emerald-500/50 px-3 py-1.5 flex items-center justify-between text-xs font-mono text-emerald-200 shrink-0 shadow-lg">
          <div className="flex items-center gap-2 truncate">
            <span className="text-emerald-400 font-bold flex items-center gap-1">
              <span>🎯</span>
              <span>Isolated section:</span>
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
                : "Only this section on canvas"}
            </span>
          </div>
          <button
            type="button"
            onClick={onResetIsolatedSection}
            title="Show full page (all blocks)"
            className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white border border-zinc-700 hover:border-emerald-500/50 text-[11px] font-bold cursor-pointer flex items-center gap-1.5 transition active:scale-95 shrink-0 shadow-sm"
          >
            <span>🌐</span>
            <span>Show All</span>
          </button>
        </div>
      )}

      {isArmingMarker && (
        <div className="bg-rose-950/90 border-b border-rose-500/60 px-3 py-1 flex items-center justify-between text-xs font-mono text-rose-200 shrink-0">
          <span className="flex items-center gap-1.5 font-semibold">
            <span className="animate-pulse">📍</span>
            <span>Marker mode: click a node on the canvas</span>
          </span>
          <button
            type="button"
            onClick={onCancelArmingMarker}
            className="px-2 py-0.5 rounded bg-rose-900/60 hover:bg-rose-800 text-[11px] border border-rose-500/40 text-rose-300 cursor-pointer"
          >
            Cancel (Esc)
          </button>
        </div>
      )}
    </>
  );
}
