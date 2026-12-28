"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { useThemeMappingStore } from "@/app/plaza/components/ThemeMapping/store/useThemeMappingStore";

const ModalThemeGenerator = dynamic(
  () =>
    import("@/app/plaza/components/CanvasArea/components/ModalThemeGenerator/ModalThemeGenerator"),
  { ssr: false },
);

export default function ButtonThemeGenerator() {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const mapping = useThemeMappingStore((s) => s.mapping);
  const isLoaded = useThemeMappingStore((s) => s.isLoaded);
  const init = useThemeMappingStore((s) => s.init);

  useEffect(() => {
    if (!isLoaded) {
      void init();
    }
  }, [isLoaded, init]);

  return (
    <>
      <button
        type="button"
        title="Theme Generator & Editor (public/themes/*.json & --site-* base variables)"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono transition-all cursor-pointer border bg-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-700 border-zinc-700/50 hover:border-teal-500/60"
      >
        <span className="inline-flex items-center gap-0.5">
          <span
            className="size-2 rounded-full border border-white/25"
            style={{ background: mapping.colors.primary }}
          />
          <span
            className="size-2 rounded-full border border-white/25"
            style={{ background: mapping.colors.primary }}
          />
          <span
            className="size-2 rounded-full border border-white/25"
            style={{ background: mapping.colors.primary }}
          />
        </span>
        <span>Theme Generator</span>
      </button>

      <ModalThemeGenerator isOpen={isOpen} setIsOpen={setIsOpen} />
    </>
  );
}
