"use client";

import React, { useMemo } from "react";
import { computeGeometricNesting } from "./geometry";
import type {
  DrawingRect,
  GeometricNestingResult,
  ResizeHandle,
  TracerBoxBase,
  TracerNodeRect,
} from "./types";
import { WireframeBoxItem } from "./WireframeBoxItem";

export interface WireframeTracerOverlayProps<TBox extends TracerBoxBase> {
  isActive: boolean;
  viewportWidth: number | string;
  viewportHeight: number;
  boxes: TBox[];
  nodes?: TracerNodeRect[];
  selectedBoxId: string | null;
  currentBox: DrawingRect | null;
  availableTags?: readonly string[];
  emptyTagLabel?: string;
  showCapturedCounts?: boolean;
  backdropClassName?: string;
  onSelectBox: (id: string | null) => void;
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp: (e?: React.PointerEvent<HTMLDivElement>) => void;
  onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
  onStartMoveBox: (box: TBox, e: React.PointerEvent<HTMLElement>) => void;
  onStartResizeBox: (
    box: TBox,
    handle: ResizeHandle,
    e: React.PointerEvent<HTMLElement>,
  ) => void;
  onUpdateTag: (id: string, tag: string) => void;
  onDeleteBox: (id: string, e: React.MouseEvent) => void;
  getBoxMeta?: (
    box: TBox,
    nesting: GeometricNestingResult<TBox>,
  ) => {
    displayTag?: string;
    badgeLabel?: string;
    accentVariant?: "default" | "ul" | "li" | "flex" | "donor";
  };
  renderTopBadgeExtras?: (box: TBox) => React.ReactNode;
  renderToolbarActions?: (box: TBox) => React.ReactNode;
  renderToolbarExtras?: (box: TBox) => React.ReactNode;
  children?: React.ReactNode;
}

export function WireframeTracerOverlay<TBox extends TracerBoxBase>({
  isActive,
  viewportWidth,
  viewportHeight,
  boxes,
  nodes = [],
  selectedBoxId,
  currentBox,
  availableTags,
  emptyTagLabel,
  showCapturedCounts = false,
  backdropClassName = "bg-black/40 backdrop-blur-[1px] overflow-visible",
  onSelectBox,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onStartMoveBox,
  onStartResizeBox,
  onUpdateTag,
  onDeleteBox,
  getBoxMeta,
  renderTopBadgeExtras,
  renderToolbarActions,
  renderToolbarExtras,
  children,
}: WireframeTracerOverlayProps<TBox>) {
  const nesting = useMemo(
    () => computeGeometricNesting(boxes, nodes),
    [boxes, nodes],
  );

  if (!isActive) return null;

  return (
    <div
      data-tracer-surface="true"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      className={`absolute inset-0 z-40 select-none cursor-crosshair ${backdropClassName}`}
      style={{
        width: viewportWidth,
        minWidth: viewportWidth,
        height: viewportHeight,
        minHeight: viewportHeight,
      }}
    >
      {children}

      {currentBox &&
        (() => {
          const curLeft = Math.min(currentBox.startX, currentBox.curX);
          const curTop = Math.min(currentBox.startY, currentBox.curY);
          const curW = Math.abs(currentBox.curX - currentBox.startX);
          const curH = Math.abs(currentBox.curY - currentBox.startY);

          return (
            <div
              className="absolute border-2 border-dashed border-cyan-400 bg-cyan-500/15 pointer-events-none z-50"
              style={{ left: curLeft, top: curTop, width: curW, height: curH }}
            >
              {(curW >= 4 || curH >= 4) && (
                <div
                  style={{
                    position: "absolute",
                    top: curTop < 24 ? 4 : -22,
                    left: "50%",
                    transform: "translateX(-50%)",
                  }}
                  className="px-1.5 py-0.5 bg-zinc-950/90 text-cyan-300 border border-cyan-500/60 rounded text-[10px] font-mono font-medium shadow-md leading-none whitespace-nowrap"
                >
                  {Math.round(curW)}×{Math.round(curH)}px
                </div>
              )}
            </div>
          );
        })()}

      {nesting.sortedBoxes.map((box, orderIdx) => {
        const meta = getBoxMeta?.(box, nesting);
        const depth = nesting.depthByBoxId.get(box.id) ?? 0;

        return (
          <WireframeBoxItem
            key={box.id}
            box={box}
            isSelected={box.id === selectedBoxId}
            depth={depth}
            zIndex={10 + orderIdx}
            displayTag={meta?.displayTag}
            badgeLabel={meta?.badgeLabel}
            accentVariant={meta?.accentVariant}
            capturedCount={
              showCapturedCounts
                ? nesting.totalNodeCountByBoxId.get(box.id)
                : undefined
            }
            availableTags={availableTags}
            emptyTagLabel={emptyTagLabel}
            onSelect={() => onSelectBox(box.id)}
            onStartMove={onStartMoveBox}
            onStartResize={onStartResizeBox}
            onUpdateTag={onUpdateTag}
            onDelete={onDeleteBox}
            renderTopBadgeExtras={renderTopBadgeExtras}
            renderToolbarActions={renderToolbarActions}
            renderToolbarExtras={renderToolbarExtras}
          />
        );
      })}
    </div>
  );
}