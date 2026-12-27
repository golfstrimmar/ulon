"use client";
import React from "react";
import { useAsideCanvas } from "@/app/plaza/components/CanvasArea/components/AsideCanvas/hooks/useAsideCanvas";

export default function ButtonClear() {
  const { hasNodes, handleClear } = useAsideCanvas();

  if (!hasNodes) return null;

  return (
    <div>
      <button
        type="button"
        onClick={handleClear}
        className="red-btn px-1 flex-1"
      >
        Clear
      </button>
    </div>
  );
}
