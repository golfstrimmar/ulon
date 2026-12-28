"use client";

import React from "react";
import type {
  SectionDisplayMode,
  SectionLayoutVariant,
} from "@/actions/generateAiSiteAction";
import type { HeaderBuilderOptions } from "@/actions/ai/builders/header/headerTemplateBuilder";
import type { FooterBuilderOptions } from "@/actions/ai/builders/footer/footerTemplateBuilder";
import type {
  EcommerceContentBlockType,
  EcommerceDisplayMode,
} from "@/actions/ai/builders/ecommerce/ecommerceTypes";
import { renderChromeWireframe } from "../wireframes/ChromeWireframes";

interface EcommerceWireframePreviewProps {
  type: EcommerceContentBlockType | "header" | "footer";
  layoutVariant?: SectionLayoutVariant;
  displayMode?: EcommerceDisplayMode | SectionDisplayMode;
  headerOptions?: HeaderBuilderOptions;
  footerOptions?: FooterBuilderOptions;
  compact?: boolean;
  active?: boolean;
}

export function EcommerceWireframePreview({
  type,
  layoutVariant = "auto",
  displayMode = "default",
  headerOptions,
  footerOptions,
  compact = false,
  active = false,
}: EcommerceWireframePreviewProps) {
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
  } else if (type === "ecom-announcement-bar") {
    shape = (
      <>
        <rect x="8" y="25" width="124" height="24" rx="4" className={accent} />
        <rect
          x="24"
          y="34"
          width="58"
          height="5"
          rx="1.5"
          className="fill-white/90"
        />
        <rect
          x="88"
          y="32"
          width="28"
          height="9"
          rx="2.5"
          className="fill-zinc-950/60"
        />
      </>
    );
  } else if (type === "ecom-header") {
    shape = (
      <>
        <rect
          x="8"
          y="20"
          width="124"
          height="34"
          rx="4"
          className={`${muted} ${frameStroke}`}
          strokeWidth="1"
        />
        <rect x="13" y="32" width="14" height="9" rx="2" className={accent} />
        <rect
          x="32"
          y="31"
          width="46"
          height="11"
          rx="3"
          className="fill-zinc-900 stroke-zinc-700"
          strokeWidth="0.8"
        />
        <circle cx="38" cy="36.5" r="2" className={line} />
        <circle cx="94" cy="36.5" r="4" className={block} />
        <circle cx="106" cy="36.5" r="4" className={block} />
        <rect x="115" y="31" width="12" height="11" rx="3" className={accent} />
        <circle cx="126" cy="31" r="3" className="fill-emerald-400" />
      </>
    );
  } else if (type === "ecom-hero") {
    if (displayMode === "hero-slider-collection") {
      shape = (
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
          <rect x="18" y="20" width="22" height="5" rx="2" className={accent} />
          <rect x="18" y="29" width="58" height="7" rx="2" className={line} />
          <rect
            x="18"
            y="40"
            width="42"
            height="4"
            rx="1.5"
            className={block}
          />
          <rect
            x="18"
            y="49"
            width="24"
            height="8"
            rx="2.5"
            className={accent}
          />
          <circle cx="62" cy="61" r="2" className={accent} />
          <circle cx="70" cy="61" r="2" className={block} />
          <circle cx="78" cy="61" r="2" className={block} />
        </>
      );
    } else {
      shape = (
        <>
          <rect
            x="10"
            y="15"
            width="24"
            height="5"
            rx="2"
            className={accentSoft}
          />
          <rect x="10" y="24" width="56" height="7" rx="2" className={line} />
          <rect
            x="10"
            y="34"
            width="48"
            height="4"
            rx="1.5"
            className={block}
          />
          <rect x="10" y="44" width="26" height="9" rx="3" className={accent} />
          <rect
            x="76"
            y="11"
            width="54"
            height="54"
            rx="4"
            className={`${muted} ${strokeAccent}`}
            strokeWidth="1"
          />
          <rect
            x="81"
            y="16"
            width="44"
            height="28"
            rx="2.5"
            className={accentSoft}
          />
          <rect x="81" y="48" width="24" height="4" rx="1" className={line} />
          <rect
            x="81"
            y="55"
            width="16"
            height="5"
            rx="1.5"
            className={accent}
          />
        </>
      );
    }
  } else if (type === "ecom-category-grid") {
    shape = (
      <>
        {[10, 41, 72, 103].map((x) => (
          <g key={x}>
            <rect
              x={x}
              y="14"
              width="27"
              height="48"
              rx="3.5"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.9"
            />
            <rect
              x={x + 3}
              y="17"
              width="21"
              height="24"
              rx="2"
              className={accentSoft}
            />
            <rect
              x={x + 4}
              y="45"
              width="18"
              height="3.5"
              rx="1"
              className={line}
            />
            <rect
              x={x + 4}
              y="52"
              width="12"
              height="3"
              rx="1"
              className={accent}
            />
          </g>
        ))}
      </>
    );
  } else if (type === "ecom-category-sidebar") {
    shape = (
      <>
        <rect
          x="36"
          y="9"
          width="68"
          height="58"
          rx="4"
          className={`${muted} ${frameStroke}`}
          strokeWidth="1"
        />
        {[16, 26, 36, 46, 56].map((y, idx) => (
          <g key={y}>
            <rect
              x="43"
              y={y}
              width="5"
              height="5"
              rx="1.2"
              className={idx === 0 ? accent : block}
            />
            <rect
              x="51"
              y={y + 0.8}
              width={idx % 2 === 0 ? 34 : 26}
              height="3.5"
              rx="1"
              className={idx === 0 ? accent : line}
            />
            <rect
              x="90"
              y={y + 0.5}
              width="8"
              height="4"
              rx="1.5"
              className={accentSoft}
            />
          </g>
        ))}
      </>
    );
  } else if (type === "ecom-catalog-toolbar") {
    shape = (
      <>
        <rect x="10" y="14" width="38" height="4" rx="1.5" className={line} />
        <rect
          x="10"
          y="24"
          width="120"
          height="20"
          rx="3.5"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        <rect x="15" y="30" width="22" height="7" rx="3" className={accent} />
        <rect
          x="40"
          y="30"
          width="22"
          height="7"
          rx="3"
          className={accentSoft}
        />
        <rect x="94" y="29" width="20" height="9" rx="2" className={block} />
        <rect
          x="117"
          y="29"
          width="8"
          height="9"
          rx="2"
          className={accentSoft}
        />
      </>
    );
  } else if (type === "ecom-filter-sidebar") {
    shape = (
      <>
        <rect
          x="36"
          y="8"
          width="68"
          height="60"
          rx="4"
          className={`${muted} ${strokeAccent}`}
          strokeWidth="1"
        />
        <rect x="43" y="13" width="26" height="3.5" rx="1" className={line} />
        {[20, 27, 34].map((y, idx) => (
          <g key={y}>
            <rect
              x="43"
              y={y}
              width="5"
              height="5"
              rx="1"
              className={idx < 2 ? accent : block}
            />
            <rect
              x="51"
              y={y + 1}
              width="34"
              height="3"
              rx="1"
              className={line}
            />
          </g>
        ))}
        <rect x="43" y="44" width="54" height="3" rx="1.5" className={block} />
        <rect x="43" y="44" width="32" height="3" rx="1.5" className={accent} />
        <circle cx="75" cy="45.5" r="3" className={accent} />
        <circle cx="47" cy="56" r="3.5" className="fill-rose-400" />
        <circle cx="57" cy="56" r="3.5" className={accent} />
        <circle cx="67" cy="56" r="3.5" className="fill-emerald-400" />
      </>
    );
  } else if (
    type === "ecom-top-filter-bar" ||
    type === "ecom-filter-drawer-bar"
  ) {
    shape = (
      <>
        <rect
          x="10"
          y="20"
          width="120"
          height="32"
          rx="4"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        {[16, 44, 72].map((x, idx) => (
          <rect
            key={x}
            x={x}
            y="26"
            width="24"
            height="9"
            rx="2.5"
            className={idx === 0 ? accent : block}
          />
        ))}
        <rect
          x="104"
          y="26"
          width="20"
          height="9"
          rx="2.5"
          className={accentSoft}
        />
        <rect
          x="16"
          y="40"
          width="18"
          height="6"
          rx="3"
          className={accentSoft}
        />
        <rect
          x="37"
          y="40"
          width="22"
          height="6"
          rx="3"
          className={accentSoft}
        />
      </>
    );
  } else if (type === "ecom-product-grid") {
    const cols =
      displayMode === "grid-4col-compact" ? [8, 40, 72, 104] : [10, 52, 94];
    const cw = displayMode === "grid-4col-compact" ? 28 : 36;
    shape = (
      <>
        {cols.map((x, idx) => (
          <g key={x}>
            <rect
              x={x}
              y="10"
              width={cw}
              height="56"
              rx="3.5"
              className={`${muted} ${idx === 0 ? strokeAccent : frameStroke}`}
              strokeWidth="0.9"
            />
            <rect
              x={x + 3}
              y="13"
              width={cw - 6}
              height="22"
              rx="2"
              className={accentSoft}
            />
            <rect
              x={x + 4}
              y="38"
              width={cw - 10}
              height="3.5"
              rx="1"
              className={line}
            />
            <rect
              x={x + 4}
              y="44"
              width="14"
              height="4"
              rx="1"
              className={accent}
            />
            <rect
              x={x + 4}
              y="52"
              width={cw - 8}
              height="9"
              rx="2"
              className={accent}
            />
          </g>
        ))}
      </>
    );
  } else if (type === "ecom-product-list") {
    shape = (
      <>
        {[10, 31, 52].map((y) => (
          <g key={y}>
            <rect
              x="10"
              y={y}
              width="120"
              height="17"
              rx="3"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.9"
            />
            <rect
              x="13"
              y={y + 3}
              width="14"
              height="11"
              rx="2"
              className={accentSoft}
            />
            <rect
              x="31"
              y={y + 4}
              width="42"
              height="3.5"
              rx="1"
              className={line}
            />
            <rect
              x="31"
              y={y + 10}
              width="28"
              height="3"
              rx="1"
              className={block}
            />
            <rect
              x="92"
              y={y + 5}
              width="14"
              height="7"
              rx="1.5"
              className={block}
            />
            <rect
              x="109"
              y={y + 4}
              width="17"
              height="9"
              rx="2"
              className={accent}
            />
          </g>
        ))}
      </>
    );
  } else if (type === "ecom-product-carousel") {
    shape = (
      <>
        <rect x="10" y="10" width="44" height="5" rx="1.5" className={line} />
        <circle cx="116" cy="12.5" r="4" className={block} />
        <circle cx="127" cy="12.5" r="4" className={accent} />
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
            <rect
              x={x + 3}
              y="23"
              width="30"
              height="19"
              rx="2"
              className={accentSoft}
            />
            <rect
              x={x + 4}
              y="46"
              width="22"
              height="3.5"
              rx="1"
              className={line}
            />
            <rect
              x={x + 4}
              y="53"
              width="16"
              height="4"
              rx="1"
              className={accent}
            />
          </g>
        ))}
      </>
    );
  } else if (type === "ecom-product-tabs") {
    shape = (
      <>
        <rect x="26" y="10" width="26" height="7" rx="2.5" className={accent} />
        <rect x="57" y="10" width="26" height="7" rx="2.5" className={block} />
        <rect x="88" y="10" width="26" height="7" rx="2.5" className={block} />
        {[10, 52, 94].map((x) => (
          <g key={x}>
            <rect
              x={x}
              y="22"
              width="36"
              height="44"
              rx="3.5"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.9"
            />
            <rect
              x={x + 3}
              y="25"
              width="30"
              height="18"
              rx="2"
              className={accentSoft}
            />
            <rect
              x={x + 4}
              y="47"
              width="22"
              height="3.5"
              rx="1"
              className={line}
            />
            <rect
              x={x + 4}
              y="54"
              width="16"
              height="4"
              rx="1"
              className={accent}
            />
          </g>
        ))}
      </>
    );
  } else if (type === "ecom-bento-showcase") {
    shape = (
      <>
        <rect
          x="10"
          y="10"
          width="74"
          height="56"
          rx="4"
          className={`${muted} ${strokeAccent}`}
          strokeWidth="1"
        />
        <rect
          x="15"
          y="15"
          width="64"
          height="28"
          rx="2.5"
          className={accentSoft}
        />
        <rect x="16" y="48" width="38" height="5" rx="1.5" className={line} />
        <rect x="16" y="56" width="22" height="5" rx="1.5" className={accent} />
        <rect
          x="88"
          y="10"
          width="42"
          height="26"
          rx="3.5"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        <rect
          x="88"
          y="40"
          width="42"
          height="26"
          rx="3.5"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
      </>
    );
  } else if (type === "ecom-promo-banner") {
    shape = (
      <>
        <rect
          x="10"
          y="16"
          width="120"
          height="44"
          rx="5"
          className={`${muted} ${strokeAccent}`}
          strokeWidth="1.1"
        />
        <rect x="18" y="25" width="46" height="6" rx="1.5" className={line} />
        <rect x="18" y="34" width="38" height="4" rx="1" className={block} />
        <rect
          x="18"
          y="43"
          width="24"
          height="7"
          rx="2"
          className={accentSoft}
        />
        <rect x="94" y="31" width="28" height="13" rx="3" className={accent} />
      </>
    );
  } else if (type === "ecom-flash-deals") {
    shape = (
      <>
        <rect
          x="10"
          y="10"
          width="26"
          height="7"
          rx="2"
          className="fill-rose-500/80"
        />
        <rect
          x="40"
          y="10"
          width="34"
          height="7"
          rx="2"
          className={accentSoft}
        />
        {[10, 52, 94].map((x) => (
          <g key={x}>
            <rect
              x={x}
              y="21"
              width="36"
              height="45"
              rx="3.5"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.9"
            />
            <rect
              x={x + 3}
              y="24"
              width="30"
              height="18"
              rx="2"
              className={accentSoft}
            />
            <rect
              x={x + 4}
              y="46"
              width="20"
              height="4"
              rx="1"
              className={accent}
            />
            <rect
              x={x + 4}
              y="54"
              width="28"
              height="3.5"
              rx="1.5"
              className={block}
            />
            <rect
              x={x + 4}
              y="54"
              width="18"
              height="3.5"
              rx="1.5"
              className="fill-rose-400"
            />
          </g>
        ))}
      </>
    );
  } else if (type === "ecom-bundle-offer") {
    shape = (
      <>
        <rect
          x="10"
          y="12"
          width="74"
          height="52"
          rx="4"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        {[18, 34, 50].map((y, idx) => (
          <g key={y}>
            <rect
              x="16"
              y={y}
              width="6"
              height="6"
              rx="1.5"
              className={idx < 2 ? accent : block}
            />
            <rect
              x="26"
              y={y + 1.5}
              width="34"
              height="3.5"
              rx="1"
              className={line}
            />
            <rect
              x="65"
              y={y + 1}
              width="13"
              height="4"
              rx="1"
              className={accentSoft}
            />
          </g>
        ))}
        <rect
          x="88"
          y="12"
          width="42"
          height="52"
          rx="4"
          className={`${muted} ${strokeAccent}`}
          strokeWidth="1.1"
        />
        <rect x="94" y="22" width="28" height="8" rx="2" className={accent} />
        <rect
          x="94"
          y="34"
          width="22"
          height="4"
          rx="1"
          className="fill-emerald-400/80"
        />
        <rect x="94" y="48" width="30" height="9" rx="2.5" className={accent} />
      </>
    );
  } else if (type === "ecom-lookbook-media") {
    shape = (
      <>
        <rect
          x="20"
          y="9"
          width="100"
          height="58"
          rx="4"
          className={`${accentSoft} ${frameStroke}`}
          strokeWidth="0.9"
        />
        <circle cx="48" cy="28" r="4.5" className={accent} />
        <circle cx="88" cy="36" r="4.5" className={accent} />
        <circle cx="62" cy="50" r="4.5" className={accent} />
      </>
    );
  } else if (type === "ecom-trust-badges") {
    shape = (
      <>
        {[10, 41, 72, 103].map((x) => (
          <g key={x}>
            <rect
              x={x}
              y="16"
              width="27"
              height="44"
              rx="3.5"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.9"
            />
            <circle cx={x + 13.5} cy="29" r="5.5" className={accentSoft} />
            <rect
              x={x + 5}
              y="40"
              width="17"
              height="3.5"
              rx="1"
              className={line}
            />
            <rect
              x={x + 5}
              y="47"
              width="14"
              height="2.5"
              rx="1"
              className={block}
            />
          </g>
        ))}
      </>
    );
  } else if (type === "ecom-newsletter") {
    shape = (
      <>
        <rect
          x="12"
          y="16"
          width="116"
          height="44"
          rx="5"
          className={`${muted} ${strokeAccent}`}
          strokeWidth="1"
        />
        <rect x="20" y="25" width="38" height="5" rx="1.5" className={line} />
        <rect x="20" y="33" width="30" height="4" rx="1" className={accent} />
        <rect x="68" y="31" width="34" height="11" rx="2.5" className={block} />
        <rect
          x="104"
          y="31"
          width="18"
          height="11"
          rx="2.5"
          className={accent}
        />
      </>
    );
  } else if (type === "ecom-product-gallery") {
    shape = (
      <>
        <rect
          x="20"
          y="8"
          width="100"
          height="40"
          rx="4"
          className={`${accentSoft} ${strokeAccent}`}
          strokeWidth="1"
        />
        {[20, 46, 72, 98].map((x, idx) => (
          <rect
            key={x}
            x={x}
            y="52"
            width="22"
            height="14"
            rx="2.5"
            className={idx === 0 ? accent : muted}
          />
        ))}
      </>
    );
  } else if (type === "ecom-product-buybox" || type === "ecom-product-detail") {
    shape = (
      <>
        <rect
          x="24"
          y="9"
          width="92"
          height="58"
          rx="4"
          className={`${muted} ${strokeAccent}`}
          strokeWidth="1"
        />
        <rect x="31" y="15" width="46" height="4.5" rx="1" className={line} />
        <rect x="31" y="23" width="24" height="6" rx="1.5" className={accent} />
        <circle cx="35" cy="36" r="3" className="fill-rose-400" />
        <circle cx="44" cy="36" r="3" className={accent} />
        <circle cx="53" cy="36" r="3" className="fill-emerald-400" />
        <rect
          x="31"
          y="43"
          width="16"
          height="6"
          rx="1.5"
          className={accentSoft}
        />
        <rect x="50" y="43" width="16" height="6" rx="1.5" className={block} />
        <rect x="31" y="53" width="78" height="9" rx="2.5" className={accent} />
      </>
    );
  } else if (
    type === "ecom-product-specs-tabs" ||
    type === "ecom-product-specs-inline"
  ) {
    shape = (
      <>
        <rect x="14" y="10" width="26" height="7" rx="2" className={accent} />
        <rect x="44" y="10" width="26" height="7" rx="2" className={block} />
        <rect
          x="14"
          y="21"
          width="112"
          height="45"
          rx="3.5"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        {[28, 40, 52].map((y) => (
          <g key={y}>
            <line
              x1="20"
              y1={y + 6}
              x2="120"
              y2={y + 6}
              className={frameStroke}
              strokeWidth="0.7"
            />
            <rect
              x="20"
              y={y}
              width="32"
              height="3.5"
              rx="1"
              className={block}
            />
            <rect
              x="78"
              y={y}
              width="40"
              height="3.5"
              rx="1"
              className={line}
            />
          </g>
        ))}
      </>
    );
  } else if (type === "ecom-product-reviews") {
    shape = (
      <>
        <rect
          x="10"
          y="12"
          width="40"
          height="52"
          rx="3.5"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        <rect
          x="16"
          y="18"
          width="20"
          height="7"
          rx="1.5"
          className="fill-amber-400"
        />
        {[31, 39, 47, 55].map((y, idx) => (
          <rect
            key={y}
            x="16"
            y={y}
            width={28 - idx * 5}
            height="3"
            rx="1"
            className={accent}
          />
        ))}
        <rect
          x="55"
          y="12"
          width="75"
          height="24"
          rx="3.5"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        <rect
          x="55"
          y="40"
          width="75"
          height="24"
          rx="3.5"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
      </>
    );
  } else if (type === "ecom-mini-cart-rail" || type === "ecom-order-summary") {
    shape = (
      <>
        <rect
          x="36"
          y="9"
          width="68"
          height="58"
          rx="4"
          className={`${muted} ${strokeAccent}`}
          strokeWidth="1.1"
        />
        <rect x="43" y="15" width="32" height="4" rx="1" className={line} />
        <rect x="43" y="24" width="54" height="3" rx="1" className={block} />
        <rect x="43" y="30" width="54" height="3" rx="1" className={block} />
        <rect
          x="43"
          y="38"
          width="36"
          height="7"
          rx="2"
          className={accentSoft}
        />
        <rect x="82" y="38" width="15" height="7" rx="2" className={block} />
        <rect
          x="43"
          y="51"
          width="54"
          height="10"
          rx="2.5"
          className={accent}
        />
      </>
    );
  } else if (type === "ecom-cart-items") {
    shape = (
      <>
        {[11, 31, 51].map((y) => (
          <g key={y}>
            <rect
              x="12"
              y={y}
              width="116"
              height="16"
              rx="3"
              className={`${muted} ${frameStroke}`}
              strokeWidth="0.9"
            />
            <rect
              x="16"
              y={y + 3}
              width="12"
              height="10"
              rx="1.5"
              className={accentSoft}
            />
            <rect
              x="32"
              y={y + 4}
              width="38"
              height="3.5"
              rx="1"
              className={line}
            />
            <rect
              x="32"
              y={y + 10}
              width="22"
              height="3"
              rx="1"
              className={block}
            />
            <rect
              x="86"
              y={y + 4.5}
              width="18"
              height="7"
              rx="2"
              className={accentSoft}
            />
            <rect
              x="108"
              y={y + 5.5}
              width="14"
              height="5"
              rx="1"
              className={accent}
            />
          </g>
        ))}
      </>
    );
  } else if (type === "ecom-checkout-form") {
    shape = (
      <>
        <rect
          x="16"
          y="9"
          width="108"
          height="58"
          rx="4"
          className={`${muted} ${frameStroke}`}
          strokeWidth="1"
        />
        <rect x="23" y="15" width="28" height="4" rx="1.5" className={accent} />
        <rect x="23" y="23" width="45" height="9" rx="2" className={block} />
        <rect x="72" y="23" width="45" height="9" rx="2" className={block} />
        <rect
          x="23"
          y="36"
          width="94"
          height="11"
          rx="2"
          className={accentSoft}
        />
        <rect
          x="23"
          y="51"
          width="48"
          height="10"
          rx="2.5"
          className={accent}
        />
      </>
    );
  } else if (type === "ecom-compare-table") {
    shape = (
      <>
        <rect
          x="10"
          y="10"
          width="120"
          height="56"
          rx="4"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        <rect x="46" y="10" width="28" height="56" className={accentSoft} />
        <line
          x1="46"
          y1="10"
          x2="46"
          y2="66"
          className={frameStroke}
          strokeWidth="0.8"
        />
        <line
          x1="74"
          y1="10"
          x2="74"
          y2="66"
          className={frameStroke}
          strokeWidth="0.8"
        />
        <line
          x1="102"
          y1="10"
          x2="102"
          y2="66"
          className={frameStroke}
          strokeWidth="0.8"
        />
        {[28, 40, 52].map((y) => (
          <line
            key={y}
            x1="10"
            y1={y}
            x2="130"
            y2={y}
            className={frameStroke}
            strokeWidth="0.7"
          />
        ))}
      </>
    );
  } else if (type === "ecom-order-tracking") {
    shape = (
      <>
        <rect
          x="12"
          y="14"
          width="116"
          height="48"
          rx="4"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        <line
          x1="26"
          y1="31"
          x2="114"
          y2="31"
          className={strokeAccent}
          strokeWidth="2"
        />
        {[26, 55, 85, 114].map((x, idx) => (
          <circle
            key={x}
            cx={x}
            cy="31"
            r="4.5"
            className={idx < 3 ? accent : block}
          />
        ))}
        <rect
          x="22"
          y="45"
          width="96"
          height="8"
          rx="2"
          className={accentSoft}
        />
      </>
    );
  } else {
    // ecom-store-locator
    shape = (
      <>
        <rect
          x="10"
          y="12"
          width="56"
          height="52"
          rx="4"
          className={`${muted} ${frameStroke}`}
          strokeWidth="0.9"
        />
        {[18, 34, 50].map((y) => (
          <rect
            key={y}
            x="15"
            y={y}
            width="46"
            height="10"
            rx="2"
            className={block}
          />
        ))}
        <rect
          x="70"
          y="12"
          width="60"
          height="52"
          rx="4"
          className={`${accentSoft} ${strokeAccent}`}
          strokeWidth="0.9"
        />
        <circle cx="96" cy="34" r="5" className={accent} />
        <circle cx="112" cy="46" r="4" className={accent} />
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
