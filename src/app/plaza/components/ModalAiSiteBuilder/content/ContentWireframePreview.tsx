"use client";

import React from "react";
import type {
  SectionDisplayMode,
  SectionLayoutVariant,
} from "@/actions/generateAiSiteAction";
import type { HeaderBuilderOptions } from "@/actions/ai/builders/header/headerTemplateBuilder";
import type { FooterBuilderOptions } from "@/actions/ai/builders/footer/footerTemplateBuilder";
import type {
  ContentContentBlockType,
  ContentDisplayMode,
} from "@/actions/ai/builders/content/contentTypes";
import { renderChromeWireframe } from "../wireframes/ChromeWireframes";

interface ContentWireframePreviewProps {
  type: ContentContentBlockType | "header" | "footer";
  layoutVariant?: SectionLayoutVariant;
  displayMode?: ContentDisplayMode | SectionDisplayMode;
  headerOptions?: HeaderBuilderOptions;
  footerOptions?: FooterBuilderOptions;
  compact?: boolean;
  active?: boolean;
}

export function ContentWireframePreview({
  type,
  layoutVariant = "auto",
  displayMode = "default",
  headerOptions,
  footerOptions,
  compact = false,
  active = false,
}: ContentWireframePreviewProps) {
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
  } else if (type === "docs-hero") {
    if (displayMode === "editorial-masthead") {
      shape = (
        <>
          <rect x="10" y="10" width="26" height="5" rx="2.5" className={accent} />
          <rect x="10" y="19" width="60" height="7" rx="2" className={line} />
          <rect x="10" y="29" width="52" height="4" rx="1.5" className={block} />
          <rect x="10" y="39" width="24" height="8" rx="3" className={accent} />
          <rect x="38" y="39" width="22" height="8" rx="3" className={block} />
          <rect
            x="78"
            y="10"
            width="52"
            height="54"
            rx="4"
            className={`${muted} ${frameStroke}`}
            strokeWidth="1"
          />
          <rect x="81" y="13" width="46" height="24" rx="2.5" className={accentSoft} />
          <rect x="83" y="42" width="38" height="4" rx="1.5" className={line} />
          <rect x="83" y="50" width="28" height="3.5" rx="1" className={block} />
        </>
      );
    } else if (displayMode === "editorial-banner-slider") {
      shape = (
        <>
          <rect
            x="8"
            y="8"
            width="124"
            height="60"
            rx="5"
            className={`${muted} ${frameStroke}`}
            strokeWidth="1"
          />
          <path
            d="M26 16 H18 V48 H26"
            fill="none"
            className={strokeAccent}
            strokeWidth="1.6"
          />
          <rect x="24" y="19" width="20" height="4" rx="2" className={accent} />
          <rect x="24" y="26" width="68" height="7" rx="2" className={line} />
          <rect x="24" y="36" width="52" height="3.5" rx="1.5" className={block} />
          <rect x="24" y="43" width="24" height="6" rx="2" className={accent} />
          <rect x="16" y="56" width="18" height="6" rx="2" className={accent} />
          <rect x="37" y="56" width="18" height="6" rx="2" className={block} />
          <rect x="58" y="56" width="18" height="6" rx="2" className={block} />
          <circle cx="110" cy="59" r="4" className={block} />
          <circle cx="121" cy="59" r="4" className={accentSoft} />
        </>
      );
    } else {
      shape = (
        <>
          <rect x="52" y="9" width="36" height="5" rx="2.5" className={accentSoft} />
          <rect x="26" y="17" width="88" height="6" rx="2" className={line} />
          <rect
            x="20"
            y="27"
            width="100"
            height="11"
            rx="4"
            className={`${muted} ${strokeAccent}`}
            strokeWidth="1"
          />
          <circle cx="28" cy="32.5" r="2.5" className={accent} />
          <rect x="34" y="31" width="54" height="3" rx="1" className={block} />
          <rect x="106" y="30" width="9" height="5" rx="1.5" className={accentSoft} />
          <rect
            x="26"
            y="43"
            width="88"
            height="23"
            rx="3.5"
            className="fill-zinc-900 stroke-zinc-700"
            strokeWidth="0.9"
          />
          <rect x="32" y="49" width="48" height="3" rx="1" className={accent} />
          <rect x="32" y="55" width="60" height="3" rx="1" className={line} />
        </>
      );
    }
  } else if (type === "featured-editorial") {
    if (displayMode === "topic-filter-feed") {
      shape = (
        <>
          <rect x="12" y="9" width="18" height="6" rx="3" className={accent} />
          <rect x="34" y="9" width="22" height="6" rx="3" className={block} />
          <rect x="60" y="9" width="22" height="6" rx="3" className={block} />
          {[10, 52, 94].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="20"
                width="36"
                height="46"
                rx="3.5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect x={x + 3} y="23" width="30" height="16" rx="2" className={accentSoft} />
              <rect x={x + 4} y="43" width="14" height="3.5" rx="1.5" className={accent} />
              <rect x={x + 4} y="49" width="26" height="3.5" rx="1" className={line} />
              <rect x={x + 4} y="56" width="20" height="2.5" rx="1" className={block} />
            </g>
          ))}
        </>
      );
    } else if (displayMode === "articles-load-more") {
      shape = (
        <>
          {[10, 52, 94].map((x) =>
            [8, 33].map((y) => (
              <g key={`${x}-${y}`}>
                <rect
                  x={x}
                  y={y}
                  width="36"
                  height="21"
                  rx="3"
                  className={`${muted} ${frameStroke}`}
                  strokeWidth="0.8"
                />
                <rect x={x + 3} y={y + 3} width="30" height="8" rx="1.5" className={accentSoft} />
                <rect x={x + 4} y={y + 13} width="24" height="3" rx="1" className={line} />
                <rect x={x + 4} y={y + 17.5} width="16" height="2" rx="1" className={block} />
              </g>
            )),
          )}
          <rect x="48" y="59" width="44" height="9" rx="4" className={accent} />
        </>
      );
    } else if (displayMode === "editorial-carousel") {
      shape = (
        <>
          <rect x="10" y="14" width="34" height="6" rx="2" className={line} />
          <rect x="10" y="24" width="30" height="3.5" rx="1" className={block} />
          <rect x="10" y="30" width="24" height="3.5" rx="1" className={block} />
          <circle cx="16" cy="50" r="5" className={block} />
          <circle cx="30" cy="50" r="5" className={accent} />
          {[50, 93].map((x, idx) => (
            <g key={x}>
              <rect
                x={x}
                y="12"
                width="38"
                height="52"
                rx="4"
                className={`${muted} ${idx === 0 ? strokeAccent : frameStroke}`}
                strokeWidth="0.9"
              />
              <rect x={x + 4} y="16" width="30" height="19" rx="2" className={accentSoft} />
              <rect x={x + 4} y="39" width="16" height="3" rx="1" className={accent} />
              <rect x={x + 4} y="45" width="28" height="4" rx="1" className={line} />
              <rect x={x + 4} y="53" width="20" height="3" rx="1" className={block} />
            </g>
          ))}
        </>
      );
    } else {
      shape = (
        <>
          <rect
            x="10"
            y="10"
            width="66"
            height="56"
            rx="4"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect x="14" y="14" width="58" height="24" rx="2.5" className={accentSoft} />
          <rect x="15" y="42" width="22" height="3.5" rx="1.5" className={accent} />
          <rect x="15" y="48" width="52" height="4.5" rx="1.5" className={line} />
          <rect x="15" y="56" width="38" height="3" rx="1" className={block} />
          {[10, 29.5, 49].map((y) => (
            <g key={y}>
              <rect
                x="81"
                y={y}
                width="49"
                height="16.5"
                rx="3"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.8"
              />
              <rect x="86" y={y + 4} width="18" height="2.5" rx="1" className={accent} />
              <rect x="86" y={y + 9} width="38" height="3.5" rx="1" className={line} />
            </g>
          ))}
        </>
      );
    }
  } else if (type === "article-reader") {
    if (displayMode === "editorial-essay") {
      shape = (
        <>
          <rect x="30" y="10" width="80" height="6" rx="2" className={line} />
          <rect x="30" y="20" width="80" height="12" rx="3" className={accentSoft} />
          <rect x="30" y="20" width="3" height="12" rx="1" className={accent} />
          <rect x="30" y="36" width="76" height="3.5" rx="1" className={block} />
          <rect x="30" y="42" width="70" height="3.5" rx="1" className={block} />
          <rect x="30" y="50" width="80" height="14" rx="2.5" className={muted} />
          <rect x="30" y="50" width="2.5" height="14" rx="1" className={accent} />
        </>
      );
    } else if (displayMode === "paged-chapters") {
      shape = (
        <>
          <circle cx="13" cy="31" r="4.5" className={block} />
          <rect
            x="23"
            y="10"
            width="94"
            height="43"
            rx="4"
            className={`${muted} ${strokeAccent}`}
            strokeWidth="1"
          />
          <rect x="30" y="16" width="22" height="4" rx="2" className={accentSoft} />
          <rect x="30" y="24" width="66" height="5.5" rx="1.5" className={line} />
          <rect x="30" y="33" width="78" height="3.5" rx="1" className={block} />
          <rect x="30" y="40" width="64" height="3.5" rx="1" className={block} />
          <circle cx="127" cy="31" r="4.5" className={accent} />
          {[42, 56, 70, 84].map((x, idx) => (
            <rect
              key={x}
              x={x}
              y="58"
              width="10"
              height="9"
              rx="2"
              className={idx === 0 ? accent : block}
            />
          ))}
        </>
      );
    } else {
      shape = (
        <>
          <rect
            x="10"
            y="12"
            width="36"
            height="48"
            rx="3.5"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect x="15" y="18" width="20" height="3.5" rx="1" className={accent} />
          <rect x="15" y="26" width="24" height="3" rx="1" className={line} />
          <rect x="15" y="33" width="22" height="3" rx="1" className={block} />
          <rect x="15" y="40" width="25" height="3" rx="1" className={block} />
          <rect x="52" y="12" width="78" height="12" rx="3" className={accentSoft} />
          <rect x="52" y="12" width="3" height="12" rx="1" className={accent} />
          <rect x="52" y="29" width="74" height="4" rx="1.5" className={line} />
          <rect x="52" y="36" width="68" height="3.5" rx="1" className={block} />
          <rect x="52" y="43" width="72" height="3.5" rx="1" className={block} />
          <rect x="52" y="51" width="78" height="13" rx="2.5" className={muted} />
        </>
      );
    }
  } else if (type === "docs-sidebar-guide") {
    if (displayMode === "callout-reference") {
      shape = (
        <>
          {[10, 52, 94].map((x, idx) => (
            <g key={x}>
              <rect
                x={x}
                y="14"
                width="36"
                height="48"
                rx="3.5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect
                x={x}
                y="14"
                width="3"
                height="48"
                rx="1"
                className={idx === 1 ? "fill-emerald-400" : idx === 2 ? "fill-amber-400" : accent}
              />
              <rect x={x + 7} y="20" width="14" height="4" rx="1.5" className={accentSoft} />
              <rect x={x + 7} y="29" width="24" height="4" rx="1.5" className={line} />
              <rect x={x + 7} y="37" width="22" height="3" rx="1" className={block} />
            </g>
          ))}
        </>
      );
    } else if (displayMode === "docs-accordion-steps") {
      shape = (
        <>
          <rect
            x="14"
            y="8"
            width="112"
            height="32"
            rx="3.5"
            className={`${muted} ${strokeAccent}`}
            strokeWidth="1"
          />
          <rect x="20" y="13" width="46" height="4" rx="1.5" className={accent} />
          <rect x="20" y="21" width="96" height="6" rx="1.5" className={accentSoft} />
          <rect x="20" y="29" width="96" height="7" rx="1.5" className="fill-zinc-900" />
          <rect
            x="14"
            y="43"
            width="112"
            height="11"
            rx="3"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect x="20" y="47" width="42" height="3.5" rx="1" className={line} />
          <rect
            x="14"
            y="57"
            width="112"
            height="11"
            rx="3"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect x="20" y="61" width="52" height="3.5" rx="1" className={line} />
        </>
      );
    } else {
      shape = (
        <>
          <rect
            x="10"
            y="10"
            width="34"
            height="56"
            rx="3.5"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect x="14" y="16" width="26" height="6" rx="2" className={accentSoft} />
          <rect x="14" y="26" width="22" height="3.5" rx="1" className={block} />
          <rect x="14" y="33" width="24" height="3.5" rx="1" className={block} />
          <rect
            x="49"
            y="10"
            width="81"
            height="56"
            rx="4"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect x="55" y="16" width="44" height="5" rx="1.5" className={line} />
          <rect x="55" y="25" width="69" height="10" rx="2" className={accentSoft} />
          <rect x="55" y="25" width="2.5" height="10" rx="1" className={accent} />
          <rect x="55" y="40" width="69" height="18" rx="2.5" className="fill-zinc-900" />
        </>
      );
    }
  } else if (type === "api-reference") {
    if (displayMode === "sdk-snippets") {
      shape = (
        <>
          <rect
            x="12"
            y="9"
            width="116"
            height="58"
            rx="4.5"
            className="fill-zinc-900 stroke-zinc-700"
            strokeWidth="1"
          />
          <rect x="18" y="14" width="16" height="6" rx="2" className={accent} />
          <rect x="37" y="14" width="20" height="6" rx="2" className={block} />
          <rect x="60" y="14" width="18" height="6" rx="2" className={block} />
          <rect x="108" y="14" width="14" height="6" rx="2" className={accentSoft} />
          <rect x="18" y="25" width="74" height="3.5" rx="1" className={line} />
          <rect x="18" y="31" width="58" height="3.5" rx="1" className={accentSoft} />
          <rect x="18" y="41" width="104" height="20" rx="2.5" className={muted} />
          <rect x="23" y="45" width="32" height="3" rx="1" className="fill-emerald-400/80" />
          <rect x="23" y="51" width="52" height="3" rx="1" className={line} />
        </>
      );
    } else if (displayMode === "api-endpoint-accordion") {
      shape = (
        <>
          <rect
            x="12"
            y="8"
            width="116"
            height="32"
            rx="3.5"
            className={`${muted} ${strokeAccent}`}
            strokeWidth="1"
          />
          <rect x="18" y="13" width="14" height="5" rx="1.5" className={accent} />
          <rect x="36" y="13.5" width="44" height="4" rx="1" className={line} />
          <rect x="18" y="23" width="104" height="12" rx="2" className="fill-zinc-900" />
          <rect
            x="12"
            y="43"
            width="116"
            height="11"
            rx="3"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect x="18" y="46.5" width="14" height="4" rx="1.5" className="fill-emerald-400/80" />
          <rect x="36" y="47" width="48" height="3.5" rx="1" className={line} />
          <rect
            x="12"
            y="57"
            width="116"
            height="11"
            rx="3"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect x="18" y="60.5" width="14" height="4" rx="1.5" className="fill-amber-400/80" />
          <rect x="36" y="61" width="40" height="3.5" rx="1" className={line} />
        </>
      );
    } else {
      shape = (
        <>
          <rect
            x="10"
            y="10"
            width="54"
            height="56"
            rx="3.5"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect x="15" y="16" width="14" height="5" rx="1.5" className="fill-emerald-400/80" />
          <rect x="32" y="16.5" width="26" height="4" rx="1" className={line} />
          {[27, 39, 51].map((y) => (
            <g key={y}>
              <line x1="14" y1={y} x2="60" y2={y} className={frameStroke} strokeWidth="0.7" />
              <rect x="15" y={y + 4} width="18" height="3.5" rx="1" className={accent} />
              <rect x="37" y={y + 4} width="18" height="3" rx="1" className={block} />
            </g>
          ))}
          <rect
            x="69"
            y="10"
            width="61"
            height="56"
            rx="4"
            className="fill-zinc-900 stroke-zinc-700"
            strokeWidth="0.9"
          />
          <rect x="74" y="15" width="14" height="5" rx="1.5" className={accent} />
          <rect x="91" y="15" width="14" height="5" rx="1.5" className={block} />
          <rect x="74" y="26" width="46" height="3" rx="1" className={line} />
          <rect x="74" y="33" width="38" height="3" rx="1" className={accentSoft} />
          <rect x="74" y="45" width="50" height="15" rx="2" className={muted} />
        </>
      );
    }
  } else if (type === "changelog-releases") {
    if (displayMode === "release-cards") {
      shape = (
        <>
          {[10, 52, 94].map((x, idx) => (
            <g key={x}>
              <rect
                x={x}
                y="13"
                width="36"
                height="50"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect x={x + 5} y="19" width="15" height="4.5" rx="2" className={accent} />
              <rect
                x={x + 22}
                y="19"
                width="9"
                height="4.5"
                rx="1.5"
                className={idx === 1 ? "fill-amber-400/80" : "fill-emerald-400/80"}
              />
              <rect x={x + 5} y="30" width="26" height="4" rx="1.5" className={line} />
              <rect x={x + 5} y="38" width="24" height="3" rx="1" className={block} />
              <rect x={x + 5} y="44" width="20" height="3" rx="1" className={block} />
            </g>
          ))}
        </>
      );
    } else if (displayMode === "release-spotlight-slider") {
      shape = (
        <>
          <circle cx="13" cy="31" r="4.5" className={block} />
          <rect
            x="23"
            y="10"
            width="94"
            height="43"
            rx="4"
            className={`${muted} ${strokeAccent}`}
            strokeWidth="1"
          />
          <rect x="30" y="16" width="18" height="5" rx="2.5" className={accent} />
          <rect x="52" y="16" width="18" height="5" rx="2" className="fill-emerald-400/80" />
          <rect x="30" y="26" width="72" height="5" rx="1.5" className={line} />
          <rect x="30" y="35" width="58" height="3.5" rx="1" className={block} />
          <circle cx="127" cy="31" r="4.5" className={accent} />
          <rect x="44" y="58" width="10" height="8" rx="2" className={accent} />
          <rect x="57" y="58" width="10" height="8" rx="2" className={block} />
          <circle cx="71" cy="62" r="1" className={line} />
          <circle cx="75" cy="62" r="1" className={line} />
          <rect x="80" y="58" width="10" height="8" rx="2" className={block} />
        </>
      );
    } else {
      shape = (
        <>
          <rect x="14" y="9" width="18" height="6" rx="3" className={accent} />
          <rect x="36" y="9" width="22" height="6" rx="3" className={block} />
          <line x1="20" y1="20" x2="20" y2="66" className={strokeAccent} strokeWidth="1.4" />
          {[20, 44].map((y, idx) => (
            <g key={y}>
              <circle cx="20" cy={y + 8} r="2.8" className={idx === 0 ? accent : block} />
              <rect
                x="28"
                y={y}
                width="100"
                height="19"
                rx="3.5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect x="34" y={y + 5} width="18" height="4" rx="2" className={accentSoft} />
              <rect x="56" y={y + 5} width="18" height="4" rx="1.5" className="fill-emerald-400/70" />
              <rect x="34" y={y + 12} width="64" height="3.5" rx="1" className={line} />
            </g>
          ))}
        </>
      );
    }
  } else if (type === "course-curriculum") {
    if (displayMode === "learning-tracks") {
      shape = (
        <>
          {[10, 52, 94].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="11"
                width="36"
                height="54"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect x={x + 5} y="16" width="18" height="4" rx="2" className={accent} />
              <rect x={x + 5} y="24" width="26" height="4.5" rx="1.5" className={line} />
              <line x1={x + 4} y1="34" x2={x + 32} y2="34" className={frameStroke} strokeWidth="0.7" />
              <rect x={x + 5} y="39" width="24" height="3" rx="1" className={block} />
              <rect x={x + 5} y="45" width="22" height="3" rx="1" className={block} />
              <rect x={x + 5} y="51" width="20" height="3" rx="1" className={block} />
            </g>
          ))}
        </>
      );
    } else if (displayMode === "video-lessons-slider") {
      shape = (
        <>
          {[10, 52, 94].map((x, idx) => (
            <g key={x}>
              <rect
                x={x}
                y="14"
                width="36"
                height="44"
                rx="4"
                className={`${muted} ${idx === 1 ? strokeAccent : frameStroke}`}
                strokeWidth="0.9"
              />
              <circle cx={x + 18} cy="33" r="6.5" className={accent} />
              <path
                d={`M${x + 16} 30 L${x + 21.5} 33 L${x + 16} 36 Z`}
                className="fill-zinc-950"
              />
              <rect x={x + 5} y="47" width="26" height="2.5" rx="1" className={block} />
              <rect x={x + 5} y="47" width="12" height="2.5" rx="1" className={accent} />
            </g>
          ))}
          <circle cx="62" cy="65" r="2" className={accent} />
          <circle cx="70" cy="65" r="2" className={block} />
          <circle cx="78" cy="65" r="2" className={block} />
        </>
      );
    } else {
      shape = (
        <>
          <rect x="14" y="9" width="112" height="9" rx="3" className={accentSoft} />
          <rect
            x="14"
            y="22"
            width="112"
            height="24"
            rx="3.5"
            className={`${muted} ${strokeAccent}`}
            strokeWidth="1"
          />
          <rect x="20" y="27" width="20" height="4" rx="1.5" className={accent} />
          <rect x="44" y="27" width="46" height="4" rx="1.5" className={line} />
          <rect x="20" y="36" width="96" height="5" rx="1.5" className={block} />
          <rect
            x="14"
            y="49"
            width="112"
            height="14"
            rx="3.5"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect x="20" y="54" width="20" height="4" rx="1.5" className={accentSoft} />
          <rect x="44" y="54" width="42" height="4" rx="1.5" className={line} />
        </>
      );
    }
  } else if (type === "knowledge-categories") {
    if (displayMode === "glossary-index") {
      shape = (
        <>
          {[14, 32, 50].map((y) => (
            <g key={y}>
              <line x1="12" y1={y} x2="128" y2={y} className={frameStroke} strokeWidth="0.8" />
              <rect x="14" y={y + 5} width="10" height="5" rx="1.5" className={accent} />
              <rect x="30" y={y + 5} width="32" height="4" rx="1" className={line} />
              <rect x="68" y={y + 5} width="54" height="3.5" rx="1" className={block} />
            </g>
          ))}
        </>
      );
    } else if (displayMode === "glossary-hover-cards") {
      shape = (
        <>
          <rect
            x="12"
            y="10"
            width="55"
            height="34"
            rx="3.5"
            className={`${muted} ${strokeAccent}`}
            strokeWidth="1"
          />
          <rect x="17" y="15" width="28" height="4" rx="1" className={accent} />
          <rect x="17" y="23" width="44" height="3" rx="1" className={line} />
          <rect x="17" y="29" width="38" height="3" rx="1" className={block} />
          <rect x="17" y="36" width="28" height="2.5" rx="1" className={accentSoft} />
          <rect
            x="73"
            y="10"
            width="55"
            height="17"
            rx="3.5"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect x="78" y="16" width="30" height="4" rx="1" className={line} />
          <rect
            x="73"
            y="32"
            width="55"
            height="17"
            rx="3.5"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect x="78" y="38" width="28" height="4" rx="1" className={line} />
          <rect
            x="12"
            y="49"
            width="55"
            height="17"
            rx="3.5"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect x="17" y="55" width="32" height="4" rx="1" className={line} />
        </>
      );
    } else {
      shape = (
        <>
          {[10, 52, 94].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="11"
                width="36"
                height="54"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect x={x + 5} y="16" width="9" height="9" rx="2" className={accentSoft} />
              <rect x={x + 19} y="18" width="12" height="4" rx="2" className={block} />
              <rect x={x + 5} y="30" width="24" height="4" rx="1.5" className={line} />
              <rect x={x + 5} y="41" width="22" height="2.5" rx="1" className={accent} />
              <rect x={x + 5} y="47" width="24" height="2.5" rx="1" className={accent} />
              <rect x={x + 5} y="53" width="18" height="2.5" rx="1" className={accent} />
            </g>
          ))}
        </>
      );
    }
  } else if (type === "author-dispatch") {
    if (displayMode === "author-spotlight") {
      shape = (
        <>
          <rect
            x="12"
            y="18"
            width="116"
            height="40"
            rx="5"
            className={`${muted} ${frameStroke}`}
            strokeWidth="1"
          />
          <circle cx="28" cy="38" r="9" className={accentSoft} />
          <rect x="43" y="27" width="24" height="3.5" rx="1.5" className={accent} />
          <rect x="43" y="34" width="42" height="4.5" rx="1.5" className={line} />
          <rect x="43" y="42" width="48" height="3" rx="1" className={block} />
          <rect x="98" y="32" width="24" height="10" rx="3" className={block} />
        </>
      );
    } else if (displayMode === "reader-reviews") {
      shape = (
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
              <rect x={x + 5} y="18" width="18" height="3.5" rx="1" className="fill-amber-400" />
              <rect x={x + 5} y="26" width="26" height="3" rx="1" className={line} />
              <rect x={x + 5} y="32" width="22" height="3" rx="1" className={block} />
              <circle cx={x + 9} cy="52" r="4" className={accentSoft} />
              <rect x={x + 15} y="49" width="14" height="3" rx="1" className={line} />
              <rect x={x + 15} y="54" width="10" height="2" rx="1" className={block} />
            </g>
          ))}
        </>
      );
    } else {
      shape = (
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
              <circle cx={x + 12} cy="24" r="6" className={accentSoft} />
              <rect x={x + 21} y="20" width="10" height="3.5" rx="1" className={line} />
              <rect x={x + 6} y="36" width="24" height="3" rx="1" className={block} />
              <rect x={x + 6} y="42" width="20" height="3" rx="1" className={block} />
              <rect x={x + 6} y="53" width="16" height="3.5" rx="1" className={accent} />
            </g>
          ))}
        </>
      );
    }
  } else {
    // newsletter-archive
    if (displayMode === "reader-banner") {
      shape = (
        <>
          <rect
            x="12"
            y="18"
            width="116"
            height="40"
            rx="5"
            className={`${muted} ${strokeAccent}`}
            strokeWidth="1"
          />
          <rect x="18" y="27" width="44" height="5" rx="1.5" className={line} />
          <rect x="18" y="36" width="38" height="3.5" rx="1" className={block} />
          <rect x="70" y="32" width="34" height="10" rx="2.5" className={block} />
          <rect x="106" y="32" width="16" height="10" rx="2.5" className={accent} />
        </>
      );
    } else if (displayMode === "issue-flex-gallery") {
      shape = (
        <>
          <circle cx="114" cy="14" r="4" className={block} />
          <circle cx="125" cy="14" r="4" className={accent} />
          <rect
            x="10"
            y="22"
            width="20"
            height="44"
            rx="3.5"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect
            x="33"
            y="22"
            width="20"
            height="44"
            rx="3.5"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
          <rect
            x="56"
            y="22"
            width="50"
            height="44"
            rx="4"
            className={`${muted} ${strokeAccent}`}
            strokeWidth="1.1"
          />
          <rect x="62" y="28" width="18" height="4" rx="1.5" className={accent} />
          <rect x="62" y="36" width="36" height="5" rx="1.5" className={line} />
          <rect x="62" y="45" width="32" height="3.5" rx="1" className={block} />
          <rect
            x="109"
            y="22"
            width="21"
            height="44"
            rx="3.5"
            className={`${muted} ${frameStroke}`}
            strokeWidth="0.9"
          />
        </>
      );
    } else {
      shape = (
        <>
          <rect
            x="10"
            y="12"
            width="58"
            height="52"
            rx="4"
            className={`${muted} ${strokeAccent}`}
            strokeWidth="1"
          />
          <rect x="16" y="19" width="28" height="4" rx="2" className={accentSoft} />
          <rect x="16" y="27" width="44" height="5" rx="1.5" className={line} />
          <rect x="16" y="38" width="46" height="8" rx="2" className={block} />
          <rect x="16" y="49" width="46" height="8" rx="2" className={accent} />
          {[14, 32, 50].map((y) => (
            <g key={y}>
              <line x1="74" y1={y} x2="130" y2={y} className={frameStroke} strokeWidth="0.8" />
              <rect x="74" y={y + 4} width="18" height="3" rx="1" className={accent} />
              <rect x="74" y={y + 10} width="52" height="4" rx="1" className={line} />
            </g>
          ))}
        </>
      );
    }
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