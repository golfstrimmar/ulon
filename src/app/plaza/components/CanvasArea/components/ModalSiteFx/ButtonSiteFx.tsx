"use client";

import React, { useEffect, useState } from "react";
import { getGlobalSiteFx, SITE_FX_UPDATED_EVENT } from "@/store/siteFxStorage";
import type { GlobalSiteBackgroundConfig } from "@/actions/ai/motionPresets";
import { ModalSiteFx } from "./ModalSiteFx";

export default function ButtonSiteFx() {
  const [isOpen, setIsOpen] = useState(false);
  const [isActiveFx, setIsActiveFx] = useState(false);

  useEffect(() => {
    const checkActive = (cfg: GlobalSiteBackgroundConfig) => {
      setIsActiveFx(
        Boolean(
          cfg.imageSrc ||
          (cfg.patternId && cfg.patternId !== "none") ||
          cfg.readingProgress ||
          cfg.motionLevel !== "none",
        ),
      );
    };

    void getGlobalSiteFx().then(checkActive);

    const handleUpdated = (e: Event) => {
      const detail = (e as CustomEvent<GlobalSiteBackgroundConfig>).detail;
      if (detail) checkActive(detail);
    };

    window.addEventListener(SITE_FX_UPDATED_EVENT, handleUpdated);
    return () => {
      window.removeEventListener(SITE_FX_UPDATED_EVENT, handleUpdated);
    };
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        title="Global Site Background, Parallax & Scroll Animations"
        className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono transition-all cursor-pointer border ${
          isActiveFx
            ? "bg-cyan-950/60 text-cyan-200 border-cyan-500/60 hover:bg-cyan-900/60"
            : "bg-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-700 border-zinc-700/50"
        }`}
      >
        <span>🌊</span>
        <span>Site FX</span>
        {isActiveFx && (
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
        )}
      </button>

      <ModalSiteFx isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
