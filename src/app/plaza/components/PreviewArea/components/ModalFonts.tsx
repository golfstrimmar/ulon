"use client";
import React, { useRef, useState } from "react";
import { usePreviewArea } from "@/app/plaza/components/PreviewArea/hooks/usePreviewArea";
import { motion, AnimatePresence } from "framer-motion";
//  ─────🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹🔹──────
export default function ModalFonts() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [customFamily, setCustomFamily] = useState<string>("");
  const {
    isFontsPanelOpen,
    newFontInput,
    setNewFontInput,
    fontEntries,
    defaultFont,
    detectedFamilies,
    handleAddFont,
    handleRemoveFont,
    handleSetDefaultFont,
    handleUploadFontFiles,
    isUploadingFont,
    fontUploadError,
  } = usePreviewArea();

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await handleUploadFontFiles(files, customFamily);
      setCustomFamily("");
    }
    e.target.value = "";
  };
  return (
    <AnimatePresence>
      {isFontsPanelOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0, y: 0 }}
          animate={{ height: "auto", opacity: 1, y: 0 }}
          exit={{ height: 0, opacity: 0, y: 0 }}
          transition={{ duration: 0.2, ease: "easeInOut" }}
          className=" px-4 py-3 bg-zinc-950/95 border-b border-zinc-800/80 flex flex-col gap-2.5 z-50"
        >
          <form
            onSubmit={handleAddFont}
            className="flex flex-col sm:flex-row items-stretch sm:items-start gap-2"
          >
            <div className="flex-1 flex flex-col gap-1">
              <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                Insert &lt;link rel="stylesheet" ...&gt; or @font-face CSS (avoid external CDNs for DSGVO):
              </label>
              <textarea
                value={newFontInput}
                onChange={(e) => setNewFontInput(e.target.value)}
                rows={2}
                placeholder={`<link href="/fonts/my-font.css" rel="stylesheet">`}
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded bg-zinc-900 border border-zinc-700 focus:border-indigo-500 focus:outline-none text-zinc-100 placeholder-zinc-600 transition resize-none custom-scrollbar"
              />
              {/https?:\/\//i.test(newFontInput) && (
                <p className="text-[11px] text-amber-400 bg-amber-950/40 border border-amber-500/30 rounded px-2 py-1">
                  DSGVO warning: external font URLs expose visitor IP addresses
                  to third-party servers. For production in Germany/EU, host
                  fonts locally (@font-face / .woff2).
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={!newFontInput.trim()}
              className="px-4 py-2 self-end sm:self-center bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold rounded-lg transition cursor-pointer shrink-0 shadow"
            >
              + Add to &lt;head&gt;
            </button>
          </form>

          {/* Загрузка локального файла шрифта → @font-face в общие стили */}
          <div className="flex flex-col gap-1.5 pt-1 border-t border-zinc-800/80">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                value={customFamily}
                onChange={(e) => setCustomFamily(e.target.value)}
                placeholder="font-family (optional, auto from filename)"
                className="sm:w-64 px-2.5 py-1.5 text-xs font-mono rounded bg-zinc-900 border border-zinc-700 focus:border-indigo-500 focus:outline-none text-zinc-100 placeholder-zinc-600 transition"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept=".woff2,.woff,.ttf,.otf,.eot"
                multiple
                onChange={onFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={isUploadingFont}
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 border border-zinc-700 text-zinc-200 text-xs font-mono rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>📁</span>
                <span>
                  {isUploadingFont
                    ? "Uploading & compiling @font-face..."
                    : "Upload font file (.woff2, .woff, .ttf, .otf)"}
                </span>
              </button>
            </div>
            {fontUploadError && (
              <p className="text-[11px] text-red-400 bg-red-950/40 border border-red-500/30 rounded px-2 py-1 font-mono">
                {fontUploadError}
              </p>
            )}
          </div>

          {/* Список распознанных семейств шрифтов */}
          {detectedFamilies.length > 0 && (
            <div className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono text-zinc-400 font-semibold uppercase tracking-wider">
                Active fonts:
              </span>
              {detectedFamilies.map((fam) => {
                const isDef = defaultFont === fam;
                const slug = fam.toLowerCase().replace(/\s+/g, "-");
                return (
                  <div
                    key={fam}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-800 border border-zinc-700 text-xs font-mono text-zinc-200"
                  >
                    <span className="font-semibold text-indigo-300">{fam}</span>
                    <span className="text-[10px] text-zinc-400 font-mono">
                      (class:{" "}
                      <code className="text-emerald-400">font-{slug}</code>)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSetDefaultFont(fam)}
                      className={`ml-1 text-[10px] px-1.5 py-0.5 rounded cursor-pointer transition ${
                        isDef
                          ? "bg-emerald-600 text-white font-bold"
                          : "bg-zinc-700 hover:bg-zinc-600 text-zinc-300"
                      }`}
                      title={
                        isDef
                          ? "Active as the font of the entire website"
                          : "Make the font of the entire website"
                      }
                    >
                      {isDef ? "✓ Default" : "Make Default"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Список подключенных тегов */}
          {fontEntries.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                Code in &lt;head&gt;:
              </span>
              {fontEntries.map((font, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-750 text-zinc-300 text-[11px] font-mono max-w-full"
                >
                  <span className="truncate max-w-[450px]" title={font}>
                    {font.replace(/\n\s*/g, " ")}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFont(font)}
                    className="text-zinc-500 hover:text-red-400 font-bold transition cursor-pointer text-xs leading-none"
                    title="Удалить"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[10px] text-zinc-600 font-mono">
              Paste the Google Fonts code, and the font will instantly connect
              to preview.
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
