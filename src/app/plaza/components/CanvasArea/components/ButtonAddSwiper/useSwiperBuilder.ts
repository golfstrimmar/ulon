"use client";

import { useState, useEffect, useCallback } from "react";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import {
  buildSwiperNodes,
  DEFAULT_SWIPER_BREAKPOINTS,
  type SwiperBreakpoint,
} from "./swiperModel";

export function useSwiperBuilder(
  isOpen: boolean,
  onClose: () => void,
) {
  const [mounted, setMounted] = useState(false);

  const [sliderClass, setSliderClass] = useState("custom-swiper");
  const [slidesCount, setSlidesCount] = useState(6);
  const [slidesPerView, setSlidesPerView] = useState<number | "auto">(1);
  const [spaceBetween, setSpaceBetween] = useState(10);
  const [loop, setLoop] = useState(true);
  const [speed, setSpeed] = useState(800);
  const [autoplayEnabled, setAutoplayEnabled] = useState(true);
  const [autoplayDelay, setAutoplayDelay] = useState(3000);
  const [showNavigation, setShowNavigation] = useState(true);
  const [showPagination, setShowPagination] = useState(true);
  const [useBreakpoints, setUseBreakpoints] = useState(false);
  const [breakpoints, setBreakpoints] = useState<SwiperBreakpoint[]>(
    DEFAULT_SWIPER_BREAKPOINTS,
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const maxPerView = Math.max(
    slidesPerView === "auto" ? 1 : slidesPerView,
    ...(useBreakpoints
      ? breakpoints.map((b) =>
          b.slidesPerView === "auto" ? 1 : b.slidesPerView,
        )
      : [1]),
  );
  const loopNeedsMoreSlides = loop && slidesCount <= maxPerView;

  const addBreakpoint = useCallback(() => {
    setBreakpoints((prev) => {
      const lastWidth = prev.length > 0 ? prev[prev.length - 1].width : 640;
      return [
        ...prev,
        {
          id: `bp-${Date.now()}`,
          width: lastWidth + 240,
          slidesPerView: 4,
          spaceBetween: 20,
        },
      ];
    });
  }, []);

  const updateBreakpoint = useCallback(
    (id: string, patch: Partial<Omit<SwiperBreakpoint, "id">>) => {
      setBreakpoints((prev) =>
        prev.map((bp) => (bp.id === id ? { ...bp, ...patch } : bp)),
      );
    },
    [],
  );

  const removeBreakpoint = useCallback((id: string) => {
    setBreakpoints((prev) => prev.filter((bp) => bp.id !== id));
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const nodes = buildSwiperNodes({
        sliderClass,
        slidesCount,
        slidesPerView,
        spaceBetween,
        loop,
        speed,
        autoplayEnabled,
        autoplayDelay,
        showNavigation,
        showPagination,
        useBreakpoints,
        breakpoints,
      });

      await useCanvasStore.getState().appendRawNodes(nodes);
      onClose();
    },
    [
      sliderClass,
      slidesCount,
      slidesPerView,
      spaceBetween,
      loop,
      speed,
      autoplayEnabled,
      autoplayDelay,
      showNavigation,
      showPagination,
      useBreakpoints,
      breakpoints,
      onClose,
    ],
  );

  return {
    mounted,
    sliderClass,
    setSliderClass,
    slidesCount,
    setSlidesCount,
    slidesPerView,
    setSlidesPerView,
    spaceBetween,
    setSpaceBetween,
    loop,
    setLoop,
    speed,
    setSpeed,
    autoplayEnabled,
    setAutoplayEnabled,
    autoplayDelay,
    setAutoplayDelay,
    showNavigation,
    setShowNavigation,
    showPagination,
    setShowPagination,
    useBreakpoints,
    setUseBreakpoints,
    breakpoints,
    maxPerView,
    loopNeedsMoreSlides,
    addBreakpoint,
    updateBreakpoint,
    removeBreakpoint,
    handleSubmit,
  };
}
