"use client";

import React from "react";
import type { SectionLayoutVariant } from "@/actions/generateAiSiteAction";
import type { HeaderBuilderOptions } from "@/actions/ai/builders/header/headerTemplateBuilder";
import type { FooterBuilderOptions } from "@/actions/ai/builders/footer/footerTemplateBuilder";
import type {
  CorporateBlockType,
  CorporateDisplayMode,
} from "@/actions/ai/builders/corporate/corporateTypes";
import { renderChromeWireframe } from "../wireframes/ChromeWireframes";

interface CorporateWireframePreviewProps {
  type: CorporateBlockType;
  layoutVariant?: SectionLayoutVariant;
  displayMode?: CorporateDisplayMode;
  headerOptions?: HeaderBuilderOptions;
  footerOptions?: FooterBuilderOptions;
  compact?: boolean;
  active?: boolean;
}

export function CorporateWireframePreview({
  type,
  layoutVariant = "auto",
  displayMode = "default",
  headerOptions,
  footerOptions,
  compact = false,
  active = false,
}: CorporateWireframePreviewProps) {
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
        <rect
          x="46"
          y="10"
          width="48"
          height="6"
          rx="3"
          className={accentSoft}
        />
        <rect x="20" y="20" width="100" height="8" rx="2" className={line} />
        <rect x="34" y="31" width="72" height="4" rx="1.5" className={block} />
        <rect x="42" y="39" width="26" height="8" rx="2.5" className={accent} />
        <rect x="72" y="39" width="26" height="8" rx="2.5" className={block} />
        <rect x="22" y="52" width="96" height="15" rx="3.5" className={muted} />
      </>
    ) : (
      <>
        <rect
          x="10"
          y="13"
          width="26"
          height="5"
          rx="2.5"
          className={accentSoft}
        />
        <rect x="10" y="22" width="54" height="7" rx="2" className={line} />
        <rect x="10" y="32" width="46" height="4" rx="1.5" className={block} />
        <rect x="10" y="40" width="24" height="8" rx="2.5" className={accent} />
        <rect x="10" y="54" width="15" height="9" rx="2" className={muted} />
        <rect x="28" y="54" width="15" height="9" rx="2" className={muted} />
        <rect x="46" y="54" width="15" height="9" rx="2" className={muted} />
        <rect
          x="74"
          y="13"
          width="56"
          height="50"
          rx="4.5"
          className={`${muted} ${strokeAccent}`}
          strokeWidth="1"
        />
        <rect
          x="80"
          y="19"
          width="44"
          height="24"
          rx="2.5"
          className={accentSoft}
        />
        <rect x="80" y="47" width="32" height="4" rx="1.5" className={line} />
        <rect x="80" y="54" width="20" height="4" rx="1.5" className={accent} />
      </>
    );
  } else if (type === "about-mission") {
    shape =
      displayMode === "company-timeline" ? (
        <>
          <line
            x1="20"
            y1="12"
            x2="20"
            y2="64"
            className={strokeAccent}
            strokeWidth="1.4"
          />
          {[12, 31, 50].map((y, idx) => (
            <g key={y}>
              <circle
                cx="20"
                cy={y + 7}
                r="3"
                className={idx === 0 ? accent : block}
              />
              <rect
                x="28"
                y={y}
                width="98"
                height="15"
                rx="3.5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect
                x="34"
                y={y + 5}
                width="16"
                height="4.5"
                rx="1.5"
                className={accent}
              />
              <rect
                x="55"
                y={y + 5}
                width="54"
                height="4"
                rx="1.5"
                className={line}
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
            height="22"
            rx="4"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect x="10" y="12" width="3" height="22" rx="1" className={accent} />
          <rect x="18" y="18" width="84" height="4" rx="1.5" className={line} />
          <rect
            x="18"
            y="25"
            width="64"
            height="3.5"
            rx="1"
            className={block}
          />
          {[10, 52, 94].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="40"
                width="36"
                height="25"
                rx="3.5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect
                x={x + 5}
                y="45"
                width="12"
                height="3.5"
                rx="1"
                className={accent}
              />
              <rect
                x={x + 5}
                y="52"
                width="24"
                height="3.5"
                rx="1"
                className={line}
              />
            </g>
          ))}
        </>
      );
  } else if (type === "portfolio-showcase") {
    shape =
      displayMode === "featured-spotlight" ? (
        <>
          <rect
            x="10"
            y="11"
            width="66"
            height="54"
            rx="4.5"
            className={`${muted} ${strokeAccent}`}
            strokeWidth="1.1"
          />
          <rect
            x="15"
            y="16"
            width="56"
            height="28"
            rx="3"
            className={accentSoft}
          />
          <rect x="15" y="48" width="38" height="4" rx="1.5" className={line} />
          <rect
            x="15"
            y="55"
            width="22"
            height="4"
            rx="1.5"
            className={accent}
          />
          {[11, 30, 49].map((y) => (
            <rect
              key={y}
              x="82"
              y={y}
              width="48"
              height="16"
              rx="3"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.9"
            />
          ))}
        </>
      ) : (
        <>
          {[10, 52, 94].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="12"
                width="36"
                height="52"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect
                x={x + 3}
                y="15"
                width="30"
                height="22"
                rx="2.5"
                className={accentSoft}
              />
              <rect
                x={x + 4}
                y="41"
                width="18"
                height="3.5"
                rx="1"
                className={accent}
              />
              <rect
                x={x + 4}
                y="48"
                width="26"
                height="3.5"
                rx="1"
                className={line}
              />
              <rect
                x={x + 4}
                y="55"
                width="20"
                height="3"
                rx="1"
                className={block}
              />
            </g>
          ))}
        </>
      );
  } else if (type === "client-impact") {
    shape = (
      <>
        {[10, 52, 94].map((x) =>
          [12, 41].map((y) => (
            <g key={`${x}-${y}`}>
              <rect
                x={x}
                y={y}
                width="36"
                height="24"
                rx="3.5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <circle cx={x + 9} cy={y + 9} r="3.5" className={accentSoft} />
              <rect
                x={x + 16}
                y={y + 7}
                width="15"
                height="4"
                rx="1.5"
                className={accent}
              />
              <rect
                x={x + 5}
                y={y + 16}
                width="24"
                height="3"
                rx="1"
                className={line}
              />
            </g>
          )),
        )}
      </>
    );
  } else if (type === "practice-areas") {
    shape =
      displayMode === "engagement-rows" ? (
        <>
          {[12, 31, 50].map((y) => (
            <g key={y}>
              <rect
                x="10"
                y={y}
                width="120"
                height="15"
                rx="3.5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect
                x="16"
                y={y + 4}
                width="7"
                height="7"
                rx="1.5"
                className={accent}
              />
              <rect
                x="28"
                y={y + 5}
                width="52"
                height="4"
                rx="1.5"
                className={line}
              />
              <rect
                x="102"
                y={y + 3.5}
                width="22"
                height="8"
                rx="2"
                className={accentSoft}
              />
            </g>
          ))}
        </>
      ) : (
        <>
          {[10, 52, 94].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="12"
                width="36"
                height="52"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect
                x={x + 5}
                y="18"
                width="8"
                height="8"
                rx="2"
                className={accent}
              />
              <rect
                x={x + 5}
                y="30"
                width="24"
                height="4"
                rx="1.5"
                className={line}
              />
              <rect
                x={x + 5}
                y="38"
                width="22"
                height="2.5"
                rx="1"
                className={block}
              />
              <rect
                x={x + 5}
                y="43"
                width="18"
                height="2.5"
                rx="1"
                className={block}
              />
              <rect
                x={x + 5}
                y="51"
                width="26"
                height="7"
                rx="2"
                className={accentSoft}
              />
            </g>
          ))}
        </>
      );
  } else if (type === "leadership") {
    shape = (
      <>
        {[10, 52, 94].map((x) => (
          <g key={x}>
            <rect
              x={x}
              y="10"
              width="36"
              height="56"
              rx="4"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.9"
            />
            <rect
              x={x + 4}
              y="14"
              width="28"
              height="24"
              rx="3"
              className={accentSoft}
            />
            <circle cx={x + 18} cy="24" r="5" className={accent} />
            <rect
              x={x + 6}
              y="43"
              width="24"
              height="4"
              rx="1.5"
              className={line}
            />
            <rect
              x={x + 6}
              y="50"
              width="18"
              height="3"
              rx="1"
              className={accent}
            />
          </g>
        ))}
      </>
    );
  } else if (type === "awards-press") {
    shape = (
      <>
        {[10, 42, 74, 106].map((x) => (
          <g key={x}>
            <rect
              x={x}
              y="16"
              width="26"
              height="44"
              rx="4"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.9"
            />
            <rect
              x={x + 4}
              y="22"
              width="14"
              height="4"
              rx="1.5"
              className={accent}
            />
            <rect
              x={x + 4}
              y="31"
              width="18"
              height="4"
              rx="1.5"
              className={line}
            />
            <rect
              x={x + 4}
              y="39"
              width="16"
              height="3"
              rx="1"
              className={block}
            />
            <rect
              x={x + 4}
              y="45"
              width="14"
              height="3"
              rx="1"
              className={block}
            />
          </g>
        ))}
      </>
    );
  } else if (type === "careers-culture") {
    shape = (
      <>
        {[12, 31, 50].map((y) => (
          <g key={y}>
            <rect
              x="12"
              y={y}
              width="116"
              height="15"
              rx="3.5"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.9"
            />
            <rect
              x="18"
              y={y + 4.5}
              width="46"
              height="4"
              rx="1.5"
              className={line}
            />
            <rect
              x="68"
              y={y + 4.5}
              width="22"
              height="4"
              rx="1.5"
              className={accentSoft}
            />
            <rect
              x="102"
              y={y + 3.5}
              width="20"
              height="8"
              rx="2"
              className={accent}
            />
          </g>
        ))}
      </>
    );
  } else {
    // offices-contact
    shape = (
      <>
        {[14, 34, 52].map((y) => (
          <rect
            key={y}
            x="10"
            y={y}
            width="52"
            height="14"
            rx="3"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
        ))}
        <rect
          x="68"
          y="12"
          width="62"
          height="54"
          rx="4"
          className={`${muted} ${strokeAccent}`}
          strokeWidth="1"
        />
        <rect x="74" y="18" width="50" height="8" rx="2" className={block} />
        <rect x="74" y="29" width="50" height="8" rx="2" className={block} />
        <rect x="74" y="40" width="50" height="10" rx="2" className={block} />
        <rect x="74" y="53" width="50" height="7" rx="2.5" className={accent} />
      </>
    );
  }

  return (
    <svg
      viewBox="0 0 140 76"
      aria-hidden="true"
      className={
        compact
          ? "w-14 h-8 shrink-0 rounded bg-zinc-950/90 border border-zinc-800"
          : "w-full h-14 rounded-md bg-zinc-950/90 border border-zinc-800/80"
      }
    >
      {shape}
    </svg>
  );
}
