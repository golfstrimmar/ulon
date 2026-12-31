"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { useRouter } from "next/navigation";
import {
  TrashIcon,
  PlusIcon,
  DocumentDuplicateIcon,
  FolderIcon,
  CheckCircleIcon,
  ArrowUpTrayIcon,
  PhotoIcon,
  BoltIcon,
  RocketLaunchIcon,
  ClipboardDocumentIcon,
} from "@heroicons/react/24/outline";
import {
  getAllFragments,
  saveFragment,
  deleteFragment,
  type FigmaJsonFragment,
} from "@/store/figmaJsonStorage";
import { useFigmaImagesController } from "@/app/design/controllers/useFigmaImagesController";
import { useFigmaSvgController } from "@/app/design/controllers/useFigmaSvgController";
import {
  countImportableFigmaItems,
  importAllFigmaJsonToPlaza,
} from "@/app/design/models/figmaBatchImport.model";
import { extractStructureFromJson } from "@/app/design/models/figmaTextNode.model";
import { composeFigmaPreviewImage } from "@/app/design/utils/composeFigmaPreview";
import ModalFigmaImageCrop from "@/app/design/components/ModalFigmaImageCrop";
import ModalFigmaSvgBatch from "@/app/design/components/ModalFigmaSvgBatch";

interface FigmaJsonInputProps {
  value: string;
  parsedJson?: unknown;
  onChange: (value: string) => void;
  onClear: () => void;
  error?: string | null;
  section?: "all" | "top" | "json";
}

