"use client";

import { useRef, useState, useEffect, useCallback } from "react";

export interface FloatingModalPos {
  x: number;
  y: number;
}

export interface FloatingModalSize {
  w: number;
  h: number;
}

interface UseFloatingModalWindowOptions {
  isOpen: boolean;
  storageKey?: string;
  minWidth?: number;
  minHeight?: number;
  getDefaultBounds: (
    viewportW: number,
    viewportH: number,
  ) => { pos: FloatingModalPos; size: FloatingModalSize };
}

let globalTopZIndex = 60;

function nextZIndex(): number {
  globalTopZIndex += 1;
  return globalTopZIndex;
}

function clampSize(
  size: FloatingModalSize,
  viewportW: number,
  viewportH: number,
  minWidth: number,
  minHeight: number,
): FloatingModalSize {
  const maxW = Math.max(minWidth, viewportW - 16);
  const maxH = Math.max(minHeight, viewportH - 16);
  return {
    w: Math.min(maxW, Math.max(minWidth, size.w)),
    h: Math.min(maxH, Math.max(minHeight, size.h)),
  };
}

function clampPos(
  pos: FloatingModalPos,
  size: FloatingModalSize,
  viewportW: number,
  viewportH: number,
): FloatingModalPos {
  const maxX = Math.max(8, viewportW - Math.min(size.w, 160));
  const maxY = Math.max(8, viewportH - 60);
  return {
    x: Math.min(maxX, Math.max(8, pos.x)),
    y: Math.min(maxY, Math.max(8, pos.y)),
  };
}

export function useFloatingModalWindow({
  isOpen,
  storageKey,
  minWidth = 320,
  minHeight = 240,
  getDefaultBounds,
}: UseFloatingModalWindowOptions) {
  const windowRef = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const [zIndex, setZIndex] = useState<number>(() => nextZIndex());

  const [pos, setPos] = useState<FloatingModalPos>({ x: 16, y: 64 });
  const [size, setSize] = useState<FloatingModalSize>({ w: 460, h: 520 });

  const posRef = useRef<FloatingModalPos>(pos);
  const sizeRef = useRef<FloatingModalSize>(size);
  const getDefaultBoundsRef = useRef(getDefaultBounds);
  getDefaultBoundsRef.current = getDefaultBounds;

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    maxX: number;
    maxY: number;
  } | null>(null);

  const resizeRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origW: number;
    origH: number;
    maxW: number;
    maxH: number;
  } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const persistBounds = useCallback(
    (nextPos: FloatingModalPos, nextSize: FloatingModalSize) => {
      if (!storageKey || typeof window === "undefined") return;
      try {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({ pos: nextPos, size: nextSize }),
        );
      } catch {
        // Ignore storage quota/access errors
      }
    },
    [storageKey],
  );

  // Initialize bounds from localStorage or defaults when opened
  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let initial = getDefaultBoundsRef.current(vw, vh);

    if (storageKey) {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            pos?: FloatingModalPos;
            size?: FloatingModalSize;
          };
          if (parsed?.pos && parsed?.size) {
            initial = { pos: parsed.pos, size: parsed.size };
          }
        }
      } catch {
        // Ignore malformed storage
      }
    }

    const clampedSize = clampSize(initial.size, vw, vh, minWidth, minHeight);
    const clampedPos = clampPos(initial.pos, clampedSize, vw, vh);

    posRef.current = clampedPos;
    sizeRef.current = clampedSize;
    setPos(clampedPos);
    setSize(clampedSize);
    setZIndex(nextZIndex());
  }, [isOpen, storageKey, minWidth, minHeight]);

  // Keep inside viewport on window resize
  useEffect(() => {
    if (!isOpen) return;

    const handleResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const nextSize = clampSize(sizeRef.current, vw, vh, minWidth, minHeight);
      const nextPos = clampPos(posRef.current, nextSize, vw, vh);
      sizeRef.current = nextSize;
      posRef.current = nextPos;
      setSize(nextSize);
      setPos(nextPos);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isOpen, minWidth, minHeight]);

  const bringToFront = useCallback(() => {
    setZIndex(nextZIndex());
  }, []);

  const handleDragStart = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (
        (e.target as HTMLElement).closest("button, a, input, select, textarea")
      ) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      bringToFront();

      const vw = window.innerWidth;
      const vh = window.innerHeight;

      dragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: posRef.current.x,
        origY: posRef.current.y,
        maxX: Math.max(8, vw - Math.min(sizeRef.current.w, 160)),
        maxY: Math.max(8, vh - 60),
      };

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
      setIsInteracting(true);
    },
    [bringToFront],
  );

  const handleDragMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;

      const nextX = Math.min(
        drag.maxX,
        Math.max(8, drag.origX + (e.clientX - drag.startX)),
      );
      const nextY = Math.min(
        drag.maxY,
        Math.max(8, drag.origY + (e.clientY - drag.startY)),
      );

      posRef.current = { x: nextX, y: nextY };
      if (windowRef.current) {
        windowRef.current.style.transform = `translate3d(${nextX}px, ${nextY}px, 0)`;
      }
    },
    [],
  );

  const handleDragEnd = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;

      dragRef.current = null;
      setIsInteracting(false);

      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }

      setPos({ ...posRef.current });
      persistBounds(posRef.current, sizeRef.current);
    },
    [persistBounds],
  );

  const handleResizeStart = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      bringToFront();

      const vw = window.innerWidth;
      const vh = window.innerHeight;

      resizeRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origW: sizeRef.current.w,
        origH: sizeRef.current.h,
        maxW: Math.max(minWidth, vw - posRef.current.x - 8),
        maxH: Math.max(minHeight, vh - posRef.current.y - 8),
      };

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
      setIsInteracting(true);
    },
    [bringToFront, minWidth, minHeight],
  );

  const handleResizeMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const resize = resizeRef.current;
      if (!resize || resize.pointerId !== e.pointerId) return;

      const nextW = Math.min(
        resize.maxW,
        Math.max(minWidth, resize.origW + (e.clientX - resize.startX)),
      );
      const nextH = Math.min(
        resize.maxH,
        Math.max(minHeight, resize.origH + (e.clientY - resize.startY)),
      );

      sizeRef.current = { w: nextW, h: nextH };
      if (windowRef.current) {
        windowRef.current.style.width = `${nextW}px`;
        windowRef.current.style.height = `${nextH}px`;
      }
    },
    [minWidth, minHeight],
  );

  const handleResizeEnd = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const resize = resizeRef.current;
      if (!resize || resize.pointerId !== e.pointerId) return;

      resizeRef.current = null;
      setIsInteracting(false);

      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }

      setSize({ ...sizeRef.current });
      persistBounds(posRef.current, sizeRef.current);
    },
    [persistBounds],
  );

  return {
    windowRef,
    mounted,
    isInteracting,
    pos,
    size,
    zIndex,
    bringToFront,
    handleDragStart,
    handleDragMove,
    handleDragEnd,
    handleResizeStart,
    handleResizeMove,
    handleResizeEnd,
  };
}
