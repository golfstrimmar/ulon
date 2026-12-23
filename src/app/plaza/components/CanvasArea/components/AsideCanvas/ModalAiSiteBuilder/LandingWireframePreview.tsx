"use client";

import React from "react";
import type {
  SectionDisplayMode,
  SectionLayoutVariant,
} from "@/actions/generateAiSiteAction";
import type { HeaderBuilderOptions } from "@/actions/headerTemplateBuilder";
import type { FooterBuilderOptions } from "@/actions/footerTemplateBuilder";
import type { LandingBlockType } from "./aiSiteBuilderPresets";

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
  const accent = active ? "fill-indigo-400" : "fill-indigo-400/80";
  const accentSoft = active ? "fill-indigo-500/35" : "fill-indigo-500/20";
  const strokeAccent = active ? "stroke-indigo-400" : "stroke-indigo-400/70";
  const block = "fill-zinc-700/85";
  const muted = "fill-zinc-800/90";
  const line = "fill-zinc-600/80";
  const frameStroke = "stroke-zinc-700/80";

  const renderShape = () => {
    switch (type) {
      case "header": {
        const arr = headerOptions?.arrangement ?? "classic";
        const twoRow = headerOptions?.layoutMode === "two-row";
        if (arr === "minimal-drawer") {
          return (
            <>
              <rect
                x="8"
                y="24"
                width="124"
                height="28"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="1"
              />
              <rect
                x="16"
                y="34"
                width="10"
                height="8"
                rx="2"
                className={accent}
              />
              <rect
                x="30"
                y="36"
                width="24"
                height="4"
                rx="2"
                className={line}
              />
              <rect
                x="94"
                y="33"
                width="18"
                height="10"
                rx="3"
                className={accentSoft}
              />
              <rect
                x="117"
                y="33"
                width="8"
                height="2"
                rx="1"
                className={line}
              />
              <rect
                x="117"
                y="37"
                width="8"
                height="2"
                rx="1"
                className={line}
              />
              <rect
                x="117"
                y="41"
                width="8"
                height="2"
                rx="1"
                className={line}
              />
            </>
          );
        }
        if (arr === "centered-logo") {
          return (
            <>
              <rect
                x="8"
                y="24"
                width="124"
                height="28"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="1"
              />
              <rect
                x="15"
                y="36"
                width="10"
                height="3"
                rx="1.5"
                className={line}
              />
              <rect
                x="28"
                y="36"
                width="10"
                height="3"
                rx="1.5"
                className={line}
              />
              <rect
                x="41"
                y="36"
                width="10"
                height="3"
                rx="1.5"
                className={line}
              />
              <rect
                x="64"
                y="33"
                width="12"
                height="10"
                rx="3"
                className={accent}
              />
              <rect
                x="104"
                y="33"
                width="21"
                height="10"
                rx="3"
                className={accent}
              />
            </>
          );
        }
        return (
          <>
            {twoRow && (
              <rect
                x="8"
                y="14"
                width="124"
                height="11"
                rx="2.5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.8"
              />
            )}
            <rect
              x={arr === "floating-pill" ? "14" : "8"}
              y={twoRow ? "28" : "24"}
              width={arr === "floating-pill" ? "112" : "124"}
              height="26"
              rx={arr === "floating-pill" ? "10" : "4"}
              className={`${muted} ${frameStroke}`}
              strokeWidth="1"
            />
            <rect
              x={arr === "floating-pill" ? "21" : "15"}
              y={twoRow ? "37" : "33"}
              width="9"
              height="8"
              rx="2"
              className={accent}
            />
            <rect
              x={arr === "floating-pill" ? "33" : "27"}
              y={twoRow ? "39" : "35"}
              width="16"
              height="4"
              rx="1.5"
              className={line}
            />
            <rect
              x="55"
              y={twoRow ? "39" : "35"}
              width="11"
              height="3.5"
              rx="1.5"
              className={line}
            />
            <rect
              x="69"
              y={twoRow ? "39" : "35"}
              width="11"
              height="3.5"
              rx="1.5"
              className={line}
            />
            <rect
              x="83"
              y={twoRow ? "39" : "35"}
              width="11"
              height="3.5"
              rx="1.5"
              className={line}
            />
            <rect
              x={arr === "floating-pill" ? "100" : "104"}
              y={twoRow ? "36" : "32"}
              width="21"
              height="10"
              rx="3"
              className={accent}
            />
          </>
        );
      }

      case "hero": {
        if (heroAsSlider) {
          return (
            <>
              <rect
                x="8"
                y="10"
                width="124"
                height="56"
                rx="5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="1"
              />
              <rect
                x="18"
                y="21"
                width="54"
                height="7"
                rx="2"
                className={line}
              />
              <rect
                x="18"
                y="32"
                width="44"
                height="4"
                rx="1.5"
                className={block}
              />
              <rect
                x="18"
                y="42"
                width="22"
                height="9"
                rx="3"
                className={accent}
              />
              <rect
                x="44"
                y="42"
                width="20"
                height="9"
                rx="3"
                className={block}
              />
              <circle cx="62" cy="60" r="2" className={accent} />
              <circle cx="70" cy="60" r="2" className={block} />
              <circle cx="78" cy="60" r="2" className={block} />
              <path
                d="M13 38 L10 35 M13 38 L10 41"
                className={strokeAccent}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M127 38 L130 35 M127 38 L130 41"
                className={strokeAccent}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </>
          );
        }
        if (layoutVariant === "split-left" || layoutVariant === "split-right") {
          const leftCopy = layoutVariant === "split-left";
          const tx = leftCopy ? 10 : 76;
          const vx = leftCopy ? 76 : 10;
          return (
            <>
              <rect
                x={tx}
                y="15"
                width="20"
                height="6"
                rx="3"
                className={accentSoft}
              />
              <rect
                x={tx}
                y="25"
                width="54"
                height="7"
                rx="2"
                className={line}
              />
              <rect
                x={tx}
                y="35"
                width="48"
                height="4"
                rx="1.5"
                className={block}
              />
              <rect
                x={tx}
                y="42"
                width="38"
                height="4"
                rx="1.5"
                className={block}
              />
              <rect
                x={tx}
                y="51"
                width="24"
                height="9"
                rx="3"
                className={accent}
              />
              <rect
                x={tx + 28}
                y="51"
                width="22"
                height="9"
                rx="3"
                className={block}
              />
              <rect
                x={vx}
                y="14"
                width="54"
                height="48"
                rx="5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="1"
              />
              <rect
                x={vx + 6}
                y="21"
                width="19"
                height="16"
                rx="2.5"
                className={accentSoft}
              />
              <rect
                x={vx + 29}
                y="21"
                width="19"
                height="16"
                rx="2.5"
                className={block}
              />
              <rect
                x={vx + 6}
                y="41"
                width="42"
                height="14"
                rx="2.5"
                className={block}
              />
            </>
          );
        }
        return (
          <>
            <rect
              x="52"
              y="10"
              width="36"
              height="6"
              rx="3"
              className={accentSoft}
            />
            <rect x="28" y="20" width="84" height="7" rx="2" className={line} />
            <rect
              x="38"
              y="30"
              width="64"
              height="4"
              rx="1.5"
              className={block}
            />
            <rect
              x="44"
              y="38"
              width="24"
              height="8"
              rx="3"
              className={accent}
            />
            <rect
              x="72"
              y="38"
              width="24"
              height="8"
              rx="3"
              className={block}
            />
            <rect
              x="24"
              y="51"
              width="28"
              height="15"
              rx="3"
              className={muted}
            />
            <rect
              x="56"
              y="51"
              width="28"
              height="15"
              rx="3"
              className={muted}
            />
            <rect
              x="88"
              y="51"
              width="28"
              height="15"
              rx="3"
              className={muted}
            />
          </>
        );
      }

      case "stats": {
        return (
          <>
            {[10, 42, 74, 106].map((x) => (
              <g key={x}>
                <rect
                  x={x}
                  y="18"
                  width="26"
                  height="40"
                  rx="4"
                  className={`${muted} ${frameStroke}`}
                  strokeWidth="0.9"
                />
                <rect
                  x={x + 4}
                  y="25"
                  width="18"
                  height="8"
                  rx="2"
                  className={accent}
                />
                <rect
                  x={x + 4}
                  y="38"
                  width="16"
                  height="3.5"
                  rx="1.5"
                  className={line}
                />
                <rect
                  x={x + 4}
                  y="45"
                  width="18"
                  height="2.5"
                  rx="1"
                  className={block}
                />
              </g>
            ))}
          </>
        );
      }

      case "ratings": {
        return (
          <>
            {[10, 52, 94].map((x) => (
              <g key={x}>
                <rect
                  x={x}
                  y="18"
                  width="36"
                  height="40"
                  rx="4"
                  className={`${muted} ${frameStroke}`}
                  strokeWidth="0.9"
                />
                <rect
                  x={x + 5}
                  y="24"
                  width="14"
                  height="3.5"
                  rx="1.5"
                  className={line}
                />
                <rect
                  x={x + 22}
                  y="23"
                  width="9"
                  height="5.5"
                  rx="2"
                  className={accentSoft}
                />
                {[0, 5.5, 11, 16.5, 22].map((dx) => (
                  <circle
                    key={dx}
                    cx={x + 7 + dx}
                    cy="37"
                    r="2"
                    className="fill-amber-400"
                  />
                ))}
                <rect
                  x={x + 5}
                  y="45"
                  width="24"
                  height="3"
                  rx="1"
                  className={block}
                />
                <rect
                  x={x + 5}
                  y="50"
                  width="18"
                  height="2.5"
                  rx="1"
                  className={block}
                />
              </g>
            ))}
          </>
        );
      }

      case "features": {
        if (layoutVariant === "bento") {
          return (
            <>
              <rect
                x="44"
                y="8"
                width="52"
                height="6"
                rx="2"
                className={line}
              />
              <rect
                x="10"
                y="19"
                width="76"
                height="21"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect
                x="16"
                y="25"
                width="9"
                height="9"
                rx="2"
                className={accent}
              />
              <rect
                x="92"
                y="19"
                width="38"
                height="21"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect
                x="10"
                y="45"
                width="38"
                height="21"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect
                x="54"
                y="45"
                width="76"
                height="21"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
            </>
          );
        }
        if (layoutVariant === "alternating") {
          return (
            <>
              <rect
                x="44"
                y="8"
                width="52"
                height="6"
                rx="2"
                className={line}
              />
              <rect
                x="12"
                y="19"
                width="116"
                height="14"
                rx="3.5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect
                x="18"
                y="23"
                width="6"
                height="6"
                rx="1.5"
                className={accent}
              />
              <rect
                x="29"
                y="24"
                width="62"
                height="4"
                rx="1.5"
                className={line}
              />
              <rect
                x="12"
                y="36"
                width="116"
                height="14"
                rx="3.5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect
                x="18"
                y="40"
                width="6"
                height="6"
                rx="1.5"
                className={accent}
              />
              <rect
                x="29"
                y="41"
                width="54"
                height="4"
                rx="1.5"
                className={line}
              />
              <rect
                x="12"
                y="53"
                width="116"
                height="14"
                rx="3.5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
            </>
          );
        }
        if (layoutVariant === "sticky-sidebar") {
          return (
            <>
              <rect
                x="10"
                y="14"
                width="38"
                height="6"
                rx="2"
                className={line}
              />
              <rect
                x="10"
                y="23"
                width="32"
                height="4"
                rx="1.5"
                className={block}
              />
              <rect
                x="10"
                y="31"
                width="24"
                height="8"
                rx="3"
                className={accent}
              />
              <rect
                x="56"
                y="14"
                width="74"
                height="15"
                rx="3.5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect
                x="56"
                y="32"
                width="74"
                height="15"
                rx="3.5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect
                x="56"
                y="50"
                width="74"
                height="15"
                rx="3.5"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
            </>
          );
        }
        return (
          <>
            <rect x="44" y="9" width="52" height="6" rx="2" className={line} />
            {[10, 52, 94].map((x) => (
              <g key={x}>
                <rect
                  x={x}
                  y="21"
                  width="36"
                  height="44"
                  rx="4"
                  className={`${muted} ${frameStroke}`}
                  strokeWidth="0.9"
                />
                <rect
                  x={x + 6}
                  y="27"
                  width="8"
                  height="8"
                  rx="2"
                  className={accent}
                />
                <rect
                  x={x + 6}
                  y="39"
                  width="22"
                  height="4"
                  rx="1.5"
                  className={line}
                />
                <rect
                  x={x + 6}
                  y="46"
                  width="24"
                  height="3"
                  rx="1.5"
                  className={block}
                />
                <rect
                  x={x + 6}
                  y="52"
                  width="18"
                  height="3"
                  rx="1.5"
                  className={block}
                />
              </g>
            ))}
          </>
        );
      }

      case "services": {
        if (displayMode === "carousel") {
          return (
            <>
              <rect
                x="10"
                y="18"
                width="32"
                height="6"
                rx="2"
                className={line}
              />
              <rect
                x="10"
                y="28"
                width="26"
                height="3.5"
                rx="1.5"
                className={block}
              />
              <circle cx="15" cy="48" r="4.5" className={accentSoft} />
              <circle cx="28" cy="48" r="4.5" className={accent} />
              <rect
                x="48"
                y="14"
                width="38"
                height="48"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect
                x="53"
                y="20"
                width="14"
                height="5"
                rx="2"
                className={accent}
              />
              <rect
                x="53"
                y="30"
                width="26"
                height="4"
                rx="1.5"
                className={line}
              />
              <rect
                x="53"
                y="48"
                width="26"
                height="8"
                rx="2.5"
                className={block}
              />
              <rect
                x="92"
                y="14"
                width="38"
                height="48"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect
                x="97"
                y="20"
                width="14"
                height="5"
                rx="2"
                className={accentSoft}
              />
              <rect
                x="97"
                y="30"
                width="26"
                height="4"
                rx="1.5"
                className={line}
              />
            </>
          );
        }
        return (
          <>
            {[10, 52, 94].map((x) => (
              <g key={x}>
                <rect
                  x={x}
                  y="10"
                  width="36"
                  height="44"
                  rx="4"
                  className={`${muted} ${frameStroke}`}
                  strokeWidth="0.9"
                />
                <rect
                  x={x + 5}
                  y="16"
                  width="10"
                  height="6"
                  rx="2"
                  className={accentSoft}
                />
                <rect
                  x={x + 19}
                  y="16"
                  width="12"
                  height="5"
                  rx="1.5"
                  className={accent}
                />
                <rect
                  x={x + 5}
                  y="27"
                  width="24"
                  height="4"
                  rx="1.5"
                  className={line}
                />
                <rect
                  x={x + 5}
                  y="34"
                  width="22"
                  height="2.5"
                  rx="1"
                  className={block}
                />
                <rect
                  x={x + 5}
                  y="42"
                  width="26"
                  height="7"
                  rx="2"
                  className={block}
                />
              </g>
            ))}
            {displayMode === "load-more" && (
              <rect
                x="50"
                y="59"
                width="40"
                height="9"
                rx="4"
                className={accent}
              />
            )}
          </>
        );
      }

      case "steps": {
        if (
          layoutVariant === "alternating" ||
          layoutVariant === "sticky-sidebar"
        ) {
          return (
            <>
              {[12, 31, 50].map((y, idx) => (
                <g key={y}>
                  <rect
                    x="14"
                    y={y}
                    width="112"
                    height="15"
                    rx="3.5"
                    className={`${muted} ${frameStroke}`}
                    strokeWidth="0.9"
                  />
                  <rect
                    x="19"
                    y={y + 3.5}
                    width="10"
                    height="8"
                    rx="2.5"
                    className={accent}
                  />
                  <rect
                    x="34"
                    y={y + 5}
                    width={44 + idx * 8}
                    height="4.5"
                    rx="1.5"
                    className={line}
                  />
                </g>
              ))}
            </>
          );
        }
        return (
          <>
            {[10, 43, 76, 109].map((x) => (
              <g key={x}>
                <rect
                  x={x}
                  y="18"
                  width="22"
                  height="40"
                  rx="4"
                  className={`${muted} ${frameStroke}`}
                  strokeWidth="0.9"
                />
                <rect
                  x={x + 5}
                  y="23"
                  width="12"
                  height="10"
                  rx="3"
                  className={accent}
                />
                <rect
                  x={x + 4}
                  y="38"
                  width="14"
                  height="3.5"
                  rx="1.5"
                  className={line}
                />
                <rect
                  x={x + 4}
                  y="45"
                  width="14"
                  height="2.5"
                  rx="1"
                  className={block}
                />
              </g>
            ))}
          </>
        );
      }

      case "tabs": {
        if (displayMode === "tabs-side") {
          return (
            <>
              <rect
                x="10"
                y="14"
                width="36"
                height="12"
                rx="3"
                className={accent}
              />
              <rect
                x="10"
                y="30"
                width="36"
                height="12"
                rx="3"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.8"
              />
              <rect
                x="10"
                y="46"
                width="36"
                height="12"
                rx="3"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.8"
              />
              <rect
                x="52"
                y="14"
                width="78"
                height="44"
                rx="4"
                className={`${muted} ${strokeAccent}`}
                strokeWidth="1"
              />
              <rect
                x="60"
                y="24"
                width="44"
                height="6"
                rx="2"
                className={line}
              />
              <rect
                x="60"
                y="35"
                width="60"
                height="3.5"
                rx="1.5"
                className={block}
              />
              <rect
                x="60"
                y="42"
                width="52"
                height="3.5"
                rx="1.5"
                className={block}
              />
            </>
          );
        }
        return (
          <>
            <rect
              x="14"
              y="12"
              width="30"
              height="10"
              rx="3"
              className={accent}
            />
            <rect
              x="48"
              y="12"
              width="30"
              height="10"
              rx="3"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.8"
            />
            <rect
              x="82"
              y="12"
              width="30"
              height="10"
              rx="3"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.8"
            />
            <rect
              x="14"
              y="26"
              width="112"
              height="38"
              rx="4"
              className={`${muted} ${strokeAccent}`}
              strokeWidth="1"
            />
            <rect x="24" y="35" width="48" height="6" rx="2" className={line} />
            <rect
              x="24"
              y="45"
              width="84"
              height="3.5"
              rx="1.5"
              className={block}
            />
            <rect
              x="24"
              y="52"
              width="68"
              height="3.5"
              rx="1.5"
              className={block}
            />
          </>
        );
      }

      case "cases": {
        if (displayMode === "double-slider") {
          return (
            <>
              <rect
                x="16"
                y="8"
                width="108"
                height="38"
                rx="4"
                className={`${muted} ${strokeAccent}`}
                strokeWidth="1"
              />
              <rect
                x="28"
                y="22"
                width="42"
                height="6"
                rx="2"
                className={line}
              />
              <rect
                x="28"
                y="31"
                width="28"
                height="4"
                rx="1.5"
                className={accentSoft}
              />
              {[16, 44, 72, 100].map((x, idx) => (
                <rect
                  key={x}
                  x={x}
                  y="51"
                  width="24"
                  height="15"
                  rx="2.5"
                  className={idx === 0 ? accent : muted}
                />
              ))}
            </>
          );
        }
        return (
          <>
            <rect
              x="26"
              y="9"
              width="24"
              height="7"
              rx="3.5"
              className={accent}
            />
            <rect
              x="55"
              y="9"
              width="24"
              height="7"
              rx="3.5"
              className={block}
            />
            <rect
              x="84"
              y="9"
              width="24"
              height="7"
              rx="3.5"
              className={block}
            />
            {[10, 52, 94].map((x) => (
              <g key={x}>
                <rect
                  x={x}
                  y="22"
                  width="36"
                  height="42"
                  rx="4"
                  className={`${muted} ${frameStroke}`}
                  strokeWidth="0.9"
                />
                <rect
                  x={x + 3}
                  y="25"
                  width="30"
                  height="22"
                  rx="2.5"
                  className={accentSoft}
                />
                <rect
                  x={x + 4}
                  y="51"
                  width="22"
                  height="3.5"
                  rx="1.5"
                  className={line}
                />
                <rect
                  x={x + 4}
                  y="57"
                  width="16"
                  height="3"
                  rx="1"
                  className={accent}
                />
              </g>
            ))}
          </>
        );
      }

      case "video": {
        if (displayMode === "video-slider") {
          return (
            <>
              {[10, 52, 94].map((x, idx) => (
                <g key={x}>
                  <rect
                    x={x}
                    y="16"
                    width="36"
                    height="44"
                    rx="4"
                    className={`${muted} ${idx === 1 ? strokeAccent : frameStroke}`}
                    strokeWidth="1"
                  />
                  <circle cx={x + 18} cy="38" r="7" className={accent} />
                  <path
                    d={`M${x + 16} 34.5 L${x + 22} 38 L${x + 16} 41.5 Z`}
                    className="fill-zinc-950"
                  />
                </g>
              ))}
            </>
          );
        }
        return (
          <>
            <rect
              x="18"
              y="11"
              width="104"
              height="54"
              rx="6"
              className={`${muted} ${strokeAccent}`}
              strokeWidth="1.1"
            />
            <circle cx="70" cy="38" r="11" className={accent} />
            <path d="M67 32.5 L77 38 L67 43.5 Z" className="fill-zinc-950" />
            <rect
              x="28"
              y="55"
              width="84"
              height="3"
              rx="1.5"
              className={block}
            />
            <rect
              x="28"
              y="55"
              width="38"
              height="3"
              rx="1.5"
              className={accent}
            />
          </>
        );
      }

      case "pricing": {
        if (layoutVariant === "alternating") {
          return (
            <>
              <rect
                x="44"
                y="8"
                width="52"
                height="6"
                rx="2"
                className={line}
              />
              {[19, 36, 53].map((y, idx) => (
                <g key={y}>
                  <rect
                    x="12"
                    y={y}
                    width="116"
                    height="13"
                    rx="3.5"
                    className={`${muted} ${idx === 1 ? strokeAccent : frameStroke}`}
                    strokeWidth="1"
                  />
                  <rect
                    x="18"
                    y={y + 4.5}
                    width="26"
                    height="4"
                    rx="1.5"
                    className={line}
                  />
                  <rect
                    x="78"
                    y={y + 4.5}
                    width="16"
                    height="4"
                    rx="1.5"
                    className={accent}
                  />
                  <rect
                    x="102"
                    y={y + 3}
                    width="20"
                    height="7"
                    rx="2.5"
                    className={idx === 1 ? accent : block}
                  />
                </g>
              ))}
            </>
          );
        }
        return (
          <>
            <rect
              x="44"
              y="8"
              width="52"
              height="5.5"
              rx="2"
              className={line}
            />
            {[10, 52, 94].map((x, idx) => (
              <g key={x}>
                <rect
                  x={x}
                  y="18"
                  width="36"
                  height="50"
                  rx="4"
                  className={`${muted} ${idx === 1 ? strokeAccent : frameStroke}`}
                  strokeWidth={idx === 1 ? "1.3" : "0.9"}
                />
                <rect
                  x={x + 6}
                  y="24"
                  width="18"
                  height="3.5"
                  rx="1.5"
                  className={line}
                />
                <rect
                  x={x + 6}
                  y="30"
                  width="14"
                  height="5"
                  rx="1.5"
                  className={accent}
                />
                <rect
                  x={x + 6}
                  y="39"
                  width="24"
                  height="2.5"
                  rx="1"
                  className={block}
                />
                <rect
                  x={x + 6}
                  y="44"
                  width="20"
                  height="2.5"
                  rx="1"
                  className={block}
                />
                <rect
                  x={x + 6}
                  y="54"
                  width="24"
                  height="8"
                  rx="2.5"
                  className={idx === 1 ? accent : block}
                />
              </g>
            ))}
          </>
        );
      }

      case "comparison": {
        return (
          <>
            <rect
              x="12"
              y="12"
              width="54"
              height="52"
              rx="4.5"
              className={`${muted} ${strokeAccent}`}
              strokeWidth="1.2"
            />
            <rect
              x="20"
              y="20"
              width="28"
              height="5"
              rx="1.5"
              className={accent}
            />
            {[31, 41, 51].map((y) => (
              <g key={y}>
                <circle cx="22" cy={y} r="2.2" className="fill-emerald-400" />
                <rect
                  x="28"
                  y={y - 1.5}
                  width="30"
                  height="3"
                  rx="1"
                  className={line}
                />
              </g>
            ))}
            <rect
              x="74"
              y="12"
              width="54"
              height="52"
              rx="4.5"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.9"
            />
            <rect
              x="82"
              y="20"
              width="28"
              height="5"
              rx="1.5"
              className={line}
            />
            {[31, 41, 51].map((y) => (
              <g key={y}>
                <circle cx="84" cy={y} r="2.2" className="fill-rose-400/70" />
                <rect
                  x="90"
                  y={y - 1.5}
                  width="30"
                  height="3"
                  rx="1"
                  className={block}
                />
              </g>
            ))}
          </>
        );
      }

      case "testimonials": {
        if (displayMode === "center-slider") {
          return (
            <>
              <rect
                x="8"
                y="20"
                width="28"
                height="36"
                rx="4"
                className={`${muted} opacity-60`}
              />
              <rect
                x="40"
                y="12"
                width="60"
                height="50"
                rx="5"
                className={`${muted} ${strokeAccent}`}
                strokeWidth="1.3"
              />
              <rect
                x="50"
                y="21"
                width="24"
                height="3.5"
                rx="1.5"
                className="fill-amber-400"
              />
              <rect
                x="50"
                y="30"
                width="40"
                height="3.5"
                rx="1.5"
                className={line}
              />
              <rect
                x="50"
                y="37"
                width="32"
                height="3.5"
                rx="1.5"
                className={block}
              />
              <circle cx="53" cy="51" r="3.5" className={accent} />
              <rect
                x="60"
                y="49.5"
                width="22"
                height="3.5"
                rx="1.5"
                className={line}
              />
              <rect
                x="104"
                y="20"
                width="28"
                height="36"
                rx="4"
                className={`${muted} opacity-60`}
              />
            </>
          );
        }
        if (displayMode === "slider" || displayMode === "carousel") {
          return (
            <>
              {[10, 52, 94].map((x) => (
                <g key={x}>
                  <rect
                    x={x}
                    y="14"
                    width="36"
                    height="42"
                    rx="4"
                    className={`${muted} ${frameStroke}`}
                    strokeWidth="0.9"
                  />
                  <rect
                    x={x + 5}
                    y="20"
                    width="18"
                    height="3"
                    rx="1"
                    className="fill-amber-400"
                  />
                  <rect
                    x={x + 5}
                    y="28"
                    width="24"
                    height="3"
                    rx="1"
                    className={block}
                  />
                  <rect
                    x={x + 5}
                    y="34"
                    width="20"
                    height="3"
                    rx="1"
                    className={block}
                  />
                  <circle cx={x + 8} cy="46" r="3" className={accentSoft} />
                  <rect
                    x={x + 14}
                    y="44.5"
                    width="15"
                    height="3"
                    rx="1"
                    className={line}
                  />
                </g>
              ))}
              <circle cx="62" cy="64" r="2" className={accent} />
              <circle cx="70" cy="64" r="2" className={block} />
              <circle cx="78" cy="64" r="2" className={block} />
            </>
          );
        }
        return (
          <>
            <rect x="42" y="9" width="56" height="6" rx="2" className={line} />
            {[10, 52, 94].map((x) => (
              <g key={x}>
                <rect
                  x={x}
                  y="21"
                  width="36"
                  height="44"
                  rx="4"
                  className={`${muted} ${frameStroke}`}
                  strokeWidth="0.9"
                />
                <rect
                  x={x + 6}
                  y="27"
                  width="18"
                  height="3.5"
                  rx="1.5"
                  className="fill-amber-400"
                />
                <rect
                  x={x + 6}
                  y="34"
                  width="24"
                  height="3"
                  rx="1.5"
                  className={block}
                />
                <rect
                  x={x + 6}
                  y="40"
                  width="20"
                  height="3"
                  rx="1.5"
                  className={block}
                />
                <circle cx={x + 9} cy="55" r="3.5" className={accentSoft} />
                <rect
                  x={x + 15}
                  y="53.5"
                  width="15"
                  height="3"
                  rx="1.5"
                  className={line}
                />
              </g>
            ))}
          </>
        );
      }

      case "team": {
        return (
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
                <circle cx={x + 8} cy="59" r="2" className={block} />
                <circle cx={x + 14} cy="59" r="2" className={block} />
              </g>
            ))}
          </>
        );
      }

      case "faq": {
        return (
          <>
            <rect x="48" y="8" width="44" height="6" rx="2" className={line} />
            <rect
              x="18"
              y="18"
              width="104"
              height="21"
              rx="3.5"
              className={`${muted} ${strokeAccent}`}
              strokeWidth="1"
            />
            <rect
              x="24"
              y="23"
              width="52"
              height="4"
              rx="1.5"
              className={line}
            />
            <rect
              x="24"
              y="30"
              width="84"
              height="3.5"
              rx="1.5"
              className={block}
            />
            <rect
              x="18"
              y="42"
              width="104"
              height="11"
              rx="3"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.9"
            />
            <rect
              x="24"
              y="46"
              width="48"
              height="3.5"
              rx="1.5"
              className={line}
            />
            <rect
              x="18"
              y="56"
              width="104"
              height="11"
              rx="3"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.9"
            />
            <rect
              x="24"
              y="60"
              width="56"
              height="3.5"
              rx="1.5"
              className={line}
            />
          </>
        );
      }

      case "cta": {
        return (
          <>
            <rect
              x="12"
              y="14"
              width="116"
              height="48"
              rx="6"
              className={`${muted} ${strokeAccent}`}
              strokeWidth="1.2"
            />
            <rect
              x="38"
              y="23"
              width="64"
              height="6.5"
              rx="2"
              className={line}
            />
            <rect
              x="46"
              y="33"
              width="48"
              height="4"
              rx="1.5"
              className={block}
            />
            <rect
              x="44"
              y="43"
              width="24"
              height="9"
              rx="3"
              className={accent}
            />
            <rect
              x="72"
              y="43"
              width="24"
              height="9"
              rx="3"
              className={block}
            />
          </>
        );
      }

      case "contact": {
        if (
          displayMode === "split-contacts" ||
          layoutVariant === "split-left" ||
          layoutVariant === "split-right"
        ) {
          return (
            <>
              <rect
                x="12"
                y="18"
                width="46"
                height="6"
                rx="2"
                className={line}
              />
              <rect
                x="12"
                y="28"
                width="40"
                height="4"
                rx="1.5"
                className={block}
              />
              <rect
                x="12"
                y="35"
                width="34"
                height="4"
                rx="1.5"
                className={accentSoft}
              />
              <rect
                x="68"
                y="12"
                width="60"
                height="52"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="1"
              />
              <rect
                x="74"
                y="18"
                width="48"
                height="8"
                rx="2"
                className={block}
              />
              <rect
                x="74"
                y="29"
                width="48"
                height="8"
                rx="2"
                className={block}
              />
              <rect
                x="74"
                y="40"
                width="48"
                height="10"
                rx="2"
                className={block}
              />
              <rect
                x="74"
                y="53"
                width="48"
                height="7"
                rx="2.5"
                className={accent}
              />
            </>
          );
        }
        return (
          <>
            <rect
              x="36"
              y="10"
              width="68"
              height="56"
              rx="4"
              className={`${muted} ${frameStroke}`}
              strokeWidth="1"
            />
            <rect
              x="44"
              y="17"
              width="52"
              height="8"
              rx="2"
              className={block}
            />
            <rect
              x="44"
              y="28"
              width="52"
              height="8"
              rx="2"
              className={block}
            />
            <rect
              x="44"
              y="39"
              width="52"
              height="12"
              rx="2"
              className={block}
            />
            <rect
              x="44"
              y="54"
              width="52"
              height="7"
              rx="2.5"
              className={accent}
            />
          </>
        );
      }

      case "footer": {
        const mode = footerOptions?.layoutMode ?? "columns";
        if (mode === "compact") {
          return (
            <>
              <rect
                x="8"
                y="24"
                width="124"
                height="28"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="1"
              />
              <rect
                x="14"
                y="34"
                width="18"
                height="6"
                rx="2"
                className={accent}
              />
              <rect
                x="44"
                y="35.5"
                width="12"
                height="3.5"
                rx="1.5"
                className={line}
              />
              <rect
                x="60"
                y="35.5"
                width="12"
                height="3.5"
                rx="1.5"
                className={line}
              />
              <rect
                x="76"
                y="35.5"
                width="12"
                height="3.5"
                rx="1.5"
                className={line}
              />
              <circle cx="112" cy="37" r="3.5" className={block} />
              <circle cx="122" cy="37" r="3.5" className={block} />
            </>
          );
        }
        return (
          <>
            <rect
              x="8"
              y="12"
              width="124"
              height="52"
              rx="4"
              className={`${muted} ${frameStroke}`}
              strokeWidth="1"
            />
            <rect
              x="15"
              y="19"
              width="16"
              height="5"
              rx="2"
              className={accent}
            />
            <rect
              x="15"
              y="27"
              width="24"
              height="3"
              rx="1"
              className={block}
            />
            <rect
              x="15"
              y="33"
              width="20"
              height="3"
              rx="1"
              className={block}
            />
            {[49, 73, 97].map((x) => (
              <g key={x}>
                <rect
                  x={x}
                  y="19"
                  width="16"
                  height="4"
                  rx="1.5"
                  className={line}
                />
                <rect
                  x={x}
                  y="26"
                  width="14"
                  height="2.5"
                  rx="1"
                  className={block}
                />
                <rect
                  x={x}
                  y="31"
                  width="16"
                  height="2.5"
                  rx="1"
                  className={block}
                />
                <rect
                  x={x}
                  y="36"
                  width="12"
                  height="2.5"
                  rx="1"
                  className={block}
                />
              </g>
            ))}
            <rect
              x="15"
              y="53"
              width="110"
              height="4"
              rx="1.5"
              className={block}
            />
          </>
        );
      }
    }
  };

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
      {renderShape()}
    </svg>
  );
}
