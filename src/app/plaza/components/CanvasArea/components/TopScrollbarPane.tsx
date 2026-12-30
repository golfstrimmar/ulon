"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { useSpaceWheelHorizontalScroll } from "@/app/plaza/components/CanvasArea/hooks/useSpaceWheelHorizontalScroll";

interface TopScrollbarPaneProps {
  children: React.ReactNode;
}

/**
 * Scrollable pane with its horizontal scrollbar pinned at the top instead of the bottom.
 * Preserves `.plaza-inner` on the content container for marquee selection and DnD.
 * Supports `Space + Mouse Wheel` horizontal scrolling.
 */
export function TopScrollbarPane({ children }: TopScrollbarPaneProps) {
  const paneRef = useRef<HTMLDivElement>(null);
  const topScrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const syncingRef = useRef<"top" | "content" | null>(null);
  const lastSyncedTopLeftRef = useRef<number | null>(null);

  useSpaceWheelHorizontalScroll(paneRef, contentRef);

  const [scrollWidth, setScrollWidth] = useState(0);
  const [hasOverflowX, setHasOverflowX] = useState(false);

  const measure = useCallback(() => {
    const contentEl = contentRef.current;
    if (!contentEl) return;
    const sw = contentEl.scrollWidth;
    const cw = contentEl.clientWidth;
    setScrollWidth(sw);
    setHasOverflowX(sw > cw + 1);
    if (
      topScrollRef.current &&
      topScrollRef.current.scrollLeft !== contentEl.scrollLeft
    ) {
      topScrollRef.current.scrollLeft = contentEl.scrollLeft;
      lastSyncedTopLeftRef.current = topScrollRef.current.scrollLeft;
    }
  }, []);

  useEffect(() => {
    const contentEl = contentRef.current;
    if (!contentEl) return;

    measure();

    const resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(measure);
    });
    resizeObserver.observe(contentEl);
    if (contentEl.firstElementChild) {
      resizeObserver.observe(contentEl.firstElementChild);
    }

    const mutationObserver = new MutationObserver(() => {
      requestAnimationFrame(measure);
    });
    mutationObserver.observe(contentEl, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["style", "class"],
    });

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [measure]);

  const handleTopScroll = useCallback(() => {
    if (syncingRef.current === "content") return;
    const topEl = topScrollRef.current;
    const contentEl = contentRef.current;
    if (!topEl || !contentEl) return;
    if (
      lastSyncedTopLeftRef.current !== null &&
      topEl.scrollLeft === lastSyncedTopLeftRef.current
    ) {
      return;
    }
    lastSyncedTopLeftRef.current = null;
    syncingRef.current = "top";
    contentEl.scrollLeft = topEl.scrollLeft;
    requestAnimationFrame(() => {
      if (syncingRef.current === "top") syncingRef.current = null;
    });
  }, []);

  const handleContentScroll = useCallback(() => {
    if (syncingRef.current === "top") return;
    const topEl = topScrollRef.current;
    const contentEl = contentRef.current;
    if (!topEl || !contentEl) return;
    syncingRef.current = "content";
    topEl.scrollLeft = contentEl.scrollLeft;
    lastSyncedTopLeftRef.current = topEl.scrollLeft;
    requestAnimationFrame(() => {
      if (syncingRef.current === "content") syncingRef.current = null;
    });
  }, []);

  return (
    <div
      ref={paneRef}
      data-space-scroll-pane=""
      className="flex-1 min-h-0 flex flex-col overflow-hidden"
    >
      <div
        ref={topScrollRef}
        onScroll={handleTopScroll}
        title="Horizontal scroll (also Space + Mouse Wheel)"
        className={`w-full overflow-x-auto overflow-y-hidden custom-scrollbar shrink-0 bg-zinc-950/60 ${
          hasOverflowX ? "border-b border-zinc-800/60" : "h-0 overflow-hidden"
        }`}
      >
        <div style={{ width: scrollWidth, height: 1 }} />
      </div>

      <div
        ref={contentRef}
        onScroll={handleContentScroll}
        className="plaza-inner w-full flex-1 min-h-0 overflow-auto custom-scrollbar hide-horizontal-scrollbar p-1"
      >
        {children}
      </div>
    </div>
  );
}
