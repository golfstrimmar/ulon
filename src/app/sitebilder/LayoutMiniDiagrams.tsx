"use client";

import React from "react";
import type { SectionLayoutVariant } from "@/actions/generateAiSiteAction";
import type { HeaderBuilderOptions } from "@/actions/ai/builders/header/headerTemplateBuilder";
import type { FooterLayoutMode } from "@/actions/ai/builders/footer/footerTemplateBuilder";

export function LayoutVariantDiagram({
  variant,
  active = false,
}: {
  variant: SectionLayoutVariant;
  active?: boolean;
}) {
  const accent = active ? "fill-indigo-300" : "fill-indigo-400/80";
  const soft = active ? "fill-indigo-400/35" : "fill-slate-600/70";
  const muted = "fill-slate-700/75";
  const stroke = active ? "stroke-indigo-300/70" : "stroke-slate-600/70";

  return (
    <svg
      viewBox="0 0 64 40"
      aria-hidden="true"
      className="w-full h-20 rounded bg-[#070a12] border border-white/10"
    >
      {variant === "auto" && (
        <>
          <rect x="8" y="7" width="22" height="4" rx="1.5" className={accent} />
          <rect x="8" y="14" width="18" height="3" rx="1" className={muted} />
          <rect x="34" y="7" width="22" height="14" rx="2.5" className={soft} />
          <rect x="8" y="25" width="14" height="9" rx="2" className={muted} />
          <rect x="25" y="25" width="14" height="9" rx="2" className={muted} />
          <rect x="42" y="25" width="14" height="9" rx="2" className={soft} />
        </>
      )}

      {variant === "centered" && (
        <>
          <rect
            x="18"
            y="6"
            width="28"
            height="4"
            rx="1.5"
            className={accent}
          />
          <rect
            x="22"
            y="12"
            width="20"
            height="2.5"
            rx="1"
            className={muted}
          />
          <rect x="7" y="19" width="14" height="14" rx="2" className={soft} />
          <rect x="25" y="19" width="14" height="14" rx="2" className={soft} />
          <rect x="43" y="19" width="14" height="14" rx="2" className={soft} />
        </>
      )}

      {variant === "split-left" && (
        <>
          <rect x="6" y="9" width="22" height="4" rx="1.5" className={accent} />
          <rect x="6" y="16" width="20" height="3" rx="1" className={muted} />
          <rect x="6" y="21" width="15" height="3" rx="1" className={muted} />
          <rect
            x="6"
            y="27"
            width="12"
            height="5"
            rx="1.5"
            className={accent}
          />
          <rect x="33" y="7" width="25" height="26" rx="3" className={soft} />
        </>
      )}

      {variant === "split-right" && (
        <>
          <rect x="6" y="7" width="25" height="26" rx="3" className={soft} />
          <rect
            x="36"
            y="9"
            width="22"
            height="4"
            rx="1.5"
            className={accent}
          />
          <rect x="36" y="16" width="20" height="3" rx="1" className={muted} />
          <rect x="36" y="21" width="15" height="3" rx="1" className={muted} />
          <rect
            x="36"
            y="27"
            width="12"
            height="5"
            rx="1.5"
            className={accent}
          />
        </>
      )}

      {variant === "bento" && (
        <>
          <rect x="6" y="6" width="32" height="12" rx="2.5" className={soft} />
          <rect
            x="41"
            y="6"
            width="17"
            height="12"
            rx="2.5"
            className={accent}
          />
          <rect
            x="6"
            y="21"
            width="17"
            height="13"
            rx="2.5"
            className={muted}
          />
          <rect
            x="26"
            y="21"
            width="32"
            height="13"
            rx="2.5"
            className={soft}
          />
        </>
      )}

      {variant === "sticky-sidebar" && (
        <>
          <rect x="6" y="7" width="18" height="4" rx="1.5" className={accent} />
          <rect x="6" y="13" width="15" height="3" rx="1" className={muted} />
          <rect x="6" y="19" width="11" height="4" rx="1.5" className={soft} />
          <line
            x1="27"
            y1="6"
            x2="27"
            y2="34"
            className={stroke}
            strokeWidth="1"
            strokeDasharray="2 2"
          />
          <rect x="31" y="6" width="27" height="8" rx="2" className={soft} />
          <rect x="31" y="16" width="27" height="8" rx="2" className={muted} />
          <rect x="31" y="26" width="27" height="8" rx="2" className={muted} />
        </>
      )}

      {variant === "alternating" && (
        <>
          <rect x="7" y="6" width="50" height="8" rx="2" className={soft} />
          <rect
            x="10"
            y="8.5"
            width="18"
            height="3"
            rx="1"
            className={accent}
          />
          <rect x="7" y="16" width="50" height="8" rx="2" className={muted} />
          <rect
            x="10"
            y="18.5"
            width="22"
            height="3"
            rx="1"
            className={accent}
          />
          <rect x="7" y="26" width="50" height="8" rx="2" className={soft} />
          <rect
            x="10"
            y="28.5"
            width="16"
            height="3"
            rx="1"
            className={accent}
          />
        </>
      )}

      {variant === "floating-card" && (
        <>
          <rect
            x="9"
            y="6"
            width="46"
            height="28"
            rx="4"
            className={`${soft} ${stroke}`}
            strokeWidth="1"
          />
          <rect
            x="18"
            y="12"
            width="28"
            height="4"
            rx="1.5"
            className={accent}
          />
          <rect x="21" y="19" width="22" height="3" rx="1" className={muted} />
          <rect x="24" y="25" width="16" height="5" rx="2" className={accent} />
        </>
      )}
    </svg>
  );
}

