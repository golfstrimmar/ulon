"use client";

import { useEffect, useMemo } from "react";
import { useThemeMappingStore } from "../store/useThemeMappingStore";
import { themeMappingToCss } from "../models/themeMappingModel";

export function useThemeMappingController() {
  const mapping = useThemeMappingStore((s) => s.mapping);
  const isLoaded = useThemeMappingStore((s) => s.isLoaded);
  const isLoading = useThemeMappingStore((s) => s.isLoading);
  const error = useThemeMappingStore((s) => s.error);
  const init = useThemeMappingStore((s) => s.init);
  const applyPreset = useThemeMappingStore((s) => s.applyPreset);
  const applyPresetFromUrl = useThemeMappingStore((s) => s.applyPresetFromUrl);
  const updateToken = useThemeMappingStore((s) => s.updateToken);
  const reset = useThemeMappingStore((s) => s.reset);

  useEffect(() => {
    if (!isLoaded) {
      void init();
    }
  }, [isLoaded, init]);

  const cssText = useMemo(() => themeMappingToCss(mapping), [mapping]);

  return {
    mapping,
    cssText,
    isLoaded,
    isLoading,
    error,
    applyPreset,
    applyPresetFromUrl,
    updateToken,
    reset,
  };
}
