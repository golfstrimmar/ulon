"use client";
import React from "react";
import type { WireframeRenderProps } from "./wireframeTypes";

export function renderConversionWireframe(props: WireframeRenderProps): React.ReactNode {
  const { type, layoutVariant, displayMode, heroAsSlider, headerOptions, footerOptions, accent, accentSoft, strokeAccent, block, muted, line, frameStroke } = props;
  switch (type) {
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

      case "lead-magnet": {
        return (
          <>
            <rect
              x="12"
              y="12"
              width="116"
              height="52"
              rx="5"
              className={`${muted} ${frameStroke}`}
              strokeWidth="1"
            />
            <rect
              x="18"
              y="18"
              width="44"
              height="40"
              rx="3"
              className={accentSoft}
            />
            <rect
              x="24"
              y="25"
              width="24"
              height="5"
              rx="1.5"
              className={accent}
            />
            <rect x="24" y="34" width="30" height="3" rx="1" className={line} />
            <rect
              x="70"
              y="24"
              width="50"
              height="10"
              rx="2.5"
              className={block}
            />
            <rect
              x="70"
              y="39"
              width="50"
              height="11"
              rx="3"
              className={accent}
            />
          </>
        );
      }

      case "countdown": {
        return (
          <>
            <rect
              x="10"
              y="16"
              width="120"
              height="44"
              rx="5"
              className={`${muted} ${strokeAccent}`}
              strokeWidth="1"
            />
            {[18, 38, 58, 78].map((x) => (
              <g key={x}>
                <rect
                  x={x}
                  y="24"
                  width="16"
                  height="24"
                  rx="3"
                  className={accentSoft}
                />
                <rect
                  x={x + 3}
                  y="29"
                  width="10"
                  height="7"
                  rx="1.5"
                  className={accent}
                />
                <rect
                  x={x + 4}
                  y="40"
                  width="8"
                  height="2.5"
                  rx="1"
                  className={line}
                />
              </g>
            ))}
            <rect
              x="100"
              y="31"
              width="23"
              height="12"
              rx="3"
              className={accent}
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

    default: return null;
  }
}
