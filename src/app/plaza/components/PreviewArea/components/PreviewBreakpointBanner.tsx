"use client";

import React from "react";
import type { BreakpointItem } from "@/app/plaza/components/PreviewArea/types/breakpoints";

interface PreviewBreakpointBannerProps {
  activeBreakpoint: BreakpointItem;
  effectiveWidth: number | "100%";
  customHeight: number | null;
  effectiveHeight: number;
  displayHeight?: number;
  isFullPageHeight?: boolean;
  isRotated: boolean;
}

export function PreviewBreakpointBanner({
  activeBreakpoint,
  effectiveWidth,
  customHeight,
  effectiveHeight,
  displayHeight,
  isFullPageHeight = false,
  isRotated,
}: PreviewBreakpointBannerProps) {
  const shownHeight = displayHeight ?? customHeight ?? effectiveHeight;
  const heightModeLabel = isFullPageHeight
    ? "Full Page"
    : customHeight !== null
      ? "Custom"
      : "Viewport";

  return (
    <div className="relative z-20 flex items-center justify-center px-3 py-1.5 bg-zinc-900 border-b border-zinc-700/80 text-xs font-mono select-none flex-wrap gap-2">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-sm">{activeBreakpoint.icon}</span>
        <span className="font-bold text-zinc-100 text-xs tracking-tight">
          {activeBreakpoint.name}
        </span>
        <span className="text-zinc-300 text-[11px] font-medium">
          ({activeBreakpoint.deviceType})
        </span>

        <span
          title="CSS Media Query"
          className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-amber-300 font-mono text-[10px] font-semibold"
        >
          @{activeBreakpoint.mediaQuery}
        </span>

        {activeBreakpoint.tailwindPrefix && (
          <span
            title="Tailwind breakpoint class prefix"
            className="px-1.5 py-0.5 rounded bg-indigo-950/90 border border-indigo-700/70 text-indigo-300 font-mono text-[10px] font-bold"
          >
            {activeBreakpoint.tailwindPrefix}
          </span>
        )}

        {isRotated && (
          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/50 text-[10px] font-medium flex items-center gap-1">
            🔄 Landscape
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5 font-mono text-[11px]">
        <span className="text-zinc-400">{heightModeLabel}:</span>
        <span className="px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-600/70 text-emerald-300 font-bold">
          {effectiveWidth === "100%" ? "100%" : `${effectiveWidth}px`} ×{" "}
          {shownHeight}px
        </span>
        {!isFullPageHeight && effectiveHeight > shownHeight && (
          <span
            title="Total document height inside iframe"
            className="text-[10px] text-zinc-400"
          >
            (page: {effectiveHeight}px)
          </span>
        )}
      </div>
    </div>
  );
}