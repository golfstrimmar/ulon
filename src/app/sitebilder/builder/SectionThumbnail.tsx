"use client";

import React, { useEffect, useRef, useState } from "react";
import type { VisualDensity } from "@/actions/generatePageArchitectureAction";
import type { ThemeMapping } from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";
import { CorporateBlockMarkup } from "../corporate/CorporateLivePreview";
import type {
  CorporateBlueprintItem,
  WorkspaceBlockType,
} from "../corporate/corporatePresets";
import {
  DEFAULT_HEADER_OPTIONS,
  type HeaderBuilderOptions,
} from "@/actions/ai/builders/header/headerTemplateBuilder";
import {
  DEFAULT_FOOTER_OPTIONS,
  type FooterBuilderOptions,
} from "@/actions/ai/builders/footer/footerTemplateBuilder";
import { BlockMiniPreview } from "./BlockMiniPreview";

interface SectionThumbnailProps {
  type: WorkspaceBlockType;
  displayMode?: string;
  layoutVariant?: string;
  headerOptions?: Partial<HeaderBuilderOptions>;
  footerOptions?: Partial<FooterBuilderOptions>;
  heroAsSlider?: boolean;
  theme: ThemeMapping;
  density?: VisualDensity;
  /** Масштаб превью (1 = полный размер). По умолчанию 0.45. */
  scale?: number;
  /** Высота контейнера-заглушки до загрузки. */
  placeholderHeight?: number;
}

export function SectionThumbnail({
  type,
  displayMode,
  layoutVariant,
  headerOptions,
  footerOptions,
  heroAsSlider,
  theme,
  density = "rich",
  scale = 0.45,
  placeholderHeight = 220,
}: SectionThumbnailProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  const mergedHeaderOptions = headerOptions
    ? ({ ...DEFAULT_HEADER_OPTIONS, ...headerOptions } as HeaderBuilderOptions)
    : undefined;

  const mergedFooterOptions = footerOptions
    ? ({ ...DEFAULT_FOOTER_OPTIONS, ...footerOptions } as FooterBuilderOptions)
    : undefined;

  const fakeBlock = {
    uid: `thumb-${String(type)}`,
    type,
    layoutVariant: layoutVariant ?? "auto",
    displayMode: displayMode ?? "default",
    sourceSection: "landing",
    ...(mergedHeaderOptions ? { headerOptions: mergedHeaderOptions } : {}),
    ...(mergedFooterOptions ? { footerOptions: mergedFooterOptions } : {}),
    ...(heroAsSlider !== undefined ? { heroAsSlider } : {}),
  } as CorporateBlueprintItem;

  return (
    <div
      ref={ref}
      style={{
        contentVisibility: "auto",
        containIntrinsicSize: `0 ${placeholderHeight}px`,
      }}
      className="pointer-events-none select-none overflow-hidden rounded-lg border border-white/10 bg-[#090d16]"
    >
      {visible ? (
        <div
          style={{
            width: `${100 / scale}%`,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          <CorporateBlockMarkup
            block={fakeBlock}
            sectionIndex={1}
            theme={theme}
            density={density}
            isMobile={false}
          />
        </div>
      ) : (
        <div style={{ height: placeholderHeight }}>
          <BlockMiniPreview type={type} />
        </div>
      )}
    </div>
  );
}