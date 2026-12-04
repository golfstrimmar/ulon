"use client";

import { useState, useEffect, useRef, useCallback } from "react";

function getHeaderOffset(): number {
  if (typeof document === "undefined") return 56;
  const header = document.querySelector("header");
  if (!header) return 12;
  const rect = header.getBoundingClientRect();
  return Math.max(8, Math.round(rect.bottom + 8));
}

export function useAsideFloatingDrag(isAsideFloating: boolean) {
  const [isDragging, setIsDragging] = useState(false);
  const [floatingPos, setFloatingPos] = useState<{ x: number; y: number }>({
    x: 8,
    y: 56,
  });

  const asideRef = useRef<HTMLElement | null>(null);
  const posRef = useRef<{ x: number; y: number }>({ x: 8, y: 56 });
  const hasManualDragRef = useRef(false);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    minTop: number;
    maxX: number;
    maxY: number;
  } | null>(null);

  useEffect(() => {
    if (!isAsideFloating) {
      hasManualDragRef.current = false;
      dragStateRef.current = null;
      setIsDragging(false);
      return;
    }

    const updateTop = () => {
      if (hasManualDragRef.current) return;
      const y = getHeaderOffset();
      const next = { x: posRef.current.x, y };
      posRef.current = next;
      setFloatingPos(next);
    };

    updateTop();
    window.addEventListener("resize", updateTop);
    window.addEventListener("scroll", updateTop, { passive: true });
    return () => {
      window.removeEventListener("resize", updateTop);
      window.removeEventListener("scroll", updateTop);
    };
  }, [isAsideFloating]);

  const handleDragStart = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();

      const minTop = getHeaderOffset();
      const maxX = Math.max(8, window.innerWidth - 200);
      const maxY = Math.max(minTop, window.innerHeight - 120);

      hasManualDragRef.current = true;
      dragStateRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: posRef.current.x,
        origY: posRef.current.y,
        minTop,
        maxX,
        maxY,
      };

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
      setIsDragging(true);
    },
    [],
  );

  const handleDragMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;

      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;

      const nextX = Math.min(drag.maxX, Math.max(8, drag.origX + dx));
      const nextY = Math.min(drag.maxY, Math.max(drag.minTop, drag.origY + dy));

      posRef.current = { x: nextX, y: nextY };

      if (asideRef.current) {
        asideRef.current.style.transform = `translate3d(${nextX}px, ${nextY}px, 0)`;
        asideRef.current.style.maxHeight = `calc(100vh - ${nextY + 12}px)`;
      }
    },
    [],
  );

  const handleDragEnd = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;

      dragStateRef.current = null;
      setIsDragging(false);

      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }

      setFloatingPos({ ...posRef.current });
    },
    [],
  );

  return {
    asideRef,
    isDragging,
    floatingPos,
    handleDragStart,
    handleDragMove,
    handleDragEnd,
  };
}
