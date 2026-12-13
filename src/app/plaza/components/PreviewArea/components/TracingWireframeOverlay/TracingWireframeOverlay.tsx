"use client";

import React, { useMemo } from "react";
import type { HtmlNode } from "@/types/HtmlNode";
import type {
  ListDirection,
  ListItemPreset,
  WireframeBox,
} from "@/app/plaza/components/PreviewArea/models/wireframeTreeCompiler";
import { TracingClassModal } from "./components/TracingClassModal";
import { TracingBoxItem } from "./components/TracingBoxItem";

interface TracingWireframeOverlayProps {
  isActive: boolean;
  viewportWidth: number | string;
  viewportHeight: number;
  boxes: WireframeBox[];
  donorNodeByKey: Map<string, HtmlNode>;
  selectedBoxId: string | null;
  setSelectedBoxId: (id: string | null) => void;
  currentBox: {
    startX: number;
    startY: number;
    curX: number;
    curY: number;
  } | null;
  handlePointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  handlePointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  finishDrawing: (e?: React.PointerEvent<HTMLDivElement>) => void;
  handlePointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
  onUpdateTag: (id: string, tag: string) => void;
  onUpdateListPreset: (id: string, preset: ListItemPreset) => void;
  onUpdateListDirection: (id: string, direction: ListDirection) => void;
  onToggleFlex: (id: string, e: React.MouseEvent) => void;
  onDeleteBox: (id: string, e: React.MouseEvent) => void;
  mounted: boolean;
  isClassModalOpen: boolean;
  setIsClassModalOpen: (open: boolean) => void;
  sectionClassInput: string;
  setSectionClassInput: (val: string) => void;
  isCommitting: boolean;
  onCommit: (sectionClassName: string) => void;
}

export default function TracingWireframeOverlay({
  isActive,
  viewportWidth,
  viewportHeight,
  boxes,
  donorNodeByKey,
  selectedBoxId,
  setSelectedBoxId,
  currentBox,
  handlePointerDown,
  handlePointerMove,
  finishDrawing,
  handlePointerCancel,
  onUpdateTag,
  onUpdateListPreset,
  onUpdateListDirection,
  onToggleFlex,
  onDeleteBox,
  mounted,
  isClassModalOpen,
  setIsClassModalOpen,
  sectionClassInput,
  setSectionClassInput,
  isCommitting,
  onCommit,
}: TracingWireframeOverlayProps) {
  const { boxById, ulById } = useMemo(() => {
    const bMap = new Map(boxes.map((b) => [b.id, b]));
    const uMap = new Map<string, WireframeBox>();
    for (const box of boxes) {
      const donor = box.donorKey ? donorNodeByKey.get(box.donorKey) : null;
      const effectiveTag = (box.tag || donor?.tag || "").trim().toLowerCase();
      if (effectiveTag === "ul") uMap.set(box.id, box);
    }
    return { boxById: bMap, ulById: uMap };
  }, [boxes, donorNodeByKey]);

  if (!isActive) return null;

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrawing}
      onPointerCancel={handlePointerCancel}
      className="absolute inset-0 z-40 select-none cursor-crosshair overflow-hidden bg-black/40 backdrop-blur-[1px]"
      style={{
        width: viewportWidth,
        minWidth: viewportWidth,
        height: viewportHeight,
        minHeight: viewportHeight,
      }}
    >
      <TracingClassModal
        isOpen={isClassModalOpen}
        mounted={mounted}
        sectionClassInput={sectionClassInput}
        onChangeInput={setSectionClassInput}
        isCommitting={isCommitting}
        onCommit={onCommit}
        onClose={() => setIsClassModalOpen(false)}
      />

      {currentBox &&
        (() => {
          const curLeft = Math.min(currentBox.startX, currentBox.curX);
          const curTop = Math.min(currentBox.startY, currentBox.curY);
          const curW = Math.abs(currentBox.curX - currentBox.startX);
          const curH = Math.abs(currentBox.curY - currentBox.startY);

          return (
            <div
              className="absolute border-2 border-dashed border-cyan-400 bg-cyan-500/15 pointer-events-none z-30"
              style={{ left: curLeft, top: curTop, width: curW, height: curH }}
            >
              {curW >= 4 && (
                <div
                  style={{
                    position: "absolute",
                    top: curTop < 24 ? 4 : -22,
                    left: "50%",
                    transform: "translateX(-50%)",
                    pointerEvents: "none",
                  }}
                  className="px-1.5 py-0.5 bg-zinc-950/90 text-cyan-300 border border-cyan-500/60 rounded text-[10px] font-mono font-medium shadow-md leading-none whitespace-nowrap"
                >
                  {Math.round(curW)}px
                </div>
              )}
              {curH >= 4 && (
                <div
                  style={{
                    position: "absolute",
                    left: curLeft < 44 ? 4 : -6,
                    top: "50%",
                    transform:
                      curLeft < 44
                        ? "translateY(-50%)"
                        : "translate(-100%, -50%)",
                    pointerEvents: "none",
                  }}
                  className="px-1.5 py-0.5 bg-zinc-950/90 text-cyan-300 border border-cyan-500/60 rounded text-[10px] font-mono font-medium shadow-md leading-none whitespace-nowrap"
                >
                  {Math.round(curH)}px
                </div>
              )}
            </div>
          );
        })()}

      {boxes.map((box) => {
        let parentUlBox: WireframeBox | null = null;
        let curPid = box.parentId;
        const visited = new Set<string>();
        while (curPid && !visited.has(curPid)) {
          visited.add(curPid);
          const foundUl = ulById.get(curPid);
          if (foundUl) {
            parentUlBox = foundUl;
            break;
          }
          curPid = boxById.get(curPid)?.parentId;
        }

        return (
          <TracingBoxItem
            key={box.id}
            box={box}
            isSelected={box.id === selectedBoxId}
            donor={
              box.donorKey ? (donorNodeByKey.get(box.donorKey) ?? null) : null
            }
            parentUlBox={parentUlBox}
            onSelect={() => setSelectedBoxId(box.id)}
            onUpdateTag={onUpdateTag}
            onUpdateListPreset={onUpdateListPreset}
            onUpdateListDirection={onUpdateListDirection}
            onToggleFlex={onToggleFlex}
            onDelete={onDeleteBox}
          />
        );
      })}
    </div>
  );
}