export function FigmaJsonInput({
  value,
  parsedJson,
  onChange,
  onClear,
  error,
  section = "all",
}: FigmaJsonInputProps) {
  const router = useRouter();
  const [fragments, setFragments] = useState<FigmaJsonFragment[]>([]);
  const [activeFragmentId, setActiveFragmentId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingJson, setPendingJson] = useState<string | null>(null);
  const [fragmentName, setFragmentName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [isImportingAll, setIsImportingAll] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [previewSize, setPreviewSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const isMountedRef = useRef(true);
  const loadRequestIdRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    const handlePageShow = () => {
      if (isMountedRef.current) {
        setIsImportingAll(false);
      }
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => {
      isMountedRef.current = false;
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  const {
    images,
    imagesCount,
    hasImages,
    isModalOpen: isImagesModalOpen,
    setIsModalOpen: setIsImagesModalOpen,
    saveImagesToTree,
  } = useFigmaImagesController(value, parsedJson);

  const {
    svgs,
    svgsCount,
    hasSvgs,
    isModalOpen: isSvgModalOpen,
    setIsModalOpen: setIsSvgModalOpen,
    saveSvgsToTree,
  } = useFigmaSvgController(value, parsedJson);

  const hasValidJson = Boolean(
    value.trim() && parsedJson !== null && parsedJson !== undefined,
  );
  const importSummary = useMemo(
    () => (hasValidJson ? countImportableFigmaItems(parsedJson) : null),
    [hasValidJson, parsedJson],
  );

  useEffect(() => {
    let cancelled = false;
    setPreviewSize(null);

    if (!parsedJson) {
      setPreviewImage(null);
      return;
    }

    const structureItems = extractStructureFromJson(parsedJson);
    const hasSectionPreviews = structureItems.some((s) => Boolean(s.preview));

    if (hasSectionPreviews) {
      composeFigmaPreviewImage(structureItems)
        .then((composed) => {
          if (!cancelled) {
            setPreviewImage(composed);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setPreviewImage(
              structureItems.find((s) => s.preview)?.preview ?? null,
            );
          }
        });
      return () => {
        cancelled = true;
      };
    }

    if (
      typeof parsedJson === "object" &&
      parsedJson !== null &&
      "preview" in parsedJson &&
      typeof (parsedJson as { preview?: unknown }).preview === "string"
    ) {
      setPreviewImage((parsedJson as { preview: string }).preview);
    } else {
      setPreviewImage(null);
    }

    return () => {
      cancelled = true;
    };
  }, [parsedJson]);

  const handleImportAllToPlaza = useCallback(async () => {
    if (!parsedJson || isImportingAll) return;
    setImportError(null);
    setIsImportingAll(true);

    try {
      await Promise.race([
        importAllFigmaJsonToPlaza(parsedJson),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error("Превышено время ожидания сохранения")),
            12000,
          ),
        ),
      ]);

      if (isMountedRef.current) {
        setIsImportingAll(false);
      }
      router.push("/plaza");
    } catch (err: unknown) {
      if (isMountedRef.current) {
        setImportError(
          err instanceof Error ? err.message : "Ошибка добавления в Plaza",
        );
      }
    } finally {
      if (isMountedRef.current) {
        setIsImportingAll(false);
      }
    }
  }, [parsedJson, isImportingAll, router]);

  const loadFragments = useCallback(async () => {
    const reqId = ++loadRequestIdRef.current;
    try {
      const list = await getAllFragments();
      if (!isMountedRef.current || reqId !== loadRequestIdRef.current) return;
      setFragments(list);
    } catch (err) {
      console.error("Failed to load fragments from database:", err);
    } finally {
      if (isMountedRef.current && reqId === loadRequestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadFragments();

    const handleUpdated = () => {
      void loadFragments();
    };

    window.addEventListener("figma_fragments:updated", handleUpdated);
    return () => {
      window.removeEventListener("figma_fragments:updated", handleUpdated);
    };
  }, [loadFragments]);

  useEffect(() => {
    if (!isModalOpen) return;
    setNameError(null);
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
    return () => clearTimeout(timer);
  }, [isModalOpen]);

  const initiateNewFragment = (jsonText: string, defaultName = "") => {
    setPendingJson(jsonText);
    setFragmentName(defaultName);
    setNameError(null);
    setIsModalOpen(true);
  };

  const handleSelectFragment = (fragment: FigmaJsonFragment) => {
    setActiveFragmentId(fragment.id);
    setImportError(null);
    onChange(fragment.json);
  };

  const handleDeleteFragment = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();

    try {
      await deleteFragment(id);
      if (!isMountedRef.current) return;
      if (activeFragmentId === id) {
        setActiveFragmentId(null);
        onClear();
      }
      await loadFragments();
    } catch (err) {
      console.error("Failed to delete fragment:", err);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const text = e.clipboardData.getData("text");
    if (!text || !text.trim()) return;

    e.preventDefault();
    const trimmed = text.trim();
    setActiveFragmentId(null);
    setImportError(null);
    onChange(trimmed);
    initiateNewFragment(trimmed);
  };

  const handlePasteFromClipboardButton = async () => {
    setImportError(null);
    try {
      if (!navigator.clipboard?.readText) {
        setImportError(
          "Браузер не даёт доступ к буферу по кнопке — вставьте JSON вручную через Ctrl+V в поле ниже.",
        );
        return;
      }
      const text = await navigator.clipboard.readText();
      if (!isMountedRef.current) return;
      if (!text || !text.trim()) {
        setImportError("Буфер обмена пуст.");
        return;
      }
      const trimmed = text.trim();
      setActiveFragmentId(null);
      onChange(trimmed);
      initiateNewFragment(trimmed);
    } catch {
      if (isMountedRef.current) {
        setImportError(
          "Нет разрешения на чтение буфера — кликните в поле JSON и нажмите Ctrl+V.",
        );
      }
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (!isMountedRef.current) return;
        const text = event.target?.result;
        if (typeof text === "string" && text.trim()) {
          const trimmed = text.trim();
          const suggestedName = file.name.replace(/\.[^/.]+$/, "");
          setActiveFragmentId(null);
          setImportError(null);
          onChange(trimmed);
          initiateNewFragment(trimmed, suggestedName);
        }
      };
      reader.readAsText(file);
    } else {
      const text = e.dataTransfer.getData("text");
      if (text && text.trim()) {
        const trimmed = text.trim();
        setActiveFragmentId(null);
        setImportError(null);
        onChange(trimmed);
        initiateNewFragment(trimmed);
      }
    }
  };

  const handleConfirmSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const trimmedName = fragmentName.trim();
    if (!trimmedName) {
      setNameError("Fragment name is required!");
      inputRef.current?.focus();
      return;
    }

    if (!pendingJson) return;

    try {
      setIsSaving(true);
      const saved = await saveFragment(trimmedName, pendingJson);
      if (!isMountedRef.current) return;
      setActiveFragmentId(saved.id);
      onChange(saved.json);
      setIsModalOpen(false);
      setPendingJson(null);
      setFragmentName("");
      setNameError(null);
      await loadFragments();
    } catch (err) {
      console.error("Failed to save fragment to database:", err);
      if (isMountedRef.current) setNameError("Failed to save to database");
    } finally {
      if (isMountedRef.current) setIsSaving(false);
    }
  };

  const handleCancelModal = () => {
    setIsModalOpen(false);
    setPendingJson(null);
    setFragmentName("");
    setNameError(null);
  };

  const handleClear = () => {
    setActiveFragmentId(null);
    setImportError(null);
    onClear();
  };

  const activeFragment = fragments.find((f) => f.id === activeFragmentId);

  return (
    <section className="flex flex-col gap-4 w-full">
      {section !== "json" && (
        <>
          {/* SAVED JSON FRAGMENTS BANK PANEL */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 flex flex-col gap-3 shadow-md backdrop-blur-sm">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <FolderIcon className="w-5 h-5 text-blue-400" />
            <h3 className="text-sm font-semibold text-zinc-100">
              JSON Fragments Bank
            </h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700/50">
              {fragments.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {activeFragment && (
              <span className="flex items-center gap-1.5 text-xs text-blue-400 bg-blue-950/40 border border-blue-800/50 px-2.5 py-1 rounded-lg">
                <CheckCircleIcon className="w-4 h-4 text-blue-400" />
                Active:{" "}
                <span className="font-semibold text-zinc-100">
                  {activeFragment.name}
                </span>
              </span>
            )}
            <button
              type="button"
              onClick={() => void handlePasteFromClipboardButton()}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 hover:text-blue-200 border border-blue-500/40 transition cursor-pointer"
              title="Вставить JSON из буфера обмена"
            >
              <ClipboardDocumentIcon className="w-3.5 h-3.5" />
              <span>Вставить из буфера</span>
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-zinc-100 border border-zinc-700/60 transition cursor-pointer"
              title="Create / paste new fragment"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              New
            </button>
          </div>
        </div>

        {/* Fragment buttons list */}
        <div className="min-h-[42px] flex items-center">
          {isLoading ? (
            <div className="text-xs text-zinc-500 py-1">Loading bank...</div>
          ) : fragments.length === 0 ? (
            <div className="text-xs text-zinc-500 py-1 flex items-center gap-2">
              <span>📭 Bank is empty.</span>
              <span>
                Paste Figma JSON below — a prompt will open to name and save it
                to the database.
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 w-full">
              {fragments.map((frag) => {
                const isActive = frag.id === activeFragmentId;
                return (
                  <div
                    key={frag.id}
                    className={`group inline-flex items-center rounded-xl border transition-all ${
                      isActive
                        ? "bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-900/30 font-medium"
                        : "bg-zinc-900 hover:bg-zinc-800/90 text-zinc-300 hover:text-white border-zinc-800 hover:border-zinc-700"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectFragment(frag)}
                      className="px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
                      title={`Load: ${frag.name} (${new Date(frag.createdAt).toLocaleDateString()})`}
                    >
                      <DocumentDuplicateIcon
                        className={`w-3.5 h-3.5 ${
                          isActive
                            ? "text-blue-200"
                            : "text-zinc-400 group-hover:text-zinc-200"
                        }`}
                      />
                      <span>{frag.name}</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleDeleteFragment(e, frag.id)}
                      className={`p-1.5 pr-2 rounded-r-xl transition cursor-pointer ${
                        isActive
                          ? "hover:bg-blue-700 text-blue-200 hover:text-white"
                          : "hover:bg-red-500/20 text-zinc-500 hover:text-red-400"
                      }`}
                      title={`Delete "${frag.name}" from database`}
                    >
                      <TrashIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        {(error || importError) && (
          <p className="text-xs text-red-400 bg-red-950/40 border border-red-900/50 rounded-lg p-2.5">
            ⚠️ {importError || error}
          </p>
        )}
      </div>

      {previewImage && (
        <div className="flex flex-col gap-3 w-full bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-sm font-semibold text-zinc-100">
              Preview (as received from plugin)
            </h3>
            {previewSize && (
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-zinc-800 text-zinc-300 border border-zinc-700/60">
                {previewSize.width} × {previewSize.height} px
              </span>
            )}
          </div>
          <div className="w-full overflow-x-auto bg-zinc-950/60 border border-zinc-800 rounded-xl p-2">
            <img
              src={previewImage}
              alt="Figma Preview"
              className="max-w-none block"
              onLoad={(e) => {
                setPreviewSize({
                  width: e.currentTarget.naturalWidth,
                  height: e.currentTarget.naturalHeight,
                });
              }}
            />
          </div>
        </div>
      )}
        </>
      )}

      {/* FIGMA PLUGIN JSON INPUT */}
      {section !== "top" && (
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative flex flex-col gap-2 w-full rounded-2xl border p-4 bg-zinc-900/60 transition-colors ${
          isDragging
            ? "border-blue-500 ring-2 ring-blue-500/30 bg-blue-950/20"
            : "border-zinc-800"
        }`}
      >
        <div className="flex items-center justify-between flex-wrap gap-2">
          <label
            htmlFor="figma-json-input"
            className="text-sm font-semibold text-zinc-200 flex items-center gap-2"
          >
            <span>Figma Plugin JSON</span>
            {activeFragment && (
              <span className="text-xs font-normal text-zinc-400">
                — {activeFragment.name}
              </span>
            )}
          </label>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void handlePasteFromClipboardButton()}
              className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition cursor-pointer"
              title="Вставить JSON из буфера обмена"
            >
              <ClipboardDocumentIcon className="w-3.5 h-3.5" />
              <span>Вставить из буфера</span>
            </button>
            {hasValidJson && importSummary && importSummary.total > 0 && (
              <button
                type="button"
                onClick={() => void handleImportAllToPlaza()}
                disabled={isImportingAll}
                className="flex items-center gap-1.5 text-xs px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold transition shadow-md shadow-indigo-950 cursor-pointer"
                title={`Добавить разом: блоки (${importSummary.nodesCount}), картинки (${importSummary.imagesCount}), SVG (${importSummary.svgsCount}) и перейти на /plaza`}
              >
                <RocketLaunchIcon className="w-3.5 h-3.5" />
                <span>
                  {isImportingAll
                    ? "Переношу в Plaza..."
                    : `Всё на канвас → /plaza (${importSummary.total})`}
                </span>
              </button>
            )}

            {hasImages && (
              <button
                type="button"
                onClick={() => setIsImagesModalOpen(true)}
                className="flex items-center gap-1.5 text-xs px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-md shadow-emerald-950 animate-pulse cursor-pointer"
                title="Crop and optimize images from this JSON"
              >
                <PhotoIcon className="w-3.5 h-3.5" />
                <span>Images ({imagesCount})</span>
              </button>
            )}

            {hasSvgs && (
              <button
                type="button"
                onClick={() => setIsSvgModalOpen(true)}
                className="flex items-center gap-1.5 text-xs px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold transition shadow-md shadow-amber-950 animate-pulse cursor-pointer"
                title="Configure and insert SVGs from this JSON"
              >
                <BoltIcon className="w-3.5 h-3.5" />
                <span>SVGs ({svgsCount})</span>
              </button>
            )}

            {value && !activeFragment && (
              <button
                type="button"
                onClick={() => initiateNewFragment(value)}
                className="text-xs px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium transition cursor-pointer"
              >
                Save to Bank
              </button>
            )}
            {value && (
              <button
                type="button"
                onClick={handleClear}
                className="text-xs text-zinc-400 hover:text-zinc-200 transition cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="relative">
          <textarea
            id="figma-json-input"
            rows={7}
            value={value}
            onPaste={handlePaste}
            onChange={(e) => {
              setActiveFragmentId(null);
              setImportError(null);
              onChange(e.target.value);
            }}
            placeholder="Paste JSON from the Figma plugin (Ctrl+V) or drag and drop a file here..."
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 font-mono text-xs text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-zinc-600 resize-y"
          />

          {isDragging && (
            <div className="absolute inset-0 bg-blue-950/80 border-2 border-dashed border-blue-400 rounded-xl flex flex-col items-center justify-center gap-2 pointer-events-none text-blue-200">
              <ArrowUpTrayIcon className="w-8 h-8 animate-bounce" />
              <span className="text-sm font-semibold">
                Drop file to load into bank
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>
            💡 Paste a JSON fragment (Ctrl+V) — images and SVGs are detected
            automatically.
          </span>
          {value && <span>Size: {(value.length / 1024).toFixed(1)} KB</span>}
        </div>

        {(error || importError) && (
          <p className="text-xs text-red-400 bg-red-950/40 border border-red-900/50 rounded-lg p-2.5">
            ⚠️ {importError || error}
          </p>
        )}
      </div>
      )}

      <ModalFigmaImageCrop
        isOpen={isImagesModalOpen}
        setIsOpen={setIsImagesModalOpen}
        rawImages={images}
        onSaveNodes={saveImagesToTree}
      />

      <ModalFigmaSvgBatch
        isOpen={isSvgModalOpen}
        setIsOpen={setIsSvgModalOpen}
        rawSvgs={svgs}
        onSaveNodes={saveSvgsToTree}
      />

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div
            className="w-full max-w-md bg-zinc-900 border border-zinc-700/80 rounded-2xl p-6 shadow-2xl flex flex-col gap-4 text-zinc-100"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                <FolderIcon className="w-6 h-6" />
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="text-base font-semibold text-zinc-100">
                  Save New Fragment
                </h3>
                <p className="text-xs text-zinc-400">
                  Please enter a name to save this JSON fragment in IndexedDB.
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmSave} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="fragment-name-input"
                  className="text-xs font-semibold text-zinc-300"
                >
                  Fragment Name <span className="text-red-400">*</span>
                </label>
                <input
                  id="fragment-name-input"
                  ref={inputRef}
                  type="text"
                  value={fragmentName}
                  onChange={(e) => {
                    setFragmentName(e.target.value);
                    if (nameError) setNameError(null);
                  }}
                  placeholder="e.g., Hero section, Product card, Footer..."
                  className={`w-full bg-zinc-950 border rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none transition ${
                    nameError
                      ? "border-red-500 ring-2 ring-red-500/20"
                      : "border-zinc-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  }`}
                  autoComplete="off"
                />
                {nameError ? (
                  <span className="text-xs text-red-400">{nameError}</span>
                ) : (
                  <span className="text-[11px] text-zinc-500">
                    Proceeding with the fragment is blocked until a name is
                    entered.
                  </span>
                )}
              </div>

              {pendingJson && (
                <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl p-3 flex flex-col gap-1 text-[11px] text-zinc-400">
                  <div className="flex justify-between">
                    <span>JSON Size:</span>
                    <span className="font-mono text-zinc-200">
                      {(pendingJson.length / 1024).toFixed(1)} KB
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Character Count:</span>
                    <span className="font-mono text-zinc-200">
                      {pendingJson.length.toLocaleString()}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={handleCancelModal}
                  disabled={isSaving}
                  className="px-4 py-2 text-xs rounded-xl text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !fragmentName.trim()}
                  className="px-5 py-2 text-xs rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-medium transition cursor-pointer disabled:cursor-not-allowed shadow-md shadow-blue-900/30 flex items-center gap-1.5"
                >
                  {isSaving ? "Saving..." : "Save to Database"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
