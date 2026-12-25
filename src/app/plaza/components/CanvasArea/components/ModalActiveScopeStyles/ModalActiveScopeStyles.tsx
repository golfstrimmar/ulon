"use client";

import React, { useState, useCallback } from "react";
import { createPortal } from "react-dom";
import type { ModalActiveScopeStylesProps } from "./types/modalActiveScopeStyles.types";
import { useFloatingModalWindow } from "@/app/plaza/components/CanvasArea/hooks/useFloatingModalWindow";
import { useModalActiveScopeStylesController } from "./controllers/useModalActiveScopeStylesController";
import { DisplayControl } from "./components/DisplayControl";
import { UnifiedBoxControl } from "./components/UnifiedBoxControl";
import { ColorControl } from "./components/ColorControl";
import { BorderControl } from "./components/BorderControl";
import { ShadowControl } from "./components/ShadowControl";
import { TypographyControl } from "./components/TypographyControl";
import { PositionControl } from "./components/PositionControl";
import { TransformControl } from "./components/TransformControl";
import { BackgroundMediaControl } from "./components/BackgroundMediaControl";
import { MotionControl } from "./components/MotionControl";
import { PresetsList } from "./components/PresetsList";

type SectionId =
  | "display"
  | "box"
  | "colors"
  | "motion"
  | "border"
  | "shadow"
  | "typography"
  | "position"
  | "transform"
  | "presets";

