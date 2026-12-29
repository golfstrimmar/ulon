"use client";

import React from "react";
import type {
  SectionDisplayMode,
  SectionLayoutVariant,
} from "@/actions/generateAiSiteAction";
import type { HeaderBuilderOptions } from "@/actions/ai/builders/header/headerTemplateBuilder";
import type { FooterBuilderOptions } from "@/actions/ai/builders/footer/footerTemplateBuilder";
import type { CorporateDisplayMode } from "@/actions/ai/builders/corporate/corporateTypes";
import type { ContentDisplayMode } from "@/actions/ai/builders/content/contentTypes";
import type {
  EcommerceContentBlockType,
  EcommerceDisplayMode,
} from "@/actions/ai/builders/ecommerce/ecommerceTypes";
import { renderChromeWireframe } from "../wireframes/ChromeWireframes";
import { LandingWireframePreview } from "../LandingWireframePreview";
import type { LandingBlockType } from "../aiSiteBuilderPresets";
import { isNativeContentBlockType } from "../content/contentPresets";
import { ContentWireframePreview } from "../content/ContentWireframePreview";
import { isNativeEcommerceBlockType } from "../ecommerce/ecommercePresets";
import { EcommerceWireframePreview } from "../ecommerce/EcommerceWireframePreview";
import {
  getLibraryNodeMeta,
  isLibraryNodeType,
} from "../library/libraryNodeCatalog";
import {
  isNativeCorporateBlockType,
  type WorkspaceBlockType,
} from "./corporatePresets";

interface CorporateWireframePreviewProps {
  type: WorkspaceBlockType;
  layoutVariant?: SectionLayoutVariant;
  displayMode?:
    | CorporateDisplayMode
    | ContentDisplayMode
    | EcommerceDisplayMode
    | SectionDisplayMode;
  heroAsSlider?: boolean;
  headerOptions?: HeaderBuilderOptions;
  footerOptions?: FooterBuilderOptions;
  compact?: boolean;
  active?: boolean;
}

