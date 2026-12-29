"use client";

import { create } from "zustand";
import type { PageSkeletonPreset } from "../skeletons/pageSkeletonPresets";

export interface SkeletonLayoutState {
  skeletonId: string | null;
  /** Процентная ширина областей/колонок по их id (например "main/0", "main/1") */
  areaWidths: Record<string, number>;
  /** Высота панелей/областей (px) по их id */
  areaHeights: Record<string, number>;
  /** Отступ между зонами (px) */
  gapPx: number;
  /** Инициализировать ширины из пресета */
  initFromPreset: (preset: PageSkeletonPreset) => void;
  /** Обновить ширину пары соседних областей при перетаскивании разделителя */
  resizePair: (
    leftId: string,
    rightId: string,
    newLeftPct: number,
    newRightPct: number,
  ) => void;
  /** Обновить высоту панели/области (px) */
  setAreaHeight: (areaId: string, heightPx: number) => void;
  /** Скопировать размеры панели и её дочерних областей при дублировании */
  copyAreaDimensions: (fromId: string, toId: string) => void;
  setAreaWidthsBatch: (patch: Record<string, number>) => void;
  setGapPx: (gapPx: number) => void;
  reset: () => void;
}

const MIN_PCT = 10;
const MIN_HEIGHT_PX = 56;
const MAX_HEIGHT_PX = 640;

export const useSkeletonLayoutStore = create<SkeletonLayoutState>((set, get) => ({
  skeletonId: null,
  areaWidths: {},
  areaHeights: {},
  gapPx: 20,

  initFromPreset: (preset) => {
    const nextWidths: Record<string, number> = {};
    for (const col of preset.wireframe.columns) {
      nextWidths[col.id] = col.widthPct;
    }
    set({
      skeletonId: preset.id,
      areaWidths: nextWidths,
      areaHeights: {},
      gapPx: preset.defaultGapPx,
    });
  },

  resizePair: (leftId, rightId, newLeftPct, newRightPct) => {
    const total = newLeftPct + newRightPct;
    if (total <= 0) return;

    const clampedLeft = Math.max(
      MIN_PCT,
      Math.min(total - MIN_PCT, Math.round(newLeftPct)),
    );
    const clampedRight = Math.max(MIN_PCT, Math.round(total - clampedLeft));

    const prev = get().areaWidths;
    if (prev[leftId] === clampedLeft && prev[rightId] === clampedRight) return;

    set({
      areaWidths: {
        ...prev,
        [leftId]: clampedLeft,
        [rightId]: clampedRight,
      },
    });
  },

  setAreaHeight: (areaId, heightPx) => {
    const clamped = Math.max(
      MIN_HEIGHT_PX,
      Math.min(MAX_HEIGHT_PX, Math.round(heightPx)),
    );
    set((state) => ({
      areaHeights: {
        ...state.areaHeights,
        [areaId]: clamped,
      },
    }));
  },

  copyAreaDimensions: (fromId, toId) => {
    set((state) => {
      const nextWidths = { ...state.areaWidths };
      const nextHeights = { ...state.areaHeights };
      const prefix = `${fromId}/`;

      for (const [k, v] of Object.entries(state.areaWidths)) {
        if (k === fromId) nextWidths[toId] = v;
        else if (k.startsWith(prefix)) {
          nextWidths[`${toId}/${k.slice(prefix.length)}`] = v;
        }
      }
      for (const [k, v] of Object.entries(state.areaHeights)) {
        if (k === fromId) nextHeights[toId] = v;
        else if (k.startsWith(prefix)) {
          nextHeights[`${toId}/${k.slice(prefix.length)}`] = v;
        }
      }

      return { areaWidths: nextWidths, areaHeights: nextHeights };
    });
  },

  setAreaWidthsBatch: (patch) => {
    set((state) => ({
      areaWidths: {
        ...state.areaWidths,
        ...patch,
      },
    }));
  },

  setGapPx: (gapPx) => set({ gapPx: Math.max(0, Math.min(64, gapPx)) }),

  reset: () =>
    set({ skeletonId: null, areaWidths: {}, areaHeights: {}, gapPx: 20 }),
}));
