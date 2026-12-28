"use client";
import React from "react";
import type { WireframeRenderProps } from "./wireframeTypes";

export function renderShowcaseWireframe(props: WireframeRenderProps): React.ReactNode {
  const { type, layoutVariant, displayMode, heroAsSlider, headerOptions, footerOptions, accent, accentSoft, strokeAccent, block, muted, line, frameStroke } = props;
  switch (type) {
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

      case "blog": {
        return (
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
                <rect
                  x={x + 3}
                  y="14"
                  width="30"
                  height="19"
                  rx="2.5"
                  className={accentSoft}
                />
                <rect
                  x={x + 4}
                  y="37"
                  width="12"
                  height="4"
                  rx="1.5"
                  className={accent}
                />
                <rect
                  x={x + 4}
                  y="45"
                  width="26"
                  height="3.5"
                  rx="1.5"
                  className={line}
                />
                <rect
                  x={x + 4}
                  y="52"
                  width="22"
                  height="2.5"
                  rx="1"
                  className={block}
                />
              </g>
            ))}
          </>
        );
      }

      case "pricing": {
        if (displayMode === "feature-matrix") {
          return (
            <>
              <rect
                x="12"
                y="11"
                width="116"
                height="54"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="1"
              />
              <rect
                x="68"
                y="11"
                width="26"
                height="54"
                className={accentSoft}
              />
              {[24, 36, 48].map((y) => (
                <g key={y}>
                  <line
                    x1="12"
                    y1={y}
                    x2="128"
                    y2={y}
                    className={frameStroke}
                    strokeWidth="0.8"
                  />
                  <rect
                    x="18"
                    y={y + 4}
                    width="32"
                    height="3.5"
                    rx="1"
                    className={line}
                  />
                  <circle cx="58" cy={y + 5.5} r="2" className={block} />
                  <circle cx="81" cy={y + 5.5} r="2" className={accent} />
                  <circle cx="110" cy={y + 5.5} r="2" className={accent} />
                </g>
              ))}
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

      case "calculator": {
        if (displayMode === "calculator-estimator") {
          return (
            <>
              <rect
                x="10"
                y="12"
                width="68"
                height="52"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              <rect x="16" y="19" width="32" height="3" rx="1" className={line} />
              <rect x="16" y="25" width="54" height="3" rx="1.5" className={block} />
              <rect x="16" y="25" width="28" height="3" rx="1.5" className={accent} />
              <circle cx="44" cy="26.5" r="3" className={accent} />
              {[36, 46, 55].map((y, idx) => (
                <g key={y}>
                  <rect
                    x="16"
                    y={y}
                    width="6"
                    height="6"
                    rx="1.5"
                    className={idx === 0 ? accent : block}
                  />
                  <rect x="25" y={y + 1.5} width="34" height="3" rx="1" className={line} />
                </g>
              ))}
              <rect
                x="84"
                y="12"
                width="46"
                height="52"
                rx="4"
                className={`${muted} ${strokeAccent}`}
                strokeWidth="1.2"
              />
              <rect x="92" y="20" width="28" height="9" rx="2" className={accent} />
              <rect x="92" y="34" width="24" height="5" rx="2" className={accentSoft} />
              <rect x="92" y="48" width="30" height="9" rx="2.5" className={accent} />
            </>
          );
        }
        if (displayMode === "calculator-ads") {
          return (
            <>
              <rect
                x="10"
                y="12"
                width="64"
                height="52"
                rx="4"
                className={`${muted} ${frameStroke}`}
                strokeWidth="0.9"
              />
              {[20, 34, 48].map((y, idx) => (
                <g key={y}>
                  <rect x="16" y={y - 3} width="26" height="2.5" rx="1" className={line} />
                  <rect x="16" y={y + 2} width="50" height="2.5" rx="1.2" className={block} />
                  <rect
                    x="16"
                    y={y + 2}
                    width={idx === 0 ? "32" : idx === 1 ? "18" : "26"}
                    height="2.5"
                    rx="1.2"
                    className={accent}
                  />
                  <circle cx={idx === 0 ? 48 : idx === 1 ? 34 : 42} cy={y + 3.2} r="3" className={accent} />
                </g>
              ))}
              <rect
                x="80"
                y="12"
                width="50"
                height="52"
                rx="4"
                className={`${muted} ${strokeAccent}`}
                strokeWidth="1.2"
              />
              <rect x="86" y="18" width="32" height="8" rx="2" className={accent} />
              {[86, 99, 112].map((x) => (
                <rect key={x} x={x} y="31" width="11" height="12" rx="2" className={accentSoft} />
              ))}
              <rect x="86" y="48" width="38" height="9" rx="2.5" className={accent} />
            </>
          );
        }
        return (
          <>
            <rect
              x="10"
              y="12"
              width="68"
              height="52"
              rx="4"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.9"
            />
            {[24, 44].map((y, idx) => (
              <g key={y}>
                <rect
                  x="16"
                  y={y - 5}
                  width="28"
                  height="3"
                  rx="1"
                  className={line}
                />
                <rect
                  x="16"
                  y={y + 2}
                  width="54"
                  height="3"
                  rx="1.5"
                  className={block}
                />
                <rect
                  x="16"
                  y={y + 2}
                  width={idx === 0 ? "32" : "22"}
                  height="3"
                  rx="1.5"
                  className={accent}
                />
                <circle
                  cx={idx === 0 ? 48 : 38}
                  cy={y + 3.5}
                  r="3.5"
                  className={accent}
                />
              </g>
            ))}
            <rect
              x="84"
              y="12"
              width="46"
              height="52"
              rx="4"
              className={`${muted} ${strokeAccent}`}
              strokeWidth="1.2"
            />
            <rect
              x="92"
              y="24"
              width="28"
              height="9"
              rx="2"
              className={accent}
            />
            <rect
              x="92"
              y="39"
              width="30"
              height="3"
              rx="1"
              className={block}
            />
            <rect
              x="92"
              y="48"
              width="30"
              height="9"
              rx="2.5"
              className={accent}
            />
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

    default: return null;
  }
}