export function CorporateWireframePreview({
  type,
  layoutVariant = "auto",
  displayMode = "default",
  heroAsSlider = false,
  headerOptions,
  footerOptions,
  compact = false,
  active = false,
}: CorporateWireframePreviewProps) {
  if (isLibraryNodeType(type)) {
    const meta = getLibraryNodeMeta(type);
    const accent = active ? "fill-indigo-400" : "fill-indigo-400/80";
    const accentSoft = active ? "fill-indigo-500/35" : "fill-indigo-500/20";
    const strokeAccent = active ? "stroke-indigo-400" : "stroke-indigo-400/70";
    const block = "fill-zinc-700/85";
    const muted = "fill-zinc-800/90";
    const line = "fill-zinc-600/80";
    const frameStroke = "stroke-zinc-700/80";

    let libShape: React.ReactNode = null;
    switch (meta?.category) {
      case "buttons":
        libShape = (
          <>
            <rect
              x="34"
              y="26"
              width="72"
              height="24"
              rx="6"
              className={`${accentSoft} ${strokeAccent}`}
              strokeWidth="1.2"
            />
            <rect x="48" y="35" width="44" height="6" rx="2" className={accent} />
          </>
        );
        break;
      case "inputs":
        libShape = (
          <>
            <rect
              x="16"
              y="24"
              width="108"
              height="28"
              rx="4"
              className={`${muted} ${strokeAccent}`}
              strokeWidth="1"
            />
            <rect x="24" y="21" width="32" height="5" rx="1.5" className={accent} />
            <rect x="24" y="36" width="66" height="4" rx="1" className={line} />
          </>
        );
        break;
      case "forms":
        libShape = (
          <>
            <rect
              x="24"
              y="10"
              width="92"
              height="56"
              rx="4"
              className={`${muted} ${frameStroke}`}
              strokeWidth="1"
            />
            <rect x="32" y="18" width="76" height="9" rx="2" className={block} />
            <rect x="32" y="31" width="76" height="9" rx="2" className={block} />
            <rect x="32" y="45" width="76" height="12" rx="2.5" className={accent} />
          </>
        );
        break;
      case "sliders":
      case "galleryes":
        libShape = (
          <>
            <circle cx="15" cy="38" r="5" className={block} />
            {[26, 56, 86].map((x, idx) => (
              <rect
                key={x}
                x={x}
                y="16"
                width="26"
                height="44"
                rx="3"
                className={idx === 1 ? `${accentSoft} ${strokeAccent}` : muted}
                strokeWidth="1"
              />
            ))}
            <circle cx="125" cy="38" r="5" className={accent} />
          </>
        );
        break;
      case "cards":
        libShape = (
          <>
            <rect
              x="34"
              y="10"
              width="72"
              height="56"
              rx="4"
              className={`${muted} ${frameStroke}`}
              strokeWidth="1"
            />
            <rect x="39" y="15" width="62" height="24" rx="2" className={accentSoft} />
            <rect x="39" y="44" width="44" height="4" rx="1" className={line} />
            <rect x="39" y="52" width="52" height="3.5" rx="1" className={block} />
          </>
        );
        break;
      default:
        libShape = (
          <>
            <rect
              x="14"
              y="14"
              width="112"
              height="48"
              rx="4"
              className={`${muted} ${frameStroke}`}
              strokeWidth="1"
            />
            <rect x="22" y="22" width="42" height="5" rx="1.5" className={accent} />
            <rect x="22" y="32" width="92" height="4" rx="1" className={line} />
            <rect x="22" y="40" width="76" height="4" rx="1" className={block} />
            <rect x="22" y="48" width="48" height="4" rx="1" className={block} />
          </>
        );
        break;
    }

    return (
      <svg
        viewBox="0 0 140 76"
        aria-hidden="true"
        className={
          compact
            ? "w-28 h-16 shrink-0 rounded bg-zinc-950/90 border border-zinc-800"
            : "w-full aspect-[140/76] min-h-[120px] rounded-md bg-zinc-950/90 border border-zinc-800/80"
        }
      >
        {libShape}
      </svg>
    );
  }

  if (isNativeEcommerceBlockType(type)) {
    return (
      <EcommerceWireframePreview
        type={type as EcommerceContentBlockType}
        layoutVariant={layoutVariant}
        displayMode={displayMode as EcommerceDisplayMode}
        headerOptions={headerOptions}
        footerOptions={footerOptions}
        compact={compact}
        active={active}
      />
    );
  }

  if (isNativeContentBlockType(type)) {
    return (
      <ContentWireframePreview
        type={type}
        layoutVariant={layoutVariant}
        displayMode={displayMode as ContentDisplayMode}
        headerOptions={headerOptions}
        footerOptions={footerOptions}
        compact={compact}
        active={active}
      />
    );
  }

  if (!isNativeCorporateBlockType(type)) {
    return (
      <LandingWireframePreview
        type={type as LandingBlockType}
        layoutVariant={layoutVariant}
        displayMode={displayMode as SectionDisplayMode}
        heroAsSlider={heroAsSlider}
        headerOptions={headerOptions}
        footerOptions={footerOptions}
        compact={compact}
        active={active}
      />
    );
  }

  const accent = active ? "fill-indigo-400" : "fill-indigo-400/80";
  const accentSoft = active ? "fill-indigo-500/35" : "fill-indigo-500/20";
  const strokeAccent = active ? "stroke-indigo-400" : "stroke-indigo-400/70";
  const block = "fill-zinc-700/85";
  const muted = "fill-zinc-800/90";
  const line = "fill-zinc-600/80";
  const frameStroke = "stroke-zinc-700/80";

  let shape: React.ReactNode = null;

  if (type === "header" || type === "footer") {
    shape = renderChromeWireframe({
      type,
      layoutVariant,
      displayMode: "default",
      heroAsSlider: false,
      headerOptions,
      footerOptions,
      accent,
      accentSoft,
      strokeAccent,
      block,
      muted,
      line,
      frameStroke,
    });
  } else if (type === "corp-hero") {
    const isStatement =
      displayMode === "agency-statement" || layoutVariant === "centered";
    shape = isStatement ? (
      <>
        <line
          x1="12"
          y1="14"
          x2="128"
          y2="14"
          className={frameStroke}
          strokeWidth="0.9"
        />
        <rect x="48" y="8" width="44" height="3.5" className={accent} />
        <rect x="20" y="20" width="100" height="8" className={line} />
        <rect x="34" y="31" width="72" height="3.5" className={block} />
        <rect x="42" y="39" width="26" height="7" className={accent} />
        <rect x="72" y="39" width="26" height="7" className={block} />
        <rect
          x="22"
          y="52"
          width="96"
          height="14"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
      </>
    ) : (
      <>
        <line
          x1="10"
          y1="16"
          x2="66"
          y2="16"
          className={frameStroke}
          strokeWidth="0.8"
        />
        <rect x="10" y="10" width="22" height="3" className={accent} />
        <rect x="44" y="10" width="22" height="3" className={block} />
        <rect x="10" y="21" width="54" height="7" className={line} />
        <rect x="10" y="31" width="46" height="3.5" className={block} />
        <rect x="10" y="39" width="24" height="7" className={accent} />
        <rect
          x="10"
          y="52"
          width="54"
          height="12"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.8"
        />
        <line
          x1="70"
          y1="10"
          x2="70"
          y2="66"
          className={frameStroke}
          strokeWidth="0.9"
        />
        <rect
          x="76"
          y="10"
          width="54"
          height="54"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        <rect x="76" y="10" width="54" height="2.5" className={accent} />
        <rect x="82" y="18" width="42" height="24" className={accentSoft} />
        <rect x="82" y="46" width="32" height="4" className={line} />
        <rect x="82" y="54" width="20" height="3.5" className={accent} />
      </>
    );
  } else if (type === "about-mission") {
    shape =
      displayMode === "company-timeline" ? (
        <>
          {[12, 31, 50].map((y, idx) => (
            <g key={y}>
              <line
                x1="10"
                y1={y}
                x2="130"
                y2={y}
                className={frameStroke}
                strokeWidth="0.8"
              />
              <rect
                x="12"
                y={y + 5}
                width="18"
                height="4.5"
                className={idx === 0 ? accent : block}
              />
              <rect x="38" y={y + 5} width="46" height="4" className={line} />
              <rect x="38" y={y + 11} width="76" height="3" className={block} />
            </g>
          ))}
        </>
      ) : (
        <>
          <rect x="10" y="10" width="120" height="2" className={accent} />
          <rect x="10" y="16" width="96" height="5" className={line} />
          <rect x="10" y="24" width="70" height="3.5" className={block} />
          <rect
            x="10"
            y="34"
            width="120"
            height="32"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <line
            x1="70"
            y1="34"
            x2="70"
            y2="66"
            className={frameStroke}
            strokeWidth="0.9"
          />
          <line
            x1="10"
            y1="50"
            x2="130"
            y2="50"
            className={frameStroke}
            strokeWidth="0.9"
          />
          <rect x="16" y="39" width="12" height="3" className={accent} />
          <rect x="76" y="39" width="12" height="3" className={accent} />
          <rect x="16" y="55" width="12" height="3" className={accent} />
          <rect x="76" y="55" width="12" height="3" className={accent} />
        </>
      );
  } else if (type === "portfolio-showcase") {
    shape =
      displayMode === "featured-spotlight" ? (
        <>
          <rect
            x="10"
            y="10"
            width="120"
            height="32"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect x="10" y="10" width="120" height="2.5" className={accent} />
          <rect x="14" y="16" width="54" height="22" className={accentSoft} />
          <rect x="74" y="17" width="44" height="4" className={line} />
          <rect x="74" y="25" width="32" height="3" className={block} />
          <rect x="74" y="32" width="24" height="5" className={accent} />
          <rect
            x="10"
            y="46"
            width="120"
            height="20"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <line
            x1="50"
            y1="46"
            x2="50"
            y2="66"
            className={frameStroke}
            strokeWidth="0.9"
          />
          <line
            x1="90"
            y1="46"
            x2="90"
            y2="66"
            className={frameStroke}
            strokeWidth="0.9"
          />
        </>
      ) : (
        <>
          {[12, 39].map((y, idx) => (
            <g key={y}>
              <line
                x1="10"
                y1={y}
                x2="130"
                y2={y}
                className={frameStroke}
                strokeWidth="0.9"
              />
              <rect
                x="10"
                y={y + 6}
                width="10"
                height="6"
                className={idx === 0 ? accent : line}
              />
              <rect x="26" y={y + 6} width="46" height="4.5" className={line} />
              <rect x="26" y={y + 13} width="36" height="3" className={block} />
              <rect
                x="26"
                y={y + 19}
                width="20"
                height="4"
                className={accentSoft}
              />
              <rect
                x="84"
                y={y + 5}
                width="46"
                height="18"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.8"
              />
            </g>
          ))}
          <line
            x1="10"
            y1="66"
            x2="130"
            y2="66"
            className={frameStroke}
            strokeWidth="0.9"
          />
        </>
      );
  } else if (type === "client-impact") {
    shape = (
      <>
        <rect
          x="10"
          y="12"
          width="120"
          height="52"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        <line
          x1="50"
          y1="12"
          x2="50"
          y2="64"
          className={frameStroke}
          strokeWidth="0.9"
        />
        <line
          x1="90"
          y1="12"
          x2="90"
          y2="64"
          className={frameStroke}
          strokeWidth="0.9"
        />
        <line
          x1="10"
          y1="38"
          x2="130"
          y2="38"
          className={frameStroke}
          strokeWidth="0.9"
        />
        {[15, 55, 95].map((x) =>
          [18, 44].map((y) => (
            <g key={`${x}-${y}`}>
              <rect x={x} y={y} width="7" height="7" className={accentSoft} />
              <rect
                x={x + 12}
                y={y + 1.5}
                width="16"
                height="4"
                className={accent}
              />
              <rect x={x} y={y + 11} width="26" height="3" className={line} />
            </g>
          )),
        )}
      </>
    );
  } else if (type === "practice-areas") {
    shape =
      displayMode === "engagement-rows" ? (
        <>
          {[14, 32, 50].map((y) => (
            <g key={y}>
              <line
                x1="10"
                y1={y}
                x2="130"
                y2={y}
                className={frameStroke}
                strokeWidth="0.9"
              />
              <rect x="12" y={y + 6} width="14" height="4" className={accent} />
              <rect x="34" y={y + 6} width="54" height="4" className={line} />
              <rect
                x="104"
                y={y + 5}
                width="22"
                height="6"
                className={accentSoft}
              />
            </g>
          ))}
        </>
      ) : (
        <>
          <rect
            x="10"
            y="12"
            width="120"
            height="52"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <line
            x1="50"
            y1="12"
            x2="50"
            y2="64"
            className={frameStroke}
            strokeWidth="0.9"
          />
          <line
            x1="90"
            y1="12"
            x2="90"
            y2="64"
            className={frameStroke}
            strokeWidth="0.9"
          />
          {[15, 55, 95].map((x) => (
            <g key={x}>
              <rect x={x} y="18" width="16" height="3.5" className={accent} />
              <rect x={x} y="26" width="28" height="4.5" className={line} />
              <rect x={x} y="36" width="24" height="2.5" className={block} />
              <rect x={x} y="41" width="20" height="2.5" className={block} />
              <rect x={x} y="51" width="24" height="6" className={accentSoft} />
            </g>
          ))}
        </>
      );
  } else if (type === "leadership") {
    shape = (
      <>
        <rect
          x="10"
          y="10"
          width="120"
          height="56"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        <line
          x1="50"
          y1="10"
          x2="50"
          y2="66"
          className={frameStroke}
          strokeWidth="0.9"
        />
        <line
          x1="90"
          y1="10"
          x2="90"
          y2="66"
          className={frameStroke}
          strokeWidth="0.9"
        />
        {[10, 50, 90].map((x) => (
          <g key={x}>
            <rect
              x={x + 4}
              y="14"
              width="32"
              height="24"
              className={accentSoft}
            />
            <circle cx={x + 20} cy="25" r="5" className={accent} />
            <rect x={x + 5} y="43" width="24" height="4" className={line} />
            <rect x={x + 5} y="50" width="18" height="3" className={accent} />
          </g>
        ))}
      </>
    );
  } else if (type === "awards-press") {
    shape = (
      <>
        <rect
          x="10"
          y="16"
          width="120"
          height="44"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        {[40, 70, 100].map((x) => (
          <line
            key={x}
            x1={x}
            y1="16"
            x2={x}
            y2="60"
            className={frameStroke}
            strokeWidth="0.9"
          />
        ))}
        {[14, 44, 74, 104].map((x) => (
          <g key={x}>
            <rect x={x} y="22" width="14" height="3.5" className={accent} />
            <rect x={x} y="31" width="20" height="4" className={line} />
            <rect x={x} y="39" width="18" height="3" className={block} />
          </g>
        ))}
      </>
    );
  } else if (type === "careers-culture") {
    shape = (
      <>
        <rect x="12" y="10" width="18" height="6" className={accent} />
        <rect x="33" y="10" width="22" height="6" className={block} />
        <rect x="58" y="10" width="24" height="6" className={block} />
        {[22, 37, 52].map((y) => (
          <g key={y}>
            <line
              x1="12"
              y1={y}
              x2="128"
              y2={y}
              className={frameStroke}
              strokeWidth="0.8"
            />
            <rect x="12" y={y + 5} width="48" height="4" className={line} />
            <rect
              x="66"
              y={y + 5}
              width="24"
              height="3.5"
              className={accentSoft}
            />
            <rect
              x="106"
              y={y + 4}
              width="22"
              height="6"
              className={`${muted} ${strokeAccent}`}
              strokeWidth="0.8"
            />
          </g>
        ))}
      </>
    );
  } else {
    shape = (
      <>
        <rect x="10" y="12" width="18" height="6" className={accent} />
        <rect x="30" y="12" width="18" height="6" className={block} />
        <rect x="50" y="12" width="18" height="6" className={block} />
        <rect
          x="10"
          y="22"
          width="58"
          height="42"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        <rect x="16" y="29" width="32" height="4.5" className={line} />
        <rect x="16" y="38" width="44" height="3" className={block} />
        <rect x="16" y="45" width="36" height="3" className={accent} />
        <rect
          x="74"
          y="12"
          width="56"
          height="52"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        <rect x="74" y="12" width="56" height="2.5" className={accent} />
        <rect x="80" y="19" width="44" height="7" className={block} />
        <rect x="80" y="29" width="44" height="7" className={block} />
        <rect x="80" y="39" width="44" height="10" className={block} />
        <rect x="80" y="53" width="44" height="7" className={accent} />
      </>
    );
  }

  return (
    <svg
      viewBox="0 0 140 76"
      aria-hidden="true"
      className={
        compact
          ? "w-28 h-16 shrink-0 rounded bg-zinc-950/90 border border-zinc-800"
          : "w-full aspect-[140/76] min-h-[120px] rounded-md bg-zinc-950/90 border border-zinc-800/80"
      }
    >
      {shape}
    </svg>
  );
}