"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ResizeHandle, TracerBoxBase } from "./types";

export const DEFAULT_TRACER_TAGS = [
  "",
  "section",
  "header",
  "footer",
  "nav",
  "div",
  "ul",
  "li",
  "button",
] as const;

const RESIZE_HANDLES: Array<{
  handle: ResizeHandle;
  style: React.CSSProperties;
  cursor: string;
}> = [
  { handle: "nw", cursor: "nwse-resize", style: { top: -5, left: -5 } },
  {
    handle: "n",
    cursor: "ns-resize",
    style: { top: -5, left: "50%", transform: "translateX(-50%)" },
  },
  { handle: "ne", cursor: "nesw-resize", style: { top: -5, right: -5 } },
  {
    handle: "e",
    cursor: "ew-resize",
    style: { top: "50%", right: -5, transform: "translateY(-50%)" },
  },
  { handle: "se", cursor: "nwse-resize", style: { bottom: -5, right: -5 } },
  {
    handle: "s",
    cursor: "ns-resize",
    style: { bottom: -5, left: "50%", transform: "translateX(-50%)" },
  },
  { handle: "sw", cursor: "nesw-resize", style: { bottom: -5, left: -5 } },
  {
    handle: "w",
    cursor: "ew-resize",
    style: { top: "50%", left: -5, transform: "translateY(-50%)" },
  },
];

export interface WireframeBoxItemProps<TBox extends TracerBoxBase> {
  box: TBox;
  isSelected: boolean;
  depth?: number;
  zIndex?: number;
  displayTag?: string;
  badgeLabel?: string;
  capturedCount?: number;
  availableTags?: readonly string[];
  emptyTagLabel?: string;
  accentVariant?: "default" | "ul" | "li" | "flex" | "donor";
  onSelect: () => void;
  onStartMove: (box: TBox, e: React.PointerEvent<HTMLElement>) => void;
  onStartResize: (
    box: TBox,
    handle: ResizeHandle,
    e: React.PointerEvent<HTMLElement>,
  ) => void;
  onUpdateTag: (id: string, tag: string) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
  renderTopBadgeExtras?: (box: TBox) => React.ReactNode;
  renderToolbarActions?: (box: TBox) => React.ReactNode;
  renderToolbarExtras?: (box: TBox) => React.ReactNode;
}

export function WireframeBoxItem<TBox extends TracerBoxBase>({
  box,
  isSelected,
  depth = 0,
  zIndex,
  displayTag,
  badgeLabel,
  capturedCount,
  availableTags = DEFAULT_TRACER_TAGS,
  emptyTagLabel = "auto",
  accentVariant = "default",
  onSelect,
  onStartMove,
  onStartResize,
  onUpdateTag,
  onDelete,
  renderTopBadgeExtras,
  renderToolbarActions,
  renderToolbarExtras,
}: WireframeBoxItemProps<TBox>) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const [toolbarPos, setToolbarPos] = useState<{
    left: number;
    top: number;
    ready: boolean;
  }>({ left: 0, top: 0, ready: false });

  useLayoutEffect(() => {
    if (!isSelected) {
      return;
    }

    const updatePos = () => {
      const boxEl = boxRef.current;
      const tbEl = toolbarRef.current;
      if (!boxEl || !tbEl) return;

      const boxRect = boxEl.getBoundingClientRect();
      const tbRect = tbEl.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const gap = 6;

      const fitsBelow = boxRect.bottom + gap + tbRect.height <= vh - 8;
      const fitsAbove = boxRect.top - gap - tbRect.height >= 8;

      let top: number;
      if (fitsBelow) {
        top = boxRect.bottom + gap;
      } else if (fitsAbove || boxRect.top > vh - boxRect.bottom) {
        top = Math.max(8, boxRect.top - tbRect.height - gap);
      } else {
        top = Math.max(8, vh - tbRect.height - 8);
      }

      const left = Math.max(
        8,
        Math.min(boxRect.left, vw - tbRect.width - 8),
      );

      setToolbarPos({ left: Math.round(left), top: Math.round(top), ready: true });
    };

    updatePos();
    const rafId = requestAnimationFrame(updatePos);
    window.addEventListener("scroll", updatePos, true);
    window.addEventListener("resize", updatePos);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", updatePos, true);
      window.removeEventListener("resize", updatePos);
    };
  }, [isSelected, box.x, box.y, box.width, box.height]);

  const effectiveTag = (displayTag ?? box.tag ?? "").trim();
  const isUlBox = effectiveTag.toLowerCase() === "ul";

  const borderStyleClass = isUlBox
    ? isSelected
      ? "border-teal-300 bg-teal-500/20 ring-2 ring-cyan-300/80 shadow-[0_0_20px_rgba(20,184,166,0.45)]"
      : "border-teal-400 bg-teal-500/15 hover:border-teal-300 shadow-[0_0_12px_rgba(20,184,166,0.25)]"
    : isSelected
      ? "border-cyan-400 bg-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.45)]"
      : accentVariant === "li"
        ? "border-emerald-400/80 border-dashed bg-emerald-500/10 hover:border-emerald-300"
        : accentVariant === "flex"
          ? "border-fuchsia-400/80 bg-fuchsia-500/10 hover:border-fuchsia-300"
          : accentVariant === "donor"
            ? "border-amber-400/80 bg-amber-500/10 hover:border-amber-300"
            : depth > 0
              ? "border-cyan-400/75 bg-cyan-500/10 hover:border-cyan-300"
              : "border-cyan-500/60 bg-cyan-950/20 hover:border-cyan-400/90";

  const baseZ = zIndex ?? 10 + depth * 5;
  const resolvedZIndex = isSelected ? Math.max(80, baseZ + 50) : baseZ;

  return (
    <div
      ref={boxRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      className={`group absolute border-2 transition-colors cursor-crosshair ${borderStyleClass}`}
      style={{
        left: box.x,
        top: box.y,
        width: box.width,
        height: box.height,
        zIndex: resolvedZIndex,
      }}
    >
      {/* Верхняя плашка-хэндл (перемещение рамки + тег/количество нод) */}
      <div
        data-wireframe-ui="true"
        onPointerDown={(e) => onStartMove(box, e)}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        title="Перетащить рамку (drag по телу внутри рисует вложенную рамку)"
        style={
          isUlBox
            ? {
                position: "absolute",
                top: box.y < 24 ? 2 : -22,
                left: -2,
              }
            : undefined
        }
        className={`${
          isUlBox
            ? "rounded-t z-30 shadow-md"
            : "absolute top-0.5 left-0.5 rounded z-30"
        } flex items-center gap-1 border px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none whitespace-nowrap cursor-grab active:cursor-grabbing select-none ${
          isUlBox
            ? isSelected
              ? "bg-teal-500 text-zinc-950 border-teal-200"
              : "bg-teal-950/95 text-teal-200 border-teal-400 hover:bg-teal-700 hover:text-white"
            : accentVariant === "li"
              ? "bg-emerald-950/95 border-emerald-400/80 text-emerald-200"
              : effectiveTag
                ? "bg-indigo-950/90 border-indigo-500/80 text-indigo-200"
                : "bg-zinc-900/90 border-dashed border-zinc-500 text-zinc-300"
        }`}
      >
        <span className="opacity-60">⋮⋮</span>
        <span>{badgeLabel || effectiveTag || emptyTagLabel}</span>
        {typeof capturedCount === "number" && (
          <span className="rounded bg-black/40 px-1 text-[9px] text-emerald-300">
            {capturedCount}
          </span>
        )}
        {renderTopBadgeExtras?.(box)}
      </div>

      {/* Размеры при ховере/выделении */}
      <div
        style={{
          position: "absolute",
          top: box.y < 24 ? 4 : -22,
          left: "50%",
          transform: "translateX(-50%)",
          pointerEvents: "none",
        }}
        className={`px-1.5 py-0.5 bg-zinc-950/90 text-cyan-300 border border-cyan-500/60 rounded text-[10px] font-mono font-medium shadow-md leading-none whitespace-nowrap z-30 transition-opacity ${
          isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        }`}
      >
        {Math.round(box.width)}×{Math.round(box.height)}
      </div>

      {/* 8 точек ресайза для выделенной рамки */}
      {isSelected &&
        RESIZE_HANDLES.map((rh) => (
          <div
            key={rh.handle}
            data-wireframe-ui="true"
            onPointerDown={(e) => onStartResize(box, rh.handle, e)}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "absolute",
              width: 9,
              height: 9,
              cursor: rh.cursor,
              ...rh.style,
            }}
            className="rounded-sm bg-cyan-400 border border-zinc-950 shadow z-50"
          />
        ))}

      {/* Тулбар выделенной рамки — порталится в body поверх всего, с авто-флипом вверх у нижнего края */}
      {isSelected &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={toolbarRef}
            data-wireframe-ui="true"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "fixed",
              left: toolbarPos.left,
              top: toolbarPos.top,
              zIndex: 9999,
              visibility: toolbarPos.ready ? "visible" : "hidden",
            }}
            className="flex flex-col gap-1 bg-zinc-950/95 border border-zinc-700 p-1 rounded-lg shadow-2xl text-[10px] font-mono w-max backdrop-blur-md"
          >
            <div className="flex items-center gap-1 flex-wrap max-w-[440px]">
              {availableTags.map((t) => (
                <button
                  key={t || "empty"}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateTag(box.id, t);
                  }}
                  className={`px-1.5 py-0.5 rounded border transition cursor-pointer ${
                    (box.tag || "") === t
                      ? "bg-cyan-600 text-white font-bold border-cyan-400"
                      : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:bg-zinc-800 hover:text-white"
                  }`}
                >
                  {t || emptyTagLabel}
                </button>
              ))}

              {renderToolbarActions?.(box)}

              <button
                type="button"
                onClick={(e) => onDelete(box.id, e)}
                className="px-1.5 py-0.5 text-red-400 hover:text-white rounded hover:bg-red-900/40 ml-1 cursor-pointer"
                title="Удалить рамку (Delete)"
              >
                ✕
              </button>
            </div>

            {renderToolbarExtras?.(box)}
          </div>,
          document.body,
        )}
    </div>
  );
}