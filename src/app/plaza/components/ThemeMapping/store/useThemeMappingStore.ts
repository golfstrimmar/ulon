/**
 * @file useThemeMappingStore.ts
 * @description Zustand-хранилище активного ThemeMapping в памяти приложения.
 */

import { create } from "zustand";
import {
  DEFAULT_THEME_MAPPING,
  normalizeThemeMapping,
  themeMappingToCss,
  type ThemeMapping,
  type ThemeMappingColors,
  type ThemeMappingPresetInput,
  type ThemeMappingShape,
  type ThemeMappingTypography,
} from "../models/themeMappingModel";
import {
  getActiveThemeMapping,
  saveActiveThemeMapping,
} from "@/store/themeMappingStorage";

export type ThemeMappingGroup = "colors" | "typography" | "shape";

export interface ThemeMappingState {
  mapping: ThemeMapping;
  isLoaded: boolean;
  isLoading: boolean;
  error: string | null;

  init: () => Promise<ThemeMapping>;
  applyPreset: (preset: ThemeMappingPresetInput) => Promise<ThemeMapping>;
  applyPresetFromUrl: (url: string) => Promise<ThemeMapping>;
  updateToken: <G extends ThemeMappingGroup>(
    group: G,
    key: G extends "colors"
      ? keyof ThemeMappingColors
      : G extends "typography"
        ? keyof ThemeMappingTypography
        : keyof ThemeMappingShape,
    value: string,
  ) => Promise<ThemeMapping>;
  reset: () => Promise<ThemeMapping>;
  getCss: (selector?: string) => string;
}

export const useThemeMappingStore = create<ThemeMappingState>()((set, get) => ({
  mapping: normalizeThemeMapping(DEFAULT_THEME_MAPPING),
  isLoaded: false,
  isLoading: false,
  error: null,

  init: async () => {
    if (get().isLoaded) return get().mapping;
    set({ isLoading: true, error: null });
    try {
      const mapping = await getActiveThemeMapping();
      set({ mapping, isLoaded: true, isLoading: false });
      return mapping;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load ThemeMapping";
      set({ isLoaded: true, isLoading: false, error: message });
      return get().mapping;
    }
  },

  applyPreset: async (preset) => {
    set({ isLoading: true, error: null });
    try {
      const saved = await saveActiveThemeMapping(preset);
      set({ mapping: saved, isLoaded: true, isLoading: false });
      return saved;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to apply ThemeMapping";
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  applyPresetFromUrl: async (url) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Failed to fetch theme preset (${res.status}): ${url}`);
      }
      const preset = (await res.json()) as ThemeMappingPresetInput;
      const saved = await saveActiveThemeMapping(preset);
      set({ mapping: saved, isLoaded: true, isLoading: false });
      return saved;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load theme preset";
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  updateToken: async (group, key, value) => {
    const current = get().mapping;
    const next: ThemeMapping = {
      ...current,
      [group]: {
        ...current[group],
        [key]: value,
      },
      updatedAt: Date.now(),
    };
    set({ mapping: next });
    const saved = await saveActiveThemeMapping(next);
    set({ mapping: saved, isLoaded: true });
    return saved;
  },

  reset: async () => {
    return get().applyPreset(DEFAULT_THEME_MAPPING);
  },

  getCss: (selector = ":root") => {
    return themeMappingToCss(get().mapping, selector);
  },
}));
