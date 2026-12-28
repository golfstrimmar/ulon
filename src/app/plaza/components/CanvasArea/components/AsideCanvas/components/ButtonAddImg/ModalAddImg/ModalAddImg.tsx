"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import ButtonClose from "@/components/ButtonClose";
import type { HtmlNode } from "@/types/HtmlNode";
import { useModalAddImg } from "./useModalAddImg";
import { CropWorkspace } from "./components/CropWorkspace";
import { ImageQueuePanel } from "./components/ImageQueuePanel";

interface ModalAddImgProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  onSaveNodes?: (nodes: HtmlNode[]) => void;
}

export default function ModalAddImg({
  isOpen,
  setIsOpen,
  onSaveNodes,
}: ModalAddImgProps) {
  const {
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
  } = useModalAddImg({ isOpen, setIsOpen, onSaveNodes });

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeInOut" }}
          className="fixed inset-0 w-screen h-screen bg-black/98 z-50 overflow-hidden flex flex-col justify-between p-4 sm:p-6"
        >
          {/* Header */}
          <div className="w-full flex items-center justify-between pb-3 border-b border-zinc-800">
            <div>
              <h2 className="text-xl font-bold text-neutral-100 tracking-wide flex items-center gap-2">
                <span>Crop & Optimize Images</span>
                {imageItems.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-700/50 text-xs font-mono">
                    {imageItems.length} loaded
                  </span>
                )}
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Visual cropping and WebP/JPG/PNG compression for canvas assets
              </p>
            </div>
            <ButtonClose setClose={setIsOpen} />
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            multiple
            className="hidden"
          />

          {imageItems.length === 0 ? (
            <div className="w-full max-w-2xl mx-auto my-auto flex flex-col items-center">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files) void processFiles(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`w-full h-[360px] border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${
                  isDragging
                    ? "border-indigo-500 bg-indigo-500/10 scale-[1.01]"
                    : "border-zinc-700 hover:border-zinc-500 bg-zinc-900/50 hover:bg-zinc-900/80"
                }`}
              >
                <div className="p-4 rounded-full bg-zinc-800 text-zinc-300 mb-4 shadow-inner">
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <p className="text-base font-medium text-neutral-200">
                  Click to browse or drop images here
                </p>
                <p className="text-xs text-neutral-500 mt-1">
                  Supports multiple PNG, JPG, GIF, WebP files
                </p>
              </div>
            </div>
          ) : (
            <div className="w-full flex-1 my-3 flex flex-col lg:flex-row gap-4 overflow-hidden">
              <CropWorkspace
                activeItem={activeItem}
                crop={crop}
                aspectRatio={aspectRatio}
                previewContainerRef={previewContainerRef}
                onSetPreset={setCropPreset}
                onApplyCrop={() => void applyCrop()}
                onResetCrop={() => void resetCropToOriginal()}
                onCropDrag={handleCropDrag}
                onResizeHandle={handleResizeHandle}
              />

              <ImageQueuePanel
                imageItems={imageItems}
                activeId={activeItem?.id || ""}
                selectedCount={selectedItems.length}
                totalActiveBytes={totalActiveBytes}
                totalSavedPercent={totalSavedPercent}
                outputFormat={outputFormat}
                quality={quality}
                onSelectActive={setActiveId}
                onToggleSelect={toggleItemSelect}
                onRemoveItem={removeItem}
                onAddClick={() => fileInputRef.current?.click()}
                onClearAll={handleResetAll}
                onChangeFormat={setOutputFormat}
                onChangeQuality={setQuality}
              />
            </div>
          )}

          {/* Bottom Action Bar */}
          <div className="w-full flex items-center justify-between pt-3 border-t border-zinc-800">
            <span className="text-xs text-zinc-500 font-mono">
              {selectedItems.length > 0
                ? `Ready to insert: ${selectedItems.length} image(s)`
                : "Select or drop images above"}
            </span>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 rounded-xl border border-zinc-700 text-zinc-300 hover:bg-zinc-800 text-sm font-medium transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={selectedItems.length === 0 || isCompressing}
                onClick={() => void handleSave()}
                className={`px-6 py-2 rounded-xl text-sm font-bold transition shadow-lg cursor-pointer ${
                  selectedItems.length > 0 && !isCompressing
                    ? "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30 active:scale-95"
                    : "bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-700/50"
                }`}
              >
                {isCompressing
                  ? "Compressing..."
                  : `Save ${selectedItems.length > 0 ? `(${selectedItems.length})` : ""} to Canvas`}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
