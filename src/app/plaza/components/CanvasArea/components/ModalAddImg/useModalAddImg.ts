"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useCanvasStore } from "@/app/plaza/components/CanvasArea/store/useCanvasStore";
import type { HtmlNode } from "@/types/HtmlNode";
import {
  type ImageItem,
  type CropBox,
  type AspectRatioPreset,
  DEFAULT_CROP,
  CROP_PRESET_BOXES,
  compressSingleImage,
  cropImageFromBase64,
  readImageFiles,
  buildImageNodes,
} from "./imageModel";

interface UseModalAddImgParams {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  onSaveNodes?: (nodes: HtmlNode[]) => void;
}

export function useModalAddImg({
  isOpen,
  setIsOpen,
  onSaveNodes,
}: UseModalAddImgParams) {
  const [imageItems, setImageItems] = useState<ImageItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  const [quality, setQuality] = useState<number>(0.85);
  const [outputFormat, setOutputFormat] = useState<string>("image/webp");

  const [crop, setCrop] = useState<CropBox>(DEFAULT_CROP);
  const [aspectRatio, setAspectRatio] = useState<AspectRatioPreset>("free");

  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isCompressing, setIsCompressing] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  const dragCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
      dragCleanupRef.current = null;
    };
  }, []);

  const handleResetAll = useCallback(() => {
    dragCleanupRef.current?.();
    dragCleanupRef.current = null;
    imageItemsRef.current = [];
    setImageItems([]);
    setActiveId(null);
    setQuality(0.85);
    setOutputFormat("image/webp");
    setCrop(DEFAULT_CROP);
    setAspectRatio("free");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
      handleResetAll();
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen, handleResetAll]);

  const recompressAll = useCallback(
    async (items: ImageItem[], q: number, fmt: string) => {
      if (items.length === 0) return;
      setIsCompressing(true);

      const updated = await Promise.all(
        items.map(async (item) => {
          const baseSource = item.isCropped
            ? item.activeBase64
            : item.originalBase64;
          const { activeBase64, activeMeta } = await compressSingleImage(
            baseSource,
            q,
            fmt,
          );
          return { ...item, activeBase64, activeMeta };
        }),
      );

      setImageItems(updated);
      setIsCompressing(false);
    },
    [],
  );

  const imageItemsRef = useRef<ImageItem[]>(imageItems);
  imageItemsRef.current = imageItems;

  useEffect(() => {
    if (imageItemsRef.current.length === 0) return;
    const timeout = setTimeout(() => {
      void recompressAll(imageItemsRef.current, quality, outputFormat);
    }, 150);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quality, outputFormat]);

  const activeItem =
    imageItems.find((it) => it.id === activeId) || imageItems[0] || null;

  const processFiles = useCallback(
    async (files: FileList | File[]) => {
      const validFiles = Array.from(files).filter((f) =>
        f.type.startsWith("image/"),
      );
      if (validFiles.length === 0) {
        alert("Please select valid image files (PNG, JPG, WebP, SVG)");
        return;
      }

      const added = await readImageFiles(validFiles, quality, outputFormat);
      setImageItems((prev) => {
        const next = [...prev, ...added];
        if (!activeId && next.length > 0) {
          setActiveId(next[0].id);
        }
        return next;
      });
    },
    [quality, outputFormat, activeId],
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        void processFiles(e.target.files);
      }
    },
    [processFiles],
  );

  const toggleItemSelect = useCallback((id: string) => {
    setImageItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, selected: !it.selected } : it)),
    );
  }, []);

  const removeItem = useCallback(
    (id: string) => {
      setImageItems((prev) => {
        const filtered = prev.filter((it) => it.id !== id);
        if (activeId === id) {
          setActiveId(filtered.length > 0 ? filtered[0].id : null);
        }
        return filtered;
      });
    },
    [activeId],
  );

  const applyCrop = useCallback(async () => {
    if (!activeItem) return;
    const result = await cropImageFromBase64(
      activeItem.originalBase64,
      crop,
      outputFormat,
      quality,
    );
    if (!result) return;

    setImageItems((prev) =>
      prev.map((it) =>
        it.id === activeItem.id
          ? {
              ...it,
              activeBase64: result.activeBase64,
              activeMeta: result.activeMeta,
              isCropped: true,
            }
          : it,
      ),
    );
  }, [activeItem, crop, outputFormat, quality]);

  const resetCropToOriginal = useCallback(async () => {
    if (!activeItem) return;
    const { activeBase64, activeMeta } = await compressSingleImage(
      activeItem.originalBase64,
      quality,
      outputFormat,
    );

    setImageItems((prev) =>
      prev.map((it) =>
        it.id === activeItem.id
          ? { ...it, activeBase64, activeMeta, isCropped: false }
          : it,
      ),
    );
    setCrop({ x: 0, y: 0, width: 100, height: 100 });
  }, [activeItem, quality, outputFormat]);

  const setCropPreset = useCallback((ratio: AspectRatioPreset) => {
    setAspectRatio(ratio);
    setCrop(CROP_PRESET_BOXES[ratio]);
  }, []);

  const handleCropDrag = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const container = previewContainerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const startMouseX = e.clientX;
      const startMouseY = e.clientY;
      const initialCrop = { ...crop };

      const handlePointerMove = (moveEvt: PointerEvent) => {
        const deltaXPercent =
          ((moveEvt.clientX - startMouseX) / rect.width) * 100;
        const deltaYPercent =
          ((moveEvt.clientY - startMouseY) / rect.height) * 100;

        const nextX = Math.max(
          0,
          Math.min(100 - initialCrop.width, initialCrop.x + deltaXPercent),
        );
        const nextY = Math.max(
          0,
          Math.min(100 - initialCrop.height, initialCrop.y + deltaYPercent),
        );

        setCrop({
          ...initialCrop,
          x: Math.round(nextX),
          y: Math.round(nextY),
        });
      };

      const cleanup = () => {
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", cleanup);
        window.removeEventListener("pointercancel", cleanup);
        if (dragCleanupRef.current === cleanup) dragCleanupRef.current = null;
      };

      dragCleanupRef.current?.();
      dragCleanupRef.current = cleanup;
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", cleanup);
      window.addEventListener("pointercancel", cleanup);
    },
    [crop],
  );

  const handleResizeHandle = useCallback(
    (handle: "nw" | "ne" | "sw" | "se", e: React.PointerEvent) => {
      e.stopPropagation();
      e.preventDefault();

      const container = previewContainerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const init = { ...crop };
      const fromLeft = handle.includes("w");
      const fromTop = handle.includes("n");

      const handlePointerMove = (moveEvt: PointerEvent) => {
        const dx = ((moveEvt.clientX - startX) / rect.width) * 100;
        const dy = ((moveEvt.clientY - startY) / rect.height) * 100;

        let { x, y, width, height } = init;

        if (fromLeft) {
          const nextX = Math.max(
            0,
            Math.min(init.x + init.width - 10, init.x + dx),
          );
          width = init.width - (nextX - init.x);
          x = nextX;
        } else {
          width = Math.max(10, Math.min(100 - x, init.width + dx));
        }

        if (fromTop) {
          const nextY = Math.max(
            0,
            Math.min(init.y + init.height - 10, init.y + dy),
          );
          height = init.height - (nextY - init.y);
          y = nextY;
        } else {
          height = Math.max(10, Math.min(100 - y, init.height + dy));
        }

        setCrop({
          x: Math.round(x),
          y: Math.round(y),
          width: Math.round(width),
          height: Math.round(height),
        });
      };

      const cleanup = () => {
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", cleanup);
        window.removeEventListener("pointercancel", cleanup);
        if (dragCleanupRef.current === cleanup) dragCleanupRef.current = null;
      };

      dragCleanupRef.current?.();
      dragCleanupRef.current = cleanup;
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", cleanup);
      window.addEventListener("pointercancel", cleanup);
    },
    [crop],
  );

  const handleSave = useCallback(async () => {
    const selected = imageItems.filter((i) => i.selected);
    if (selected.length === 0) return;

    const newNodes = buildImageNodes(selected);
    const ok = await useCanvasStore.getState().appendRawNodes(newNodes);
    if (ok) {
      if (onSaveNodes) onSaveNodes(newNodes);
      setIsOpen(false);
    }
  }, [imageItems, onSaveNodes, setIsOpen]);

  const selectedItems = imageItems.filter((i) => i.selected);
  const totalOriginalBytes = selectedItems.reduce(
    (sum, i) => sum + i.originalMeta.bytes,
    0,
  );
  const totalActiveBytes = selectedItems.reduce(
    (sum, i) => sum + i.activeMeta.bytes,
    0,
  );
  const totalSavedPercent =
    totalOriginalBytes > 0
      ? Math.round(
          ((totalOriginalBytes - totalActiveBytes) / totalOriginalBytes) * 100,
        )
      : 0;

  return {
    imageItems,
    activeItem,
    setActiveId,
    quality,
    setQuality,
    outputFormat,
    setOutputFormat,
    crop,
    aspectRatio,
    isDragging,
    setIsDragging,
    isCompressing,
    fileInputRef,
    previewContainerRef,
    selectedItems,
    totalActiveBytes,
    totalSavedPercent,
    processFiles,
    handleFileChange,
    handleResetAll,
    toggleItemSelect,
    removeItem,
    applyCrop,
    resetCropToOriginal,
    setCropPreset,
    handleCropDrag,
    handleResizeHandle,
    handleSave,
  };
}
