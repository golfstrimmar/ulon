"use client";

import { useState, useCallback, useEffect, useRef } from "react";

export type PreviewResizeAxis = "x" | "y" | "xy";

interface UsePreviewResizeOptions {
  viewportFrameRef: React.RefObject<HTMLDivElement | null>;
  screenContainerRef: React.RefObject<HTMLDivElement | null>;
  setCustomWidth: (width: number) => void;
  setCustomHeight: (height: number | null) => void;
}

/**
 * Interactive browser-like drag resizing for the preview viewport (width, height, or both).
 */
export function usePreviewResize({
  viewportFrameRef,
  screenContainerRef,
  setCustomWidth,
  setCustomHeight,
}: UsePreviewResizeOptions) {
  const [resizeAxis, setResizeAxis] = useState<PreviewResizeAxis | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  const startResize = useCallback(
    (axis: PreviewResizeAxis, e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const frameRect = viewportFrameRef.current?.getBoundingClientRect();
      const screenRect = screenContainerRef.current?.getBoundingClientRect();
      if (!frameRect || !screenRect) return;

      const startX = e.clientX;
      const startY = e.clientY;
      const startWidth = frameRect.width;
      const startHeight = screenRect.height;

      setResizeAxis(axis);

      const handlePointerMove = (ev: PointerEvent) => {
        if (axis === "x" || axis === "xy") {
          const dx = ev.clientX - startX;
          // Centered viewport shrinks/grows symmetrically on both sides, so 2*dx keeps the right edge under the cursor
          setCustomWidth(startWidth + dx * 2);
        }
        if (axis === "y" || axis === "xy") {
          const dy = ev.clientY - startY;
          setCustomHeight(startHeight + dy);
        }
      };

      const stopResize = () => {
        setResizeAxis(null);
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", stopResize);
        window.removeEventListener("pointercancel", stopResize);
        cleanupRef.current = null;
      };

      cleanupRef.current?.();
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", stopResize);
      window.addEventListener("pointercancel", stopResize);
      cleanupRef.current = stopResize;
    },
    [viewportFrameRef, screenContainerRef, setCustomWidth, setCustomHeight],
  );

  return {
    resizeAxis,
    isResizing: resizeAxis !== null,
    startResize,
  };
}
