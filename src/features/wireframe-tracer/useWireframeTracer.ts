"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import type { DrawingRect, ResizeHandle, TracerBoxBase } from "./types";

type ActiveInteraction =
  | {
      kind: "draw";
      startX: number;
      startY: number;
      curX: number;
      curY: number;
    }
  | {
      kind: "move";
      boxId: string;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
      width: number;
      height: number;
    }
  | {
      kind: "resize";
      boxId: string;
      handle: ResizeHandle;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
    };

export interface UseWireframeTracerParams<TBox extends TracerBoxBase> {
  containerRef: React.RefObject<HTMLDivElement | null>;
  boxes: TBox[];
  setBoxes: React.Dispatch<React.SetStateAction<TBox[]>>;
  isActive?: boolean;
  isModalOpen?: boolean;
  minBoxSize?: number;
  createBox?: (rect: {
    x: number;
    y: number;
    width: number;
    height: number;
  }) => TBox;
  onDeleteBox?: (id: string) => void;
  onUpdateTag?: (id: string, tag: string) => void;
}

export function useWireframeTracer<TBox extends TracerBoxBase>({
  containerRef,
  boxes,
  setBoxes,
  isActive = true,
  isModalOpen = false,
  minBoxSize = 16,
  createBox,
  onDeleteBox,
  onUpdateTag,
}: UseWireframeTracerParams<TBox>) {
  const [selectedBoxId, setSelectedBoxId] = useState<string | null>(null);
  const [currentBox, setCurrentBox] = useState<DrawingRect | null>(null);
  const interactionRef = useRef<ActiveInteraction | null>(null);

  const clampPointToContainer = useCallback(
    (clientX: number, clientY: number) => {
      const el = containerRef.current;
      if (!el) return { x: 0, y: 0, maxW: 0, maxH: 0 };
      const rect = el.getBoundingClientRect();
      const maxW = Math.round(rect.width);
      const maxH = Math.round(rect.height);
      const x = Math.max(0, Math.min(Math.round(clientX - rect.left), maxW));
      const y = Math.max(0, Math.min(Math.round(clientY - rect.top), maxH));
      return { x, y, maxW, maxH };
    },
    [containerRef],
  );

  const deleteBox = useCallback(
    (id: string, e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (onDeleteBox) {
        onDeleteBox(id);
      } else {
        setBoxes((prev) => prev.filter((b) => b.id !== id));
      }
      setSelectedBoxId((prev) => (prev === id ? null : prev));
    },
    [onDeleteBox, setBoxes],
  );

  const updateBoxTag = useCallback(
    (id: string, tag: string) => {
      if (onUpdateTag) {
        onUpdateTag(id, tag);
        return;
      }
      setBoxes((prev) => prev.map((b) => (b.id === id ? { ...b, tag } : b)));
    },
    [onUpdateTag, setBoxes],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isActive || e.button !== 0 || isModalOpen) return;
      const target = e.target as HTMLElement;
      if (target.closest("[data-wireframe-ui]")) return;

      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {}

      const { x, y } = clampPointToContainer(e.clientX, e.clientY);
      interactionRef.current = {
        kind: "draw",
        startX: x,
        startY: y,
        curX: x,
        curY: y,
      };
      setCurrentBox({ startX: x, startY: y, curX: x, curY: y });
      setSelectedBoxId(null);
    },
    [isActive, isModalOpen, clampPointToContainer],
  );

  const startMoveBox = useCallback(
    (box: TBox, e: React.PointerEvent<HTMLElement>) => {
      if (!isActive || e.button !== 0 || isModalOpen) return;
      e.stopPropagation();
      setSelectedBoxId(box.id);

      const surfaceEl =
        (e.currentTarget.closest("[data-tracer-surface]") as HTMLElement | null) ??
        e.currentTarget;
      try {
        surfaceEl.setPointerCapture?.(e.pointerId);
      } catch {}

      interactionRef.current = {
        kind: "move",
        boxId: box.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: box.x,
        origY: box.y,
        width: box.width,
        height: box.height,
      };
    },
    [isActive, isModalOpen],
  );

  const startResizeBox = useCallback(
    (
      box: TBox,
      handle: ResizeHandle,
      e: React.PointerEvent<HTMLElement>,
    ) => {
      if (!isActive || e.button !== 0 || isModalOpen) return;
      e.stopPropagation();
      setSelectedBoxId(box.id);

      const surfaceEl =
        (e.currentTarget.closest("[data-tracer-surface]") as HTMLElement | null) ??
        e.currentTarget;
      try {
        surfaceEl.setPointerCapture?.(e.pointerId);
      } catch {}

      interactionRef.current = {
        kind: "resize",
        boxId: box.id,
        handle,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: box.x,
        origY: box.y,
        origW: box.width,
        origH: box.height,
      };
    },
    [isActive, isModalOpen],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const act = interactionRef.current;
      if (!act || !containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const maxW = Math.round(rect.width);
      const maxH = Math.round(rect.height);

      if (act.kind === "draw") {
        const curX = Math.max(
          0,
          Math.min(Math.round(e.clientX - rect.left), maxW),
        );
        const curY = Math.max(
          0,
          Math.min(Math.round(e.clientY - rect.top), maxH),
        );
        act.curX = curX;
        act.curY = curY;
        setCurrentBox({
          startX: act.startX,
          startY: act.startY,
          curX,
          curY,
        });
        return;
      }

      const dx = Math.round(e.clientX - act.startClientX);
      const dy = Math.round(e.clientY - act.startClientY);

      if (act.kind === "move") {
        const nextX = Math.max(
          0,
          Math.min(act.origX + dx, Math.max(0, maxW - act.width)),
        );
        const nextY = Math.max(
          0,
          Math.min(act.origY + dy, Math.max(0, maxH - act.height)),
        );
        setBoxes((prev) =>
          prev.map((b) =>
            b.id === act.boxId ? { ...b, x: nextX, y: nextY } : b,
          ),
        );
        return;
      }

      if (act.kind === "resize") {
        let x = act.origX;
        let y = act.origY;
        let w = act.origW;
        let h = act.origH;

        if (act.handle.includes("e")) {
          w = Math.max(minBoxSize, Math.min(act.origW + dx, maxW - act.origX));
        }
        if (act.handle.includes("s")) {
          h = Math.max(minBoxSize, Math.min(act.origH + dy, maxH - act.origY));
        }
        if (act.handle.includes("w")) {
          const right = act.origX + act.origW;
          x = Math.max(0, Math.min(act.origX + dx, right - minBoxSize));
          w = right - x;
        }
        if (act.handle.includes("n")) {
          const bottom = act.origY + act.origH;
          y = Math.max(0, Math.min(act.origY + dy, bottom - minBoxSize));
          h = bottom - y;
        }

        setBoxes((prev) =>
          prev.map((b) =>
            b.id === act.boxId ? { ...b, x, y, width: w, height: h } : b,
          ),
        );
      }
    },
    [containerRef, minBoxSize, setBoxes],
  );

  const finishInteraction = useCallback(
    (e?: React.PointerEvent<HTMLDivElement>) => {
      if (e) {
        try {
          if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {}
      }

      const act = interactionRef.current;
      interactionRef.current = null;

      if (!act || act.kind !== "draw") return;
      setCurrentBox(null);

      const x = Math.min(act.startX, act.curX);
      const y = Math.min(act.startY, act.curY);
      const width = Math.abs(act.curX - act.startX);
      const height = Math.abs(act.curY - act.startY);

      if (width >= minBoxSize && height >= minBoxSize) {
        const newBox: TBox = createBox
          ? createBox({ x, y, width, height })
          : ({
              id: `box_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
              x,
              y,
              width,
              height,
              tag: "",
            } as TBox);
        setBoxes((prev) => [...prev, newBox]);
        setSelectedBoxId(newBox.id);
      }
    },
    [minBoxSize, createBox, setBoxes],
  );

  const handlePointerCancel = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      try {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {}
      interactionRef.current = null;
      setCurrentBox(null);
    },
    [],
  );

  useEffect(() => {
    if (!isActive || isModalOpen) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      const target = ev.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (ev.key === "Escape") {
        if (interactionRef.current) {
          interactionRef.current = null;
          setCurrentBox(null);
        } else if (selectedBoxId) {
          setSelectedBoxId(null);
        }
      } else if (
        (ev.key === "Delete" || ev.key === "Backspace") &&
        selectedBoxId
      ) {
        ev.preventDefault();
        deleteBox(selectedBoxId);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isActive, isModalOpen, selectedBoxId, deleteBox]);

  return {
    boxes,
    selectedBoxId,
    setSelectedBoxId,
    currentBox,
    handlePointerDown,
    handlePointerMove,
    finishInteraction,
    handlePointerCancel,
    startMoveBox,
    startResizeBox,
    updateBoxTag,
    deleteBox,
  };
}