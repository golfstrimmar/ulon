"use client";
import React from "react";
import type { WireframeRenderProps } from "./wireframeTypes";

export function renderChromeWireframe(props: WireframeRenderProps): React.ReactNode {
  const { type, layoutVariant, displayMode, heroAsSlider, headerOptions, footerOptions, accent, accentSoft, strokeAccent, block, muted, line, frameStroke } = props;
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
    default: return null;
  }
}
