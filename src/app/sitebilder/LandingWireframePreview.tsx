"use client";

import React from "react";
import type {
  SectionDisplayMode,
  SectionLayoutVariant,
} from "@/actions/generateAiSiteAction";
import type { HeaderBuilderOptions } from "@/actions/ai/builders/header/headerTemplateBuilder";
import type { FooterBuilderOptions } from "@/actions/ai/builders/footer/footerTemplateBuilder";
import type { LandingBlockType } from "./aiSiteBuilderPresets";
import type { WireframeRenderProps } from "./wireframes/wireframeTypes";
import { renderChromeWireframe } from "./wireframes/ChromeWireframes";
import { renderCoreWireframe } from "./wireframes/CoreWireframes";
import { renderShowcaseWireframe } from "./wireframes/ShowcaseWireframes";
import { renderConversionWireframe } from "./wireframes/ConversionWireframes";

interface LandingWireframePreviewProps {
  type: LandingBlockType;
  layoutVariant?: SectionLayoutVariant;
  displayMode?: SectionDisplayMode;
  heroAsSlider?: boolean;
  headerOptions?: HeaderBuilderOptions;
  footerOptions?: FooterBuilderOptions;
  compact?: boolean;
  active?: boolean;
}

export function LandingWireframePreview({
  type,
  layoutVariant = "auto",
  displayMode = "default",
  heroAsSlider = false,
  headerOptions,
  footerOptions,
  compact = false,
  active = false,
}: LandingWireframePreviewProps) {
  const renderProps: WireframeRenderProps = {
    type,
    layoutVariant,
    displayMode,
    heroAsSlider,
    headerOptions,
    footerOptions,
    accent: active ? "fill-indigo-400" : "fill-indigo-400/80",
    accentSoft: active ? "fill-indigo-500/35" : "fill-indigo-500/20",
    strokeAccent: active ? "stroke-indigo-400" : "stroke-indigo-400/70",
    block: "fill-zinc-700/85",
    muted: "fill-zinc-800/90",
    line: "fill-zinc-600/80",
    frameStroke: "stroke-zinc-700/80",
  };

  const shape =
    renderChromeWireframe(renderProps) ??
    renderCoreWireframe(renderProps) ??
    renderShowcaseWireframe(renderProps) ??
    renderConversionWireframe(renderProps);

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
