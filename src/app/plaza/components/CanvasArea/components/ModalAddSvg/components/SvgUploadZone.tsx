"use client";

import React from "react";

interface SvgUploadZoneProps {
  activeTab: "upload" | "paste";
  setActiveTab: (tab: "upload" | "paste") => void;
  rawSvgInput: string;
  onChangeRawInput: (val: string) => void;
  parseError: string | null;
  isDragging: boolean;
  setIsDragging: (dragging: boolean) => void;
  onDropFiles: (files: FileList) => void;
  onClickBrowse: () => void;
  onParseRawText: (text: string) => void;
}

export function SvgUploadZone({
  activeTab,
  setActiveTab,
  rawSvgInput,
  onChangeRawInput,
  parseError,
  isDragging,
  setIsDragging,
  onDropFiles,
  onClickBrowse,
  onParseRawText,
}: SvgUploadZoneProps) {
  return (
    <div className="w-full max-w-2xl flex flex-col gap-4">
      <div className="flex items-center justify-center gap-2 p-1 bg-neutral-900 border border-neutral-800 rounded-xl self-center">
        <button
          onClick={() => setActiveTab("upload")}
          className={`px-4 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
            activeTab === "upload"
              ? "bg-neutral-800 text-white shadow-sm"
              : "text-neutral-400 hover:text-neutral-200"
          }`}
        >
          📁 Upload Multiple .svg Files
        </button>
        <button
          onClick={() => setActiveTab("paste")}
          className={`px-4 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
            activeTab === "paste"
              ? "bg-neutral-800 text-white shadow-sm"
              : "text-neutral-400 hover:text-neutral-200"
          }`}
        >
          📋 Paste SVG Code
        </button>
      </div>

      {activeTab === "upload" ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files) onDropFiles(e.dataTransfer.files);
          }}
          onClick={onClickBrowse}
          className={`w-full h-[280px] border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${
            isDragging
              ? "border-blue-500 bg-blue-500/10 scale-[1.01]"
              : "border-neutral-700 hover:border-neutral-500 bg-neutral-900/50 hover:bg-neutral-900/80"
          }`}
        >
          <div className="p-4 rounded-full bg-neutral-800 text-neutral-300 mb-3 shadow-inner">
            <svg
              className="w-8 h-8"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="M12 4.5v15m7.5-7.5h-15M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14"
              />
            </svg>
          </div>
          <p className="text-base font-medium text-neutral-200">
            Click to choose or drop multiple .svg files here
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            Вы можете выбрать сразу 10, 50 или 100 иконок одновременно
          </p>
        </div>
      ) : (
        <div className="w-full flex flex-col gap-3">
          <textarea
            value={rawSvgInput}
            onChange={(e) => onChangeRawInput(e.target.value)}
            placeholder={`Вставьте один или несколько SVG подряд:\n<svg ...>...</svg>\n<svg ...>...</svg>`}
            rows={8}
            className="w-full p-3.5 bg-neutral-900/90 border border-neutral-700 rounded-xl text-xs font-mono text-neutral-200 placeholder-neutral-600 outline-none focus:border-blue-500 transition-all resize-y"
          />

          <div className="flex items-center justify-end">
            <button
              onClick={() => onParseRawText(rawSvgInput)}
              disabled={!rawSvgInput.trim()}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-neutral-800 disabled:text-neutral-600 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
            >
              Parse & Add to List
            </button>
          </div>
        </div>
      )}

      {parseError && (
        <div className="p-3 bg-red-950/40 border border-red-800/80 rounded-xl text-xs text-red-300">
          {parseError}
        </div>
      )}
    </div>
  );
}
