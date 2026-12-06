"use client";
import React, { useState } from "react";
import { usePreviewArea } from "@/app/plaza/components/PreviewArea/hooks/usePreviewArea";
import dynamic from "next/dynamic";

const ModalJS = dynamic(
  () => import("@/app/plaza/components/PreviewArea/components/ModalJS"),
  {
    ssr: false,
  },
);
//  ─────🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹──────
export default function ButtonJS() {
  const { scriptsCount } = usePreviewArea();
  const [openModalJs, setOpenModalJs] = useState<boolean>(false);
  //  ─────🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹──────
  return (
    <>
      <button
        type="button"
        title="Compiled JS scripts embedded in the preview iframe"
        className={`text-[10px] font-mono px-2 py-0.5 rounded border transition duration-200 cursor-pointer flex items-center gap-1.5
          ${
            scriptsCount > 0
              ? "bg-emerald-950/70 border-emerald-500/60 text-emerald-300"
              : "bg-zinc-800 border-zinc-700 text-zinc-500"
          }
          `}
        onClick={() => setOpenModalJs(!openModalJs)}
      >
        <span>⚡</span>
        <span className="hidden sm:inline">JS:</span>
        <span
          className={`font-bold center rounded-full w-6 text-[10px]
            ${
              scriptsCount > 0
                ? "bg-amber-600 text-white"
                : "bg-zinc-700 text-zinc-400"
            }
          `}
        >
          {scriptsCount}
        </span>
      </button>
      <ModalJS openModalJs={openModalJs} setOpenModalJs={setOpenModalJs} />
    </>
  );
}
