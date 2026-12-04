"use client";

import React, { useState } from "react";
import { AdjustmentsHorizontalIcon } from "@heroicons/react/24/outline";
import { ModalAddSwiper } from "./ModalAddSwiper";

export default function ButtonAddSwiper() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="admin-btn !justify-between"
        title="Configure and add Swiper slider"
      >
        <span className="flex items-center gap-1.5">
          <AdjustmentsHorizontalIcon className="size-3.5 text-cyan-400" />
          <span className="font-mono">+ Slider</span>
        </span>
        <span className="text-[10px] text-cyan-400/80 font-mono">Swiper</span>
      </button>

      <ModalAddSwiper isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