export function HeaderArrangementDiagram({
  arrangement,
  active = false,
}: {
  arrangement: HeaderBuilderOptions["arrangement"];
  active?: boolean;
}) {
  const accent = active ? "fill-indigo-300" : "fill-indigo-400/80";
  const muted = "fill-slate-600/80";
  const shell = active
    ? "fill-slate-900 stroke-indigo-400/60"
    : "fill-slate-950 stroke-slate-700/80";

  return (
    <svg viewBox="0 0 64 26" aria-hidden="true" className="w-full h-14 rounded">
      {arrangement === "floating-pill" ? (
        <rect
          x="6"
          y="4"
          width="52"
          height="18"
          rx="9"
          className={shell}
          strokeWidth="1"
        />
      ) : (
        <rect
          x="2"
          y="3"
          width="60"
          height="20"
          rx="3"
          className={shell}
          strokeWidth="1"
        />
      )}

      {arrangement === "classic" && (
        <>
          <rect x="6" y="9" width="10" height="8" rx="2" className={accent} />
          <rect x="22" y="11" width="6" height="4" rx="1" className={muted} />
          <rect x="30" y="11" width="6" height="4" rx="1" className={muted} />
          <rect x="38" y="11" width="6" height="4" rx="1" className={muted} />
          <rect x="49" y="9" width="9" height="8" rx="2" className={accent} />
        </>
      )}

      {arrangement === "menu-left" && (
        <>
          <rect x="6" y="9" width="9" height="8" rx="2" className={accent} />
          <rect x="18" y="11" width="6" height="4" rx="1" className={muted} />
          <rect x="26" y="11" width="6" height="4" rx="1" className={muted} />
          <rect x="34" y="11" width="6" height="4" rx="1" className={muted} />
          <rect x="49" y="9" width="9" height="8" rx="2" className={accent} />
        </>
      )}

      {arrangement === "centered-logo" && (
        <>
          <rect x="6" y="11" width="6" height="4" rx="1" className={muted} />
          <rect x="14" y="11" width="6" height="4" rx="1" className={muted} />
          <rect
            x="27"
            y="8"
            width="10"
            height="10"
            rx="2.5"
            className={accent}
          />
          <rect x="48" y="9" width="10" height="8" rx="2" className={accent} />
        </>
      )}

      {arrangement === "floating-pill" && (
        <>
          <rect x="11" y="9" width="8" height="8" rx="4" className={accent} />
          <rect x="23" y="11" width="6" height="4" rx="1" className={muted} />
          <rect x="31" y="11" width="6" height="4" rx="1" className={muted} />
          <rect x="44" y="9" width="10" height="8" rx="4" className={accent} />
        </>
      )}

      {arrangement === "minimal-drawer" && (
        <>
          <rect x="6" y="9" width="10" height="8" rx="2" className={accent} />
          <rect x="42" y="9" width="8" height="8" rx="2" className={muted} />
          <rect
            x="53"
            y="9.5"
            width="6"
            height="1.5"
            rx="0.7"
            className={accent}
          />
          <rect
            x="53"
            y="12.5"
            width="6"
            height="1.5"
            rx="0.7"
            className={accent}
          />
          <rect
            x="53"
            y="15.5"
            width="6"
            height="1.5"
            rx="0.7"
            className={accent}
          />
        </>
      )}
    </svg>
  );
}

