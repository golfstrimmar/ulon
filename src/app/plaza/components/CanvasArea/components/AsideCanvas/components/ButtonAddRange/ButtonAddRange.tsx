"use client";

import React, { useState } from "react";
import { AdjustmentsHorizontalIcon } from "@heroicons/react/24/outline";
import { ModalAddRange } from "./ModalAddRange";

export default function ButtonAddRange() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="admin-btn !justify-between"
        title="Configure and add Range slider"
      >
        <span className="flex items-center gap-1.5">
          <AdjustmentsHorizontalIcon className="size-3.5 text-emerald-400" />
          <span className="font-mono">+ Range</span>
        </span>
        <span className="text-[10px] text-emerald-400/80 font-mono">Input</span>
      </button>

      <ModalAddRange isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