interface CollapsibleSectionProps {
  title: string;
  isExpanded: boolean;
  isActive?: boolean;
  hideInnerTitle?: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

function CollapsibleSection({
  title,
  isExpanded,
  isActive = false,
  hideInnerTitle = true,
  onToggle,
  children,
}: CollapsibleSectionProps) {
  return (
    <div className="bg-zinc-950/80 border border-zinc-800 rounded-md p-2 flex flex-col gap-2 shadow-inner select-none shrink-0">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-1.5 text-[12px] font-mono text-indigo-300 font-semibold tracking-wider cursor-pointer hover:text-indigo-200"
      >
        <span className="flex items-center gap-1.5">
          <span>{title}</span>
          <span className="text-[10px] text-zinc-500">
            {isExpanded ? "▾" : "▸"}
          </span>
          {isActive && (
            <span className="px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-[9px]">
              active
            </span>
          )}
        </span>
      </button>

      {isExpanded && (
        <div
          className={`pt-1.5 border-t border-zinc-900 [&>div]:!border-0 [&>div]:!bg-transparent [&>div]:!p-0 [&>div]:!shadow-none ${
            hideInnerTitle
              ? "[&>div>div:first-of-type>span:first-child]:hidden [&>div>div:first-of-type>div:first-child>span:first-child]:hidden"
              : ""
          }`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export default function ModalActiveScopeStyles({
  isOpen,
  currentClass,
  activeScope = "base",
  currentScssText = "",
  onApplySnippet,
  onClose,
  onSelectScope,
}: ModalActiveScopeStylesProps) {
  const {
    headerInfo,
    effectiveScssText,
    handleScopedApplySnippet,
    handleBackToBase,
    handleClose,
  } = useModalActiveScopeStylesController({
    currentClass,
    activeScope,
    currentScssText,
    onApplySnippet,
    onClose,
    onSelectScope,
  });

  const [expandedMap, setExpandedMap] = useState<
    Partial<Record<SectionId, boolean>>
  >({
    box: true,
  });

  const toggleSection = useCallback((id: SectionId) => {
    setExpandedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const isModalVisible = Boolean(isOpen && currentClass);

  const {
    windowRef,
    mounted,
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
  } = useFloatingModalWindow({
    isOpen: isModalVisible,
    storageKey: "plaza-floating-modal-active-scope-styles",
    minWidth: 320,
    minHeight: 260,
    getDefaultBounds: (vw, vh) => {
      const w = Math.min(420, vw - 24);
      const h = Math.min(580, vh - 80);
      return {
        pos: {
          x: 16,
          y: Math.max(56, vh - h - 16),
        },
        size: { w, h },
      };
    },
  });

  if (!isModalVisible || !mounted) return null;

  const hasDisplay =
    /(?:^|\s|;)(?:display|flex|flex-direction|flex-wrap|justify-content|align-items|grid-template-[a-z-]+)\s*:/i.test(
      effectiveScssText,
    );
  const hasBox =
    /(?:^|\s|;)(?:margin|padding|gap|row-gap|column-gap|border-radius|width|height|opacity)(?:-[a-z]+)?\s*:/i.test(
      effectiveScssText,
    );
  const hasColors =
    /(?:^|\s|;)(?:color|background(?:-color)?|backdrop-filter|-webkit-backdrop-filter|filter|scale)\s*:/i.test(
      effectiveScssText,
    );
  const hasBorder =
    /(?:^|\s|;)border(?:-(?:top|right|bottom|left|width|style|color))?\s*:/i.test(
      effectiveScssText,
    );
  const hasShadow = /(?:^|\s|;)box-shadow\s*:/i.test(effectiveScssText);
  const hasTypography =
    /(?:^|\s|;)(?:font-(?:size|weight|family)|line-height|letter-spacing)\s*:/i.test(
      effectiveScssText,
    );
  const hasPosition =
    /(?:^|\s|;)(?:position|top|left|bottom|right|z-index)\s*:/i.test(
      effectiveScssText,
    );
  const hasTransform = /(?:^|\s|;)transform\s*:/i.test(effectiveScssText);

  return createPortal(
    <div
      ref={windowRef}
      onPointerDown={(e) => {
        e.stopPropagation();
        bringToFront();
      }}
      style={{
        left: 0,
        top: 0,
        width: `${size.w}px`,
        height: `${size.h}px`,
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
        zIndex,
      }}
      className="fixed bg-zinc-900/95 border border-zinc-700 rounded-lg shadow-2xl p-2.5 flex flex-col gap-2.5 backdrop-blur-md select-none overflow-hidden will-change-transform"
    >
      {/* Шапка модалки */}
      <div
        onPointerDown={handleDragStart}
        onPointerMove={handleDragMove}
        onPointerUp={handleDragEnd}
        onPointerCancel={handleDragEnd}
        className="flex items-center justify-between pb-1.5 border-b border-zinc-800 cursor-grab active:cursor-grabbing touch-none shrink-0"
      >
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-mono text-zinc-400 tracking-wider font-semibold flex gap-2">
              {headerInfo.type === "base" ? (
                <code className="text-emerald-400 font-bold">
                  .{headerInfo.currentClass}
                </code>
              ) : headerInfo.type === "media" ? (
                <span className="font-mono text-sky-400 font-bold flex items-center gap-1.5 flex-wrap">
                  <code>.{headerInfo.currentClass}</code>
                  <span className="text-sky-300 bg-sky-950/80 border border-sky-600/70 px-1.5 py-0.5 rounded text-[10px] flex items-center gap-1">
                    {headerInfo.mediaName && (
                      <span className="font-bold text-sky-400">
                        {headerInfo.mediaName}
                      </span>
                    )}
                    <span className="font-semibold text-white">
                      {headerInfo.mediaSegment}
                    </span>
                    <span className="text-[9px] text-zinc-400 opacity-80 font-mono ml-1">
                      {headerInfo.scope}
                    </span>
                  </span>
                </span>
              ) : (
                <span className="font-mono text-amber-400 font-bold">
                  .{headerInfo.currentClass}{" "}
                  <span className="text-amber-300 bg-amber-950/80 border border-amber-600/70 px-1 py-0.5 rounded text-[10px]">
                    {headerInfo.scope}
                  </span>
                </span>
              )}
            </span>
          </div>
          {headerInfo.type !== "base" && (
            <button
              type="button"
              onClick={handleBackToBase}
              className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-zinc-700 cursor-pointer transition mt-0.5"
              title="Switch to editing base class"
            >
              ← Base
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleClose}
          className="text-zinc-500 hover:text-white text-xs cursor-pointer p-0.5"
        >
          ✕
        </button>
      </div>

      {/* Контейнер с подкомпонентами стилей */}
      <div className="overflow-y-auto custom-scrollbar flex flex-col gap-1.5 pr-0.5">
        <CollapsibleSection
          title="Spacing & Size"
          isExpanded={Boolean(expandedMap.box)}
          isActive={hasBox}
          hideInnerTitle={false}
          onToggle={() => toggleSection("box")}
        >
          <UnifiedBoxControl
            currentClass={currentClass}
            currentScssText={effectiveScssText}
            onApplySnippet={handleScopedApplySnippet}
          />
        </CollapsibleSection>

        <CollapsibleSection
          title="Display"
          isExpanded={Boolean(expandedMap.display)}
          isActive={hasDisplay}
          onToggle={() => toggleSection("display")}
        >
          <DisplayControl
            currentClass={currentClass}
            currentScssText={effectiveScssText}
            onApplySnippet={handleScopedApplySnippet}
          />
        </CollapsibleSection>

        <CollapsibleSection
          title="Colors & Blur"
          isExpanded={Boolean(expandedMap.colors)}
          isActive={hasColors}
          onToggle={() => toggleSection("colors")}
        >
          <ColorControl
            currentClass={currentClass}
            currentScssText={effectiveScssText}
            onApplySnippet={handleScopedApplySnippet}
          />
        </CollapsibleSection>

        <BackgroundMediaControl />

        <CollapsibleSection
          title="Motion"
          isExpanded={Boolean(expandedMap.motion)}
          onToggle={() => toggleSection("motion")}
        >
          <MotionControl onApplySnippet={handleScopedApplySnippet} />
        </CollapsibleSection>

        <CollapsibleSection
          title="Border"
          isExpanded={Boolean(expandedMap.border)}
          isActive={hasBorder}
          onToggle={() => toggleSection("border")}
        >
          <BorderControl
            currentClass={currentClass}
            currentScssText={effectiveScssText}
            onApplySnippet={handleScopedApplySnippet}
          />
        </CollapsibleSection>

        <CollapsibleSection
          title="Shadow"
          isExpanded={Boolean(expandedMap.shadow)}
          isActive={hasShadow}
          onToggle={() => toggleSection("shadow")}
        >
          <ShadowControl
            currentClass={currentClass}
            currentScssText={effectiveScssText}
            onApplySnippet={handleScopedApplySnippet}
          />
        </CollapsibleSection>

        <CollapsibleSection
          title="Typography"
          isExpanded={Boolean(expandedMap.typography)}
          isActive={hasTypography}
          onToggle={() => toggleSection("typography")}
        >
          <TypographyControl
            currentClass={currentClass}
            currentScssText={effectiveScssText}
            onApplySnippet={handleScopedApplySnippet}
          />
        </CollapsibleSection>

        <CollapsibleSection
          title="Position"
          isExpanded={Boolean(expandedMap.position)}
          isActive={hasPosition}
          onToggle={() => toggleSection("position")}
        >
          <PositionControl
            currentClass={currentClass}
            currentScssText={effectiveScssText}
            onApplySnippet={handleScopedApplySnippet}
          />
        </CollapsibleSection>

        <CollapsibleSection
          title="Transform"
          isExpanded={Boolean(expandedMap.transform)}
          isActive={hasTransform}
          onToggle={() => toggleSection("transform")}
        >
          <TransformControl
            currentClass={currentClass}
            currentScssText={effectiveScssText}
            onApplySnippet={handleScopedApplySnippet}
          />
        </CollapsibleSection>

        <CollapsibleSection
          title="Presets"
          isExpanded={Boolean(expandedMap.presets)}
          hideInnerTitle={false}
          onToggle={() => toggleSection("presets")}
        >
          <PresetsList onApplySnippet={handleScopedApplySnippet} />
        </CollapsibleSection>
      </div>

      {/* Ручка изменения размера */}
      <div
        onPointerDown={handleResizeStart}
        onPointerMove={handleResizeMove}
        onPointerUp={handleResizeEnd}
        onPointerCancel={handleResizeEnd}
        title="Resize Styles window"
        className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize touch-none flex items-end justify-end p-0.5 text-zinc-500 hover:text-indigo-400"
      >
        <span className="text-[10px] leading-none">◢</span>
      </div>
    </div>,
    document.body,
  );
}
