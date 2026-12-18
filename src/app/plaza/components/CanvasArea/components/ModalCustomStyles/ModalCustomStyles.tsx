"use client";

import React, { useState, useCallback } from "react";
import ModalActiveScopeStyles from "../ModalActiveScopeStyles";
import { extractExistingPseudoSelectors } from "./constants/pseudoLibrary";
import {
  QUICK_BREAKPOINTS,
  extractExistingMediaQueries,
  normalizeMediaQuery,
  getSegmentDisplay,
} from "./constants/breakpointLibrary";
import { usePortalDropdown } from "./hooks/usePortalDropdown";
import { PseudoDropdown } from "./components/PseudoDropdown";
import { MediaDropdown } from "./components/MediaDropdown";
import { useBreakpoint } from "@/app/plaza/components/PreviewArea/hooks/useBreakpoint";

interface ModalCustomStylesProps {
  currentClass: string | null;
  currentScssText?: string;
  activeScope?: string;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onScopeChange?: (scope: string) => void;
  onApplySnippet: (snippetCss: string) => void;
}

const QUICK_PSEUDOS = [
  "&:before",
  "&:after",
  "&:hover",
  "&:active",
  "&:focus",
  "&:first-child",
  "&:last-child",
  "&:nth-child(2)",
];

export default function ModalCustomStyles({
  currentClass,
  currentScssText = "",
  activeScope: externalScope,
  isOpen: externalIsOpen,
  onOpenChange,
  onScopeChange,
  onApplySnippet,
}: ModalCustomStylesProps) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen;

  const setIsOpen = useCallback(
    (openOrFn: boolean | ((prev: boolean) => boolean)) => {
      const nextOpen =
        typeof openOrFn === "function" ? openOrFn(isOpen) : openOrFn;
      setInternalIsOpen(nextOpen);
      if (onOpenChange) onOpenChange(nextOpen);
    },
    [isOpen, onOpenChange],
  );

  const [internalScope, setInternalScope] = useState<string>("base");
  const activeScope = externalScope ?? internalScope;
  const { workingPreviewWidth } = useBreakpoint();

  const pseudoDropdown = usePortalDropdown(260, 380);
  const bpDropdown = usePortalDropdown(290, 420);

  const togglePseudoDropdown = useCallback(() => {
    if (pseudoDropdown.isOpen) {
      pseudoDropdown.close();
    } else {
      bpDropdown.close();
      pseudoDropdown.open();
    }
  }, [pseudoDropdown, bpDropdown]);

  const toggleBpDropdown = useCallback(() => {
    if (bpDropdown.isOpen) {
      bpDropdown.close();
    } else {
      pseudoDropdown.close();
      bpDropdown.open();
    }
  }, [pseudoDropdown, bpDropdown]);

  const handleSelectScope = (scope: string) => {
    const normalizedScope = scope.startsWith("@media")
      ? normalizeMediaQuery(scope)
      : scope;

    if (normalizedScope.startsWith("@media")) {
      const existingMediaQueries = extractExistingMediaQueries(currentScssText);
      const alreadyExists = existingMediaQueries.some(
        (q) => normalizeMediaQuery(q) === normalizedScope,
      );
      if (!alreadyExists) {
        onApplySnippet(`${normalizedScope} {\n  \n}`);
      }
    }

    setInternalScope(normalizedScope);
    if (onScopeChange) onScopeChange(normalizedScope);
    setIsOpen(true);
    pseudoDropdown.close();
    bpDropdown.close();
  };

  if (!currentClass) return null;

  const presentPseudos = extractExistingPseudoSelectors(currentScssText);
  const presentMediaQueries = extractExistingMediaQueries(currentScssText);

  return (
    <div className="relative flex items-center gap-1.5 flex-wrap">
      {/* ── PSEUDO-ELEMENTS ── */}
      <div className="flex items-center gap-1 flex-wrap">
        {presentPseudos.map((pseudo) => {
            const isCurrentActive = isOpen && activeScope === pseudo;
            return (
              <button
                key={pseudo}
                type="button"
                onClick={() => handleSelectScope(pseudo)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition cursor-pointer flex items-center gap-1 ${
                  isCurrentActive
                    ? "bg-amber-600 border-amber-400 text-white font-bold shadow"
                    : "bg-zinc-900 border-amber-700/80 text-amber-300 hover:bg-zinc-800"
                }`}
              >
                <span>{pseudo}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              </button>
            );
          })}

        <div className="relative inline-block">
          <button
            ref={pseudoDropdown.buttonRef}
            type="button"
            onClick={togglePseudoDropdown}
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition cursor-pointer flex items-center gap-1 ${
              pseudoDropdown.isOpen
                ? "bg-amber-600 border-amber-400 text-white font-bold"
                : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-amber-300 hover:bg-zinc-800"
            }`}
            title="Choose another pseudo-element or pseudo-class"
          >
            <span>▾ Pseudo</span>
          </button>

          <PseudoDropdown
            isOpen={pseudoDropdown.isOpen}
            coords={pseudoDropdown.coords}
            contentRef={pseudoDropdown.contentRef}
            isModalOpen={isOpen}
            activeScope={activeScope}
            presentPseudos={presentPseudos}
            onSelectScope={handleSelectScope}
          />
        </div>
      </div>

      {/* ── BREAKPOINTS / MEDIA QUERIES ── */}
      <div className="flex items-center gap-1 flex-wrap">
        {presentMediaQueries.map((query) => {
            const isCurrentActive =
              isOpen &&
              normalizeMediaQuery(activeScope) === normalizeMediaQuery(query);
            const seg = getSegmentDisplay(query);
            return (
              <button
                key={query}
                type="button"
                onClick={() => handleSelectScope(query)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition cursor-pointer flex items-center gap-1 max-w-[140px] truncate ${
                  isCurrentActive
                    ? "bg-sky-600 border-sky-400 text-white font-bold shadow"
                    : "bg-zinc-900 border-sky-600/80 text-sky-300 hover:bg-zinc-800"
                }`}
                title={query}
              >
                <span className="truncate font-bold">
                  {seg.name ? `${seg.name} ${seg.segment}` : seg.segment}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
              </button>
            );
          })}

        <div className="relative inline-block">
          <button
            ref={bpDropdown.buttonRef}
            type="button"
            onClick={toggleBpDropdown}
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition cursor-pointer flex items-center gap-1 ${
              bpDropdown.isOpen
                ? "bg-sky-600 border-sky-400 text-white font-bold"
                : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-sky-300 hover:bg-zinc-800"
            }`}
            title="Choose a media query or set up a custom segment"
          >
            <span>▾ Media</span>
          </button>

          <MediaDropdown
            isOpen={bpDropdown.isOpen}
            coords={bpDropdown.coords}
            contentRef={bpDropdown.contentRef}
            isModalOpen={isOpen}
            activeScope={activeScope}
            presentMediaQueries={presentMediaQueries}
            workingPreviewWidth={workingPreviewWidth}
            onSelectScope={handleSelectScope}
          />
        </div>
      </div>

      {/* ── STYLE CUSTOMIZATION MODAL ── */}
      <ModalActiveScopeStyles
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        currentClass={currentClass}
        activeScope={activeScope}
        currentScssText={currentScssText}
        onApplySnippet={onApplySnippet}
        onSelectScope={handleSelectScope}
      />
    </div>
  );
}
