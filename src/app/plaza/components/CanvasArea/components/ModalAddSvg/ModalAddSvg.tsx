"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import ButtonClose from "@/components/ButtonClose";
import type { HtmlNode } from "@/types/HtmlNode";
import { useModalAddSvg } from "./useModalAddSvg";
import { SvgUploadZone } from "./components/SvgUploadZone";
import { SvgGallerySettings } from "./components/SvgGallerySettings";

export interface ModalAddSvgProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  onSaveNodes?: (nodes: HtmlNode[]) => void;
}

export default function ModalAddSvg({
  isOpen,
  setIsOpen,
  onSaveNodes,
}: ModalAddSvgProps) {
  const {
    activeTab,
    setActiveTab,
    rawSvgInput,
    setRawSvgInput,
    parseError,
    setParseError,
    svgItems,
    outputMode,
    setOutputMode,
    targetHeight,
    targetWidth,
    lockAspectRatio,
    setLockAspectRatio,
    wrapperClass,
    setWrapperClass,
    colorMode,
    setColorMode,
    customColor,
    setCustomColor,
    isDragging,
    setIsDragging,
    fileInputRef,
    selectedCount,
    handleResetAll,
    handleHeightChange,
    handleWidthChange,
    processFiles,
    processRawText,
    handleFileChange,
    toggleItemSelect,
    removeItem,
    selectAll,
    handleSave,
  } = useModalAddSvg({ isOpen, setIsOpen, onSaveNodes });

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeInOut" }}
          className="fixed inset-0 w-screen h-screen bg-black/98 z-50 overflow-y-auto custom-scrollbar flex flex-col items-center justify-between p-6 sm:p-8"
        >
          <div className="absolute top-6 right-8 z-10">
            <ButtonClose setClose={setIsOpen} />
          </div>

          <div className="w-full text-center mt-1">
            <h2 className="text-2xl font-bold text-neutral-100 tracking-wide">
              Batch Add SVG Vectors
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
              Загружайте пачками любые SVG: файлы, папки или множественный код.
            </p>
          </div>

          <div className="w-full max-w-5xl my-auto flex flex-col items-center py-4">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".svg,image/svg+xml"
              multiple
              className="hidden"
            />

            {svgItems.length === 0 ? (
              <SvgUploadZone
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                rawSvgInput={rawSvgInput}
                onChangeRawInput={(val) => {
                  setRawSvgInput(val);
                  setParseError(null);
                }}
                parseError={parseError}
                isDragging={isDragging}
                setIsDragging={setIsDragging}
                onDropFiles={(files) => void processFiles(files)}
                onClickBrowse={() => fileInputRef.current?.click()}
                onParseRawText={processRawText}
              />
            ) : (
              <SvgGallerySettings
                svgItems={svgItems}
                selectedCount={selectedCount}
                outputMode={outputMode}
                setOutputMode={setOutputMode}
                targetWidth={targetWidth}
                targetHeight={targetHeight}
                lockAspectRatio={lockAspectRatio}
                setLockAspectRatio={setLockAspectRatio}
                wrapperClass={wrapperClass}
                setWrapperClass={setWrapperClass}
                colorMode={colorMode}
                setColorMode={setColorMode}
                customColor={customColor}
                setCustomColor={setCustomColor}
                onSelectAll={selectAll}
                onAddMoreClick={() => fileInputRef.current?.click()}
                onResetAll={handleResetAll}
                onToggleSelect={toggleItemSelect}
                onRemoveItem={removeItem}
                onHeightChange={handleHeightChange}
                onWidthChange={handleWidthChange}
              />
            )}
          </div>

          {/* Нижний бар сохранения */}
          <div className="w-full max-w-5xl flex items-center justify-between pt-4 border-t border-neutral-800">
            <span className="text-xs text-neutral-500">
              {selectedCount > 0
                ? `Готово к сохранению: ${selectedCount} шт.`
                : "Выберите или загрузите SVG"}
            </span>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-neutral-700 text-neutral-300 hover:bg-neutral-800 text-sm font-medium transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={selectedCount === 0}
                onClick={() => void handleSave()}
                className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition shadow-lg cursor-pointer ${
                  selectedCount > 0
                    ? "bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/30 active:scale-95"
                    : "bg-neutral-800 text-neutral-500 cursor-not-allowed border border-neutral-700/50"
                }`}
              >
                Save {selectedCount > 0 ? `(${selectedCount})` : ""} to Canvas
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
