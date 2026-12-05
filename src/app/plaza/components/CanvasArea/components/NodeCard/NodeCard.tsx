"use client";

import React, { memo } from "react";
import type { HtmlNode } from "@/types/HtmlNode";
import { DropGap } from "@/app/plaza/components/CanvasArea/components/DropGap";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import { isMarkerNode } from "@/app/plaza/components/CanvasArea/models/canvasModel";
import type { NodeCardProps } from "./nodeCard.types";
import { useNodeCard } from "@/app/plaza/components/CanvasArea/components/NodeCard/useNodeCard";
import { MiniSvgPreview } from "./MiniSvgPreview";
import { getPastelTagTheme, getStateRingClass } from "./nodeCardModel";

function NodeCardComponent({
  node,
  depth,
  parentIsRow = true,
  showBeforeGap = false,
  showAfterGap = false,
}: NodeCardProps) {
  const {
    key,
    children,
    hasChildren,
    isCollapsed,
    isDragged,
    isSelected,
    isDropDonor,
    isTemplateMode,
    isRightPaneNode,
    slotNumber,
    imgSrc,
    svgTargetNode,
    borderStyle,
    bgStyle,
    shadowStyle,
    hasClass,
    classStr,
    hasText,
    handlePointerEnter,
    handlePointerLeave,
    handlePointerDown,
    handleClick,
    handleDoubleClick,
    handleToggleCollapseClick,
  } = useNodeCard({ node, depth });

  const isMarker = isMarkerNode(node);
  const isArmingMarker = useCanvasStore((s) => s.isArmingMarker);

  const isClicked = useCanvasStore((s) => s.clickedKey === key);
  const isHovered = useCanvasStore(
    (s) =>
      s.hoveredKey === key && s.clickedKey !== key && !s.selectedKeys.has(key),
  );
  const isDropInside = useCanvasStore(
    (s) => s.dropTarget?.key === key && s.dropTarget?.position === "inside",
  );
  const isFirstSlot = useCanvasStore((s) => {
    if (s.templateSlotKeys.length === 0) return false;
    const nextIdx =
      s.activeCloneSlotKeys.length > 0
        ? s.templateSlotKeys.length - s.activeCloneSlotKeys.length
        : 0;
    return s.templateSlotKeys[nextIdx] === key;
  });
  const activeCloneSlotNumber = useCanvasStore((s) => {
    if (!s.isTemplateMode || s.activeCloneSlotKeys.length === 0) return null;
    const idx = s.activeCloneSlotKeys.indexOf(key);
    if (idx === -1) return null;
    const offset = s.templateSlotKeys.length - s.activeCloneSlotKeys.length;
    return offset + idx + 1;
  });

  const hasTag = Boolean(node.tag && node.tag.trim());
  const pastelTheme = getPastelTagTheme(node.tag);
  const stateRing = getStateRingClass({
    isArmingMarker,
    isHovered,
    isTemplateMode,
    isFirstSlot,
    slotNumber,
    isDropDonor,
    isDropInside,
    isClicked,
    isSelected,
    hasChildren,
    isCollapsed,
  });

  const tooltipText = isArmingMarker
    ? "Кликните, чтобы поставить маркер после этой ноды"
    : isMarker
      ? "Маркер вставки: перетащи в нужное место и нажми любую кнопку в AsideCanvas (двойной клик удаляет)"
      : [
          isTemplateMode && slotNumber !== null ? `[Slot #${slotNumber}]` : "",
          hasTag ? `<${node.tag}>` : "<empty>",
          hasClass ? classStr : "",
          hasText ? `"${node.text}"` : "",
        ]
          .filter(Boolean)
          .join("  |  ");

  const classTokens = hasClass ? classStr.split(/\s+/).filter(Boolean) : [];

  return (
    <div
      className={`flex flex-col items-start shrink-0 transition-opacity ${
        isDragged ? "opacity-35" : "opacity-100"
      }`}
    >
      <div
        data-node-key={key}
        data-node-header="true"
        data-is-row={parentIsRow ? "true" : "false"}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        title={tooltipText}
        className={`relative flex flex-col items-start select-none group ${
          isArmingMarker
            ? "cursor-crosshair"
            : isTemplateMode
              ? "cursor-pointer"
              : "cursor-pointer active:cursor-grabbing"
        }`}
      >
        {isArmingMarker && isHovered && (
          <div className="pointer-events-none absolute -top-3.5 -right-2 z-30 px-1.5 py-0.5 rounded bg-rose-600 text-white font-mono text-[9px] font-bold shadow-lg flex items-center gap-1 animate-bounce">
            <span>📍</span>
            <span>Сюда</span>
          </div>
        )}
        {showBeforeGap && (
          <div className="absolute -left-3.5 top-1 bottom-1 w-3 flex items-center justify-center z-20 pointer-events-auto">
            <DropGap targetKey={key} position="before" orientation="vertical" />
          </div>
        )}
        {showAfterGap && (
          <div className="absolute -right-3.5 top-1 bottom-1 w-3 flex items-center justify-center z-20 pointer-events-auto">
            <DropGap targetKey={key} position="after" orientation="vertical" />
          </div>
        )}
        {isDropDonor && (
          <div className="absolute -inset-1 z-30 pointer-events-none rounded-md border-2 border-amber-400 bg-amber-500/20 flex items-center justify-center">
            <span className="px-1.5 py-0.5 rounded bg-amber-500 text-zinc-950 font-mono font-bold text-[9px] shadow">
              ⤓ Donor
            </span>
          </div>
        )}

        {isMarker ? (
          <div
            className={`relative mt-1 px-2 py-1.5 rounded border-2 border-dashed border-rose-400 bg-rose-950/55 shadow-[0_0_14px_rgba(251,113,133,0.45)] animate-pulse flex items-center gap-1.5 min-w-[82px] ${stateRing}`}
          >
            <span className="text-[11px] leading-none">📍</span>
            <span className="text-[10px] font-mono font-bold text-rose-200 tracking-wide whitespace-nowrap leading-none">
              MARKER
            </span>
          </div>
        ) : (
          <div
            className={`relative mt-1 px-1.5 py-1 rounded border ${
              hasChildren ? "border-l-[3px]" : ""
            } transition-all flex flex-col items-center gap-0.5 min-w-[46px] ${
              isClicked ? "z-10 " : ""
            }${stateRing}`}
            style={{
              backgroundColor: bgStyle,
              borderColor: borderStyle,
              boxShadow: shadowStyle,
            }}
          >
            {isTemplateMode && slotNumber !== null && (
              <span
                className={`pointer-events-none absolute -top-2 -right-1.5 z-30 min-w-[18px] h-[18px] px-1 rounded-full border font-mono text-[10px] font-bold flex items-center justify-center leading-none transition-all ${
                  isFirstSlot
                    ? "bg-amber-300 text-zinc-950 border-amber-100 shadow-[0_0_12px_rgba(252,211,77,0.95)] scale-110"
                    : "bg-amber-500 text-zinc-950 border-amber-200 shadow-[0_0_8px_rgba(245,158,11,0.75)]"
                }`}
              >
                {slotNumber}
              </span>
            )}

            {isTemplateMode &&
              slotNumber === null &&
              activeCloneSlotNumber !== null && (
                <span className="pointer-events-none absolute -top-2 -right-1.5 z-30 min-w-[18px] h-[18px] px-1 rounded-full border border-dashed border-emerald-300 bg-emerald-950 text-emerald-300 font-mono text-[9px] font-bold flex items-center justify-center leading-none shadow">
                  ⏳{activeCloneSlotNumber}
                </span>
              )}

            {isTemplateMode && isRightPaneNode && slotNumber === null && (
              <span className="pointer-events-none absolute -top-2 -right-1.5 z-30 w-4 h-4 rounded-full border border-dashed border-amber-400/60 bg-zinc-900/90 text-amber-300 font-mono text-[10px] font-bold flex items-center justify-center leading-none opacity-0 group-hover:opacity-100 transition-opacity">
                +
              </span>
            )}

            <div className="flex items-center justify-center gap-1">
              {isSelected && (
                <span className="w-3 h-3 rounded-sm bg-sky-500/30 border border-sky-400 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 12 12" className="w-2 h-2 text-sky-300">
                    <path
                      d="M2.5 6l2.5 2.5 4.5-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              )}

              <span
                className={`px-1 py-[1px] rounded text-[10px] font-mono tracking-tight border shrink-0 leading-none ${
                  hasTag
                    ? pastelTheme.badge
                    : "border-dashed border-zinc-600 bg-zinc-900/90 text-zinc-400"
                }`}
              >
                {hasTag ? node.tag : "empty"}
              </span>

              {imgSrc && (
                <div className="w-20 h-10 rounded border border-zinc-700/80 bg-zinc-950 flex items-center justify-center overflow-hidden shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imgSrc}
                    alt=""
                    className="max-w-full max-h-full object-contain pointer-events-none"
                  />
                </div>
              )}

              {svgTargetNode && (
                <div className="size-6 rounded border border-zinc-700/80 bg-zinc-950/90 p-[1px] flex items-center justify-center overflow-hidden shrink-0">
                  <MiniSvgPreview node={svgTargetNode} />
                </div>
              )}

              {hasChildren && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={handleToggleCollapseClick}
                  title={
                    isCollapsed
                      ? `Expand (${children.length})`
                      : `Collapse (${children.length})`
                  }
                  className={`px-2 h-6 cursor-pointer rounded border text-[10px] font-mono font-bold flex items-center justify-center shrink-0 transition leading-none ${
                    isCollapsed
                      ? "bg-cyan-400 text-zinc-950 border-cyan-200 shadow-[0_0_8px_rgba(34,211,238,0.65)] hover:bg-cyan-300"
                      : "bg-violet-950/90 border-violet-500/60 hover:border-violet-400 text-violet-200"
                  }`}
                >
                  {isCollapsed ? `+${children.length}` : "−"}
                </button>
              )}
            </div>

            {classTokens.length > 0 && (
              <div className="flex flex-col items-center gap-y-0.5">
                {classTokens.map((cls, i) => (
                  <span
                    key={`${cls}-${i}`}
                    className="text-[9px] font-mono text-emerald-200/90 whitespace-nowrap leading-tight"
                  >
                    {cls}
                  </span>
                ))}
              </div>
            )}

            {hasText && (
              <span className="text-[9px] text-zinc-300 truncate max-w-[130px] leading-tight font-sans">
                &quot;{node.text}&quot;
              </span>
            )}
          </div>
        )}
      </div>

      {hasChildren && !isCollapsed && (
        <div className="flex flex-col items-start">
          <div className="ml-4 w-px h-3 bg-zinc-600/80 shrink-0" />

          <div className="flex flex-row flex-nowrap items-start pl-5">
            {children.map((child: HtmlNode, idx: number) => {
              const isFirst = idx === 0;
              const isLast = idx === children.length - 1;
              const isSingle = children.length === 1;

              return (
                <div
                  key={child._key || idx}
                  className="relative flex flex-col items-start pt-3 px-1.5"
                >
                  {isSingle && (
                    <div className="pointer-events-none absolute top-0 left-[-4px] w-[27px] h-px bg-zinc-600/80" />
                  )}
                  {!isSingle && isFirst && (
                    <div className="pointer-events-none absolute top-0 left-[-4px] right-0 h-px bg-zinc-600/80" />
                  )}
                  {!isSingle && !isFirst && !isLast && (
                    <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-zinc-600/80" />
                  )}
                  {!isSingle && isLast && (
                    <div className="pointer-events-none absolute top-0 left-0 w-[23px] h-px bg-zinc-600/80" />
                  )}

                  <div className="pointer-events-none absolute top-0 left-[22px] h-3 w-px bg-zinc-600/80" />

                  <NodeCard
                    node={child}
                    depth={depth + 1}
                    parentIsRow={true}
                    showBeforeGap={true}
                    showAfterGap={true}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export const NodeCard = memo(NodeCardComponent);
export default NodeCard;
