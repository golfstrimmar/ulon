"use client";

import { useState, useRef, useEffect, useCallback } from "react";

export interface DropdownCoords {
  left: number;
  bottom: number;
  maxHeight: number;
}

export function usePortalDropdown(dropdownWidth: number, maxAllowedHeight: number) {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<DropdownCoords | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const updateCoords = useCallback(() => {
    if (!buttonRef.current || typeof window === "undefined") return;
    const rect = buttonRef.current.getBoundingClientRect();
    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - dropdownWidth - 8),
    );
    const bottom = window.innerHeight - rect.top + 4;
    const maxHeight = Math.min(maxAllowedHeight, Math.max(160, rect.top - 16));
    setCoords({ left, bottom, maxHeight });
  }, [dropdownWidth, maxAllowedHeight]);

  const open = useCallback(() => {
    updateCoords();
    setIsOpen(true);
  }, [updateCoords]);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        contentRef.current &&
        !contentRef.current.contains(target) &&
        buttonRef.current &&
        !buttonRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleScrollOrResize = () => updateCoords();

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isOpen, updateCoords]);

  return {
    isOpen,
    coords,
    buttonRef,
    contentRef,
    open,
    close,
  };
}
