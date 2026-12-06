"use client";

import { useCallback, useRef, useState } from "react";

const MIN_SPLIT_RATIO = 15;
const MAX_SPLIT_RATIO = 85;
const DEFAULT_SPLIT_RATIO = 50;

export function useCanvasSplitPane(
  containerRef: React.RefObject<HTMLDivElement | null>,
) {
  const [splitRatio, setSplitRatio] = useState(DEFAULT_SPLIT_RATIO);
  const [isResizingSplit, setIsResizingSplit] = useState(false);
  const splitDragActiveRef = useRef(false);

  const handleSplitPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      splitDragActiveRef.current = true;
      setIsResizingSplit(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [],
  );

  const handleSplitPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!splitDragActiveRef.current) return;
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawRatio = ((e.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.max(
        MIN_SPLIT_RATIO,
        Math.min(MAX_SPLIT_RATIO, rawRatio),
      );
      setSplitRatio(clamped);
    },
    [containerRef],
  );

  const handleSplitPointerEnd = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!splitDragActiveRef.current) return;
      splitDragActiveRef.current = false;
      setIsResizingSplit(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    },
    [],
  );

  const resetSplitRatio = useCallback(() => {
    setSplitRatio(DEFAULT_SPLIT_RATIO);
  }, []);

  return {
    splitRatio,
    isResizingSplit,
    handleSplitPointerDown,
    handleSplitPointerMove,
    handleSplitPointerEnd,
    resetSplitRatio,
  };
}
