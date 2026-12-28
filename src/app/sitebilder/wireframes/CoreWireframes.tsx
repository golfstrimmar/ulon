"use client";
import React from "react";
import type { WireframeRenderProps } from "./wireframeTypes";

export function renderCoreWireframe(props: WireframeRenderProps): React.ReactNode {
  const { type, layoutVariant, displayMode, heroAsSlider, headerOptions, footerOptions, accent, accentSoft, strokeAccent, block, muted, line, frameStroke } = props;
  switch (type) {
      case "logos": {
        return (
          <>
            <rect
              x="44"
              y="12"
              width="52"
              height="4.5"
              rx="2"
              className={line}
            />
            {[10, 36, 62, 88, 114].map((x, i) => (
              <g key={x}>
                <rect
                  x={x}
                  y="27"
                  width="20"
                  height="22"
                  rx="3.5"
                  className={`${muted} ${frameStroke}`}
                  strokeWidth="0.8"
                />
                <circle
                  cx={x + 10}
                  cy="35"
                  r="3.2"
                  className={
                    i === 2 && displayMode === "logos-marquee"
                      ? accent
                      : accentSoft
                  }
                />
                <rect
                  x={x + 4}
                  y="42"
                  width="12"
                  height="2.5"
                  rx="1"
                  className={line}
                />
              </g>
            ))}
          </>
        );
      }

      case "stats": {
        if (displayMode === "kpi-strip") {
          return (
            <>
              <line
                x1="10"
                y1="16"
                x2="130"
                y2="16"
                className={frameStroke}
                strokeWidth="1"
              />
              <line
                x1="10"
                y1="60"
                x2="130"
                y2="60"
                className={frameStroke}
                strokeWidth="1"
              />
              {[12, 42, 72, 102].map((x, idx) => (
                <g key={x}>
                  <rect
                    x={x + 2}
                    y="23"
                    width="22"
                    height="12"
                    rx="2"
                    className={accent}
                  />
                  <rect
                    x={x + 2}
                    y="40"
                    width="20"
                    height="3.5"
                    rx="1.5"
                    className={line}
                  />
                  <rect
                    x={x + 2}
                    y="47"
                    width="16"
                    height="2.5"
                    rx="1"
                    className={block}
                  />
                  {idx < 3 && (
                    <line
                      x1={x + 28}
                      y1="20"
                      x2={x + 28}
                      y2="56"
                      className={frameStroke}
                      strokeWidth="0.9"
                    />
                  )}
                </g>
              ))}
            </>
          );
        }
        if (displayMode === "spotlight") {
          return (
            <>
              <rect
                x="10"
                y="12"
                width="54"
                height="52"
                rx="4.5"
                className={`${muted} ${strokeAccent}`}
                strokeWidth="1.2"
              />
              <rect
                x="18"
                y="24"
                width="34"
                height="13"
                rx="2.5"
                className={accent}
              />
              <rect
                x="18"
                y="43"
                width="38"
                height="4"
                rx="1.5"
                className={line}
              />
              {[12, 31, 50].map((y) => (
                <g key={y}>
                  <rect
                    x="70"
                    y={y}
                    width="60"
                    height="14"
                    rx="3.5"
                    className={`${muted} ${frameStroke}`}
                    strokeWidth="0.9"
                  />
                  <rect
                    x="75"
                    y={y + 5}
                    width="24"
                    height="4"
                    rx="1.5"
                    className={line}
                  />
                  <rect
                    x="108"
                    y={y + 4}
                    width="16"
                    height="6"
                    rx="1.5"
                    className={accent}
                  />
                </g>
              ))}
            </>
          );
        }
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

      case "story": {
        return (
          <>
            <rect
              x="16"
              y="11"
              width="108"
              height="54"
              rx="4.5"
              className={`${muted} ${frameStroke}`}
              strokeWidth="1"
            />
            <rect
              x="16"
              y="11"
              width="3.5"
              height="54"
              rx="1.5"
              className={accent}
            />
            <rect
              x="26"
              y="20"
              width="84"
              height="4.5"
              rx="1.5"
              className={line}
            />
            <rect
              x="26"
              y="28"
              width="76"
              height="4"
              rx="1.5"
              className={block}
            />
            <rect
              x="26"
              y="36"
              width="54"
              height="4"
              rx="1.5"
              className={block}
            />
            {displayMode !== "story-quote" && (
              <rect
                x="26"
                y="44"
                width="34"
                height="6"
                rx="2"
                className={accentSoft}
              />
            )}
            <circle cx="31" cy="57" r="4" className={accent} />
            <rect
              x="38"
              y="55.5"
              width="28"
              height="3"
              rx="1"
              className={line}
            />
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

      case "integrations": {
        return (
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
                    strokeWidth="0.8"
                  />
                  <rect
                    x={x + 5}
                    y={y + 5}
                    width="7"
                    height="7"
                    rx="1.5"
                    className={accent}
                  />
                  <rect
                    x={x + 20}
                    y={y + 6}
                    width="11"
                    height="4.5"
                    rx="1.5"
                    className={accentSoft}
                  />
                  <rect
                    x={x + 5}
                    y={y + 16}
                    width="22"
                    height="3"
                    rx="1"
                    className={line}
                  />
                </g>
              )),
            )}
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

      case "roadmap": {
        if (displayMode === "timeline-horizontal") {
          return (
            <>
              {[10, 52, 94].map((x, idx) => (
                <g key={x}>
                  <rect
                    x={x}
                    y="15"
                    width="36"
                    height="46"
                    rx="4"
                    className={`${muted} ${idx === 0 ? strokeAccent : frameStroke}`}
                    strokeWidth="1"
                  />
                  <rect
                    x={x + 5}
                    y="21"
                    width="14"
                    height="4"
                    rx="1.5"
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
                    width="20"
                    height="3"
                    rx="1"
                    className={block}
                  />
                </g>
              ))}
            </>
          );
        }
        return (
          <>
            <line
              x1="22"
              y1="12"
              x2="22"
              y2="64"
              className={strokeAccent}
              strokeWidth="1.4"
            />
            {[12, 31, 50].map((y, idx) => (
              <g key={y}>
                <circle
                  cx="22"
                  cy={y + 7}
                  r="3"
                  className={idx === 0 ? accent : block}
                />
                <rect
                  x="30"
                  y={y}
                  width="96"
                  height="15"
                  rx="3.5"
                  className={`${muted} ${frameStroke}`}
                  strokeWidth="0.9"
                />
                <rect
                  x="36"
                  y={y + 5}
                  width="18"
                  height="4.5"
                  rx="1.5"
                  className={accentSoft}
                />
                <rect
                  x="60"
                  y={y + 5.5}
                  width="52"
                  height="4"
                  rx="1.5"
                  className={line}
                />
              </g>
            ))}
          </>
        );
      }

    default: return null;
  }
}