export function FooterLayoutDiagram({
  mode,
  active = false,
}: {
  mode: FooterLayoutMode;
  active?: boolean;
}) {
  const accent = active ? "fill-indigo-300" : "fill-indigo-400/80";
  const soft = active ? "fill-indigo-400/30" : "fill-slate-700/75";
  const muted = "fill-slate-600/80";
  const shell = active
    ? "fill-slate-900 stroke-indigo-400/60"
    : "fill-slate-950 stroke-slate-700/80";

  return (
    <svg viewBox="0 0 64 32" aria-hidden="true" className="w-full h-16 rounded">
      <rect
        x="2"
        y="2"
        width="60"
        height="28"
        rx="3"
        className={shell}
        strokeWidth="1"
      />

      {mode === "columns" && (
        <>
          <rect x="6" y="6" width="11" height="4" rx="1" className={accent} />
          <rect x="6" y="12" width="14" height="2" rx="1" className={muted} />
          <rect x="24" y="6" width="9" height="14" rx="1.5" className={soft} />
          <rect x="36" y="6" width="9" height="14" rx="1.5" className={soft} />
          <rect x="48" y="6" width="10" height="14" rx="1.5" className={soft} />
          <rect x="6" y="24" width="52" height="2.5" rx="1" className={muted} />
        </>
      )}

      {mode === "cta-top" && (
        <>
          <rect x="6" y="5" width="52" height="8" rx="2" className={soft} />
          <rect
            x="42"
            y="7"
            width="13"
            height="4"
            rx="1.5"
            className={accent}
          />
          <rect x="6" y="16" width="15" height="9" rx="1.5" className={muted} />
          <rect
            x="24"
            y="16"
            width="15"
            height="9"
            rx="1.5"
            className={muted}
          />
          <rect
            x="42"
            y="16"
            width="16"
            height="9"
            rx="1.5"
            className={muted}
          />
        </>
      )}

      {mode === "compact" && (
        <>
          <rect x="6" y="13" width="12" height="6" rx="2" className={accent} />
          <rect x="22" y="14.5" width="7" height="3" rx="1" className={muted} />
          <rect x="31" y="14.5" width="7" height="3" rx="1" className={muted} />
          <rect x="40" y="14.5" width="7" height="3" rx="1" className={muted} />
          <circle cx="53" cy="16" r="2.2" className={soft} />
          <circle cx="58" cy="16" r="2.2" className={soft} />
        </>
      )}

      {mode === "centered-editorial" && (
        <>
          <rect
            x="25"
            y="5"
            width="14"
            height="4"
            rx="1.5"
            className={accent}
          />
          <rect
            x="16"
            y="12"
            width="32"
            height="2.5"
            rx="1"
            className={muted}
          />
          <rect x="12" y="17" width="9" height="3" rx="1" className={soft} />
          <rect x="23" y="17" width="9" height="3" rx="1" className={soft} />
          <rect x="34" y="17" width="9" height="3" rx="1" className={soft} />
          <rect x="45" y="17" width="7" height="3" rx="1" className={soft} />
          <rect
            x="20"
            y="23"
            width="24"
            height="2.5"
            rx="1"
            className={muted}
          />
        </>
      )}

      {mode === "split-asymmetric" && (
        <>
          <rect x="6" y="5" width="21" height="22" rx="2.5" className={soft} />
          <rect x="9" y="8" width="14" height="3" rx="1" className={accent} />
          <rect
            x="9"
            y="18"
            width="15"
            height="5"
            rx="1.5"
            className={accent}
          />
          <rect x="31" y="6" width="8" height="16" rx="1.5" className={muted} />
          <rect x="41" y="6" width="8" height="16" rx="1.5" className={muted} />
          <rect x="51" y="6" width="7" height="16" rx="1.5" className={muted} />
        </>
      )}

      {mode === "bento-cards" && (
        <>
          <rect x="6" y="5" width="16" height="16" rx="2.5" className={soft} />
          <rect x="24" y="5" width="16" height="16" rx="2.5" className={soft} />
          <rect
            x="42"
            y="5"
            width="16"
            height="16"
            rx="2.5"
            className={accent}
          />
          <rect x="6" y="23" width="52" height="4" rx="1.5" className={muted} />
        </>
      )}
    </svg>
  );
}
