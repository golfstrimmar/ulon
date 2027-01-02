"use client";

import React, { useCallback, useRef, useState } from "react";
import type { TracingSectionContext } from "@/actions/generateWireframeLayoutAction";
import { useHtmlImportController } from "@/lib/htmlImport/useHtmlImportController";
import type { HtmlBlock } from "@/lib/htmlImport/extractHtmlBlocks";
import type { HtmlNode } from "@/types/HtmlNode";
import type { DesignManualBox } from "@/app/design/utils/figmaWireframeMapper";
import {
  WireframeTracerOverlay,
  useWireframeTracer,
} from "@/features/wireframe-tracer";
import {
  ArrowPathIcon,
  RocketLaunchIcon,
  TrashIcon,
  DocumentMagnifyingGlassIcon,
} from "@heroicons/react/24/outline";

const SECTION_CONTEXT_OPTIONS: Array<{
  id: TracingSectionContext;
  label: string;
}> = [
  { id: "auto", label: "Auto" },
  { id: "header", label: "Header" },
  { id: "hero", label: "Hero" },
  { id: "faq", label: "FAQ" },
  { id: "form", label: "Form" },
  { id: "gallery", label: "Gallery" },
  { id: "slider", label: "Slider" },
  { id: "footer", label: "Footer" },
];

const MANUAL_BOX_TAGS = [
  "",
  "section",
  "header",
  "footer",
  "nav",
  "div",
  "ul",
  "li",
  "button",
] as const;

const MANUAL_DIRECTION_OPTIONS: Array<{
  id: "auto" | "row" | "column" | "wrap";
  label: string;
}> = [
  { id: "auto", label: "auto" },
  { id: "row", label: "row" },
  { id: "column", label: "col" },
  { id: "wrap", label: "wrap" },
];

function BlockRow({
  block,
  isExpanded,
  onToggle,
}: {
  block: HtmlBlock;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className={`rounded-lg border transition-colors ${
        isExpanded
          ? "border-indigo-500/60 bg-indigo-950/20"
          : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-2 px-2.5 py-2 text-left cursor-pointer"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border shrink-0"
            style={{
              borderColor: "rgba(99,102,241,0.4)",
              backgroundColor: "rgba(99,102,241,0.12)",
              color: "#a5b4fc",
            }}
          >
            {block.tag}
          </span>
          {block.className && (
            <span className="truncate font-mono text-[10px] text-emerald-400">
              .{block.className.split(/\s+/).slice(0, 3).join(" .")}
            </span>
          )}
          {block.text && (
            <span className="truncate text-[11px] text-zinc-300">
              “{block.text.slice(0, 60)}
              {block.text.length > 60 ? "…" : ""}”
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {block.hasImage && (
            <span
              className="text-[10px] px-1 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
              title="Содержит img"
            >
              img
            </span>
          )}
          {block.hasSvg && (
            <span
              className="text-[10px] px-1 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30"
              title="Содержит svg"
            >
              svg
            </span>
          )}
          {block.hasAction && (
            <span
              className="text-[10px] px-1 py-0.5 rounded bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/30"
              title="Содержит a/button"
            >
              action
            </span>
          )}
          <span className="font-mono text-[10px] text-zinc-500">
            {block.childCount} детей
          </span>
        </div>
      </button>

      {isExpanded && (
        <div className="px-2.5 pb-2.5 pt-1 border-t border-zinc-800/80 text-[10px] font-mono text-zinc-400 space-y-1">
          <div>
            <span className="text-zinc-500">id:</span> {block.id}
          </div>
          {block.style && (
            <div className="break-all">
              <span className="text-zinc-500">style:</span>{" "}
              <span className="text-emerald-400">
                {block.style.slice(0, 200)}
              </span>
            </div>
          )}
          <div>
            <span className="text-zinc-500">depth:</span> {block.depth}
          </div>
        </div>
      )}
    </div>
  );
}

function NodeTreeView({
  nodes,
  depth = 0,
}: {
  nodes: HtmlNode[];
  depth?: number;
}) {
  return (
    <div className="flex flex-col gap-1">
      {nodes.map((node, idx) => {
        const tag = (node.tag || "div").toLowerCase();
        const children = Array.isArray(node.children)
          ? node.children.filter((c): c is HtmlNode => typeof c !== "string")
          : [];
        return (
          <div
            key={node._key || `${depth}-${idx}`}
            className="flex flex-col gap-1"
          >
            <div
              className="flex items-center gap-1.5 font-mono text-[10px]"
              style={{ paddingLeft: `${depth * 12}px` }}
            >
              <span className="text-indigo-300 font-bold">{tag}</span>
              {node.class && (
                <span className="text-emerald-400 truncate max-w-[200px]">
                  .{node.class.split(/\s+/).slice(0, 2).join(" .")}
                </span>
              )}
              {node.text && (
                <span className="text-zinc-400 truncate max-w-[200px]">
                  “{node.text.slice(0, 40)}”
                </span>
              )}
            </div>
            {children.length > 0 && (
              <NodeTreeView nodes={children} depth={depth + 1} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function HtmlSourceInput() {
  const controller = useHtmlImportController();
  const { state } = controller;
  const screenshotInputRef = useRef<HTMLInputElement>(null);
  const htmlFileInputRef = useRef<HTMLInputElement>(null);
  const traceCanvasRef = useRef<HTMLDivElement | null>(null);

  const [isDraggingHtml, setIsDraggingHtml] = useState(false);
  const [isDraggingShot, setIsDraggingShot] = useState(false);
  const [expandedBlockId, setExpandedBlockId] = useState<string | null>(null);
  const [showTree, setShowTree] = useState(false);

  const manualBoxes = state.manualBoxes ?? [];
  const setManualBoxes = controller.setManualBoxes;

  const tracer = useWireframeTracer<DesignManualBox>({
    containerRef: traceCanvasRef,
    boxes: manualBoxes,
    setBoxes: setManualBoxes,
    isActive:
      Boolean(state.screenshotDataUrl) && !state.isRunning && state.isParsed,
    isModalOpen: false,
  });

  const handleScreenshotFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          controller.setScreenshotDataUrl(reader.result);
          controller.setManualBoxes([]);
        }
      };
      reader.readAsDataURL(file);
    },
    [controller],
  );

  const handleHtmlFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          controller.setHtml(reader.result);
        }
      };
      reader.readAsText(file);
    },
    [controller],
  );

  const handleScreenshotDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDraggingShot(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleScreenshotFile(file);
    },
    [handleScreenshotFile],
  );

  const handleHtmlDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDraggingHtml(false);
      const file = e.dataTransfer.files?.[0];
      if (file) {
        handleHtmlFile(file);
        return;
      }
      const text = e.dataTransfer.getData("text/plain");
      if (text && text.trim()) controller.setHtml(text);
    },
    [controller, handleHtmlFile],
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      const text = e.clipboardData.getData("text/plain");
      if (text && text.trim()) {
        e.preventDefault();
        controller.setHtml(text.trim());
      }
    },
    [controller],
  );

  const handleUpdateBoxDirection = useCallback(
    (boxId: string, dir: "auto" | "row" | "column" | "wrap") => {
      controller.setManualBoxes((prev) =>
        prev.map((b) => (b.id === boxId ? { ...b, hintDirection: dir } : b)),
      );
    },
    [controller],
  );

  const handleClearManualBoxes = useCallback(() => {
    controller.clearManualBoxes();
    tracer.setSelectedBoxId(null);
  }, [controller, tracer]);

  const hasManualBoxes = manualBoxes.length > 0;
  const canDrawBoxes =
    Boolean(state.screenshotDataUrl) && !state.isRunning && state.isParsed;

  const screenshotW = state.screenshotSize.width;
  const screenshotH = state.screenshotSize.height;

  return (
    <section className="flex flex-col gap-4 w-full">
      {/* Header */}
      <div>
        <h3 className="text-sm font-semibold text-zinc-100">
          HTML / Screenshot Import
        </h3>
        <p className="text-xs text-zinc-400">
          Шаг 1: разберите HTML в чистые блоки. Шаг 2: нарисуйте рамки-области на
          скриншоте (1:1) и соберите на канвас через AI + шаблоны.
        </p>
      </div>

      {/* Screenshot dropzone + preview + tracer */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingShot(true);
        }}
        onDragLeave={() => setIsDraggingShot(false)}
        onDrop={handleScreenshotDrop}
        className={`relative flex flex-col gap-2 rounded-2xl border-2 border-dashed p-4 transition-colors ${
          isDraggingShot
            ? "border-indigo-400 bg-indigo-500/10"
            : state.screenshotDataUrl
              ? "border-emerald-500/60 bg-emerald-500/5"
              : "border-zinc-700 bg-zinc-900/40"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-zinc-200">
            Скриншот секции{" "}
            {state.screenshotDataUrl
              ? `— ${screenshotW}×${screenshotH} px (1:1)`
              : "(опционально, нужен для ручной разметки)"}
          </span>
          <div className="flex items-center gap-2">
            <input
              ref={screenshotInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleScreenshotFile(file);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => screenshotInputRef.current?.click()}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition cursor-pointer"
            >
              📷 Upload
            </button>
            {state.screenshotDataUrl && (
              <button
                type="button"
                onClick={() => {
                  controller.setScreenshotDataUrl(null);
                  controller.setManualBoxes([]);
                }}
                className="text-[11px] px-2 py-1 rounded-lg bg-zinc-800 hover:bg-red-900/60 text-zinc-300 hover:text-red-300 border border-zinc-700 transition cursor-pointer"
                title="Убрать скриншот (и рамки)"
              >
                <TrashIcon className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {state.screenshotDataUrl ? (
          <div
            className="relative rounded-lg overflow-auto border border-zinc-800 bg-black/40 custom-scrollbar"
            style={{ maxHeight: "70vh" }}
          >
            {state.isParsed && !state.isRunning ? (
              <div
                ref={traceCanvasRef}
                className="relative select-none"
                style={{
                  width: screenshotW || "auto",
                  height: screenshotH || "auto",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={state.screenshotDataUrl}
                  alt="Section screenshot"
                  draggable={false}
                  className="block pointer-events-none select-none"
                  style={{
                    width: screenshotW || "auto",
                    height: screenshotH || "auto",
                  }}
                  onLoad={(e) => {
                    controller.setScreenshotSize({
                      width: e.currentTarget.naturalWidth,
                      height: e.currentTarget.naturalHeight,
                    });
                  }}
                />
                <WireframeTracerOverlay<DesignManualBox>
                  isActive={canDrawBoxes}
                  viewportWidth={screenshotW || 1440}
                  viewportHeight={screenshotH || 900}
                  boxes={manualBoxes}
                  selectedBoxId={tracer.selectedBoxId}
                  currentBox={tracer.currentBox}
                  availableTags={MANUAL_BOX_TAGS}
                  emptyTagLabel="auto"
                  backdropClassName="bg-transparent overflow-visible"
                  onSelectBox={tracer.setSelectedBoxId}
                  onPointerDown={tracer.handlePointerDown}
                  onPointerMove={tracer.handlePointerMove}
                  onPointerUp={tracer.finishInteraction}
                  onPointerCancel={tracer.handlePointerCancel}
                  onStartMoveBox={tracer.startMoveBox}
                  onStartResizeBox={tracer.startResizeBox}
                  onUpdateTag={tracer.updateBoxTag}
                  onDeleteBox={tracer.deleteBox}
                  getBoxMeta={(box) => {
                    const dirHint =
                      box.hintDirection && box.hintDirection !== "auto"
                        ? box.hintDirection
                        : undefined;
                    return {
                      displayTag: box.tag || "auto",
                      badgeLabel: dirHint,
                      accentVariant: box.tag === "ul" ? "ul" : "donor",
                    };
                  }}
                  renderToolbarActions={(box) => (
                    <div className="flex items-center gap-0.5 ml-1 pl-1 border-l border-zinc-700">
                      {MANUAL_DIRECTION_OPTIONS.map((dir) => {
                        const activeDir = box.hintDirection || "auto";
                        return (
                          <button
                            key={dir.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpdateBoxDirection(box.id, dir.id);
                            }}
                            className={`px-1 py-0.5 rounded border text-[9px] cursor-pointer transition ${
                              activeDir === dir.id
                                ? "bg-fuchsia-600 border-fuchsia-400 text-white font-bold"
                                : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
                            }`}
                            title={`Направление: ${dir.label}`}
                          >
                            {dir.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                />
              </div>
            ) : (
              <div className="flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={state.screenshotDataUrl}
                  alt="Section screenshot"
                  className="block max-w-full h-auto object-contain"
                  onLoad={(e) => {
                    controller.setScreenshotSize({
                      width: e.currentTarget.naturalWidth,
                      height: e.currentTarget.naturalHeight,
                    });
                  }}
                />
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-center text-[11px] text-zinc-500 py-4">
            Перетащите скриншот или нажмите Upload
          </div>
        )}

        {state.screenshotDataUrl && state.isParsed && (
          <div className="text-[11px] text-zinc-400 flex items-center justify-between gap-2 flex-wrap">
            <span>
              {canDrawBoxes
                ? "Скриншот 1:1. Зажмите ЛКМ и тяните рамку. Клик по рамке — тег и направление (row/col/wrap). Del — удалить."
                : "Рамки можно рисовать после шага 1 (Разобрать HTML)."}
            </span>
            {hasManualBoxes && (
              <button
                type="button"
                disabled={state.isRunning}
                onClick={handleClearManualBoxes}
                className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-zinc-800 hover:bg-red-950/60 text-zinc-300 hover:text-red-300 border border-zinc-700 transition cursor-pointer disabled:opacity-40"
              >
                <TrashIcon className="w-3 h-3" />
                Очистить рамки ({manualBoxes.length})
              </button>
            )}
          </div>
        )}
      </div>

      {/* HTML dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingHtml(true);
        }}
        onDragLeave={() => setIsDraggingHtml(false)}
        onDrop={handleHtmlDrop}
        className={`relative rounded-2xl border-2 border-dashed p-4 transition-colors ${
          isDraggingHtml
            ? "border-indigo-400 bg-indigo-500/10"
            : "border-zinc-700 bg-zinc-900/40"
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-xs font-semibold text-zinc-200">
            HTML (outerHTML) — обязательно
          </span>
          <div className="flex items-center gap-2">
            <input
              ref={htmlFileInputRef}
              type="file"
              accept=".html,.htm,text/html"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleHtmlFile(file);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => htmlFileInputRef.current?.click()}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition cursor-pointer"
            >
              📁 File
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  if (!navigator.clipboard?.readText) return;
                  const text = await navigator.clipboard.readText();
                  if (text && text.trim()) controller.setHtml(text.trim());
                } catch {
                  // ignore
                }
              }}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition cursor-pointer"
            >
              📋 Paste
            </button>
            {state.html && (
              <button
                type="button"
                onClick={() => controller.setHtml("")}
                className="text-[11px] px-2 py-1 rounded-lg bg-zinc-800 hover:bg-red-900/60 text-zinc-300 hover:text-red-300 border border-zinc-700 transition cursor-pointer"
                title="Очистить"
              >
                <TrashIcon className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <textarea
          value={state.html}
          onPaste={handlePaste}
          onChange={(e) => controller.setHtml(e.target.value)}
          placeholder="Вставьте outerHTML корневого элемента секции (DevTools → Copy outerHTML)…"
          rows={7}
          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 font-mono text-[11px] text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder:text-zinc-600 resize-y"
        />

        {state.html && (
          <div className="mt-1 text-[10px] text-zinc-500 text-right">
            {(state.html.length / 1024).toFixed(1)} KB
          </div>
        )}
      </div>

      {/* Section name + context + parse button */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] text-zinc-400 uppercase tracking-wider">
            Section Name
          </span>
          <input
            type="text"
            value={state.sectionName}
            onChange={(e) => controller.setSectionName(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] text-zinc-400 uppercase tracking-wider">
            Section Context
          </span>
          <select
            value={state.sectionContext}
            onChange={(e) =>
              controller.setSectionContext(
                e.target.value as TracingSectionContext,
              )
            }
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            {SECTION_CONTEXT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id} className="bg-zinc-950">
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          disabled={!state.html.trim() || state.isRunning}
          onClick={() => controller.parse()}
          className="flex items-center justify-center gap-1.5 text-xs px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:border disabled:border-zinc-700 text-white font-bold transition cursor-pointer disabled:cursor-not-allowed shadow-md shadow-cyan-950/40"
        >
          <DocumentMagnifyingGlassIcon className="w-3.5 h-3.5" />
          <span>Разобрать HTML (шаг 1)</span>
        </button>
      </div>

      {/* Parse error */}
      {state.parseError && (
        <p className="text-xs text-red-400 bg-red-950/40 border border-red-900/50 rounded-lg p-2.5">
          ⚠️ {state.parseError}
        </p>
      )}

      {/* Step 1 result: blocks + tree */}
      {state.isParsed && state.blocks.length > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-emerald-300">
                Шаг 1: предварительный пакет
              </span>
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-200 border border-emerald-500/30">
                {state.blocks.length} блоков
              </span>
              <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 border border-zinc-700">
                {state.totalParsedNodes} узлов
              </span>
              {hasManualBoxes && (
                <span className="rounded bg-fuchsia-500/15 px-1.5 py-0.5 font-mono text-[10px] text-fuchsia-300 border border-fuchsia-500/30">
                  рамок: {manualBoxes.length}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowTree((v) => !v)}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 transition cursor-pointer"
            >
              {showTree ? "Скрыть дерево" : "Показать дерево"}
            </button>
          </div>

          <div className="flex flex-col gap-1.5 max-h-[280px] overflow-y-auto pr-1">
            {state.blocks.map((block) => (
              <BlockRow
                key={block.id}
                block={block}
                isExpanded={expandedBlockId === block.id}
                onToggle={() =>
                  setExpandedBlockId((prev) =>
                    prev === block.id ? null : block.id,
                  )
                }
              />
            ))}
          </div>

          {showTree && state.parsedNodes.length > 0 && (
            <div className="mt-2 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 max-h-[300px] overflow-y-auto">
              <div className="mb-2 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                Наши ноды (HtmlNode[])
              </div>
              <NodeTreeView nodes={state.parsedNodes} />
            </div>
          )}

          {(state.extractedScripts.length > 0 ||
            state.extractedScss.length > 0) && (
            <div className="text-[10px] font-mono text-zinc-500 border-t border-zinc-800 pt-2">
              Вырезано:{" "}
              {state.extractedScripts.length > 0 && (
                <span className="text-amber-400">
                  {state.extractedScripts.length} скриптов
                </span>
              )}
              {state.extractedScripts.length > 0 &&
                state.extractedScss.length > 0 &&
                " · "}
              {state.extractedScss.length > 0 && (
                <span className="text-amber-400">
                  {state.extractedScss.length} байт стилей
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Step 2: run pipeline */}
      {state.isParsed && state.blocks.length > 0 && (
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800">
          <span className="text-[11px] text-zinc-500">
            {hasManualBoxes
              ? `Шаг 1 готов. Рамок: ${manualBoxes.length}. Запуск сборки с ручным скелетом.`
              : "Шаг 1 готов. Запуск сборки (AI сам разобьёт на группы)."}
          </span>
          <button
            type="button"
            disabled={state.isRunning}
            onClick={() => void controller.runPipeline()}
            className="flex items-center gap-1.5 text-xs px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:border disabled:border-zinc-700 text-white font-bold transition cursor-pointer disabled:cursor-not-allowed shadow-md shadow-indigo-950/50"
          >
            {state.isRunning ? (
              <>
                <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" />
                <span>Сборка…</span>
              </>
            ) : (
              <>
                <RocketLaunchIcon className="w-3.5 h-3.5" />
                <span>
                  Собрать на канвас (шаг 2)
                  {hasManualBoxes ? ` · ${manualBoxes.length} рам.` : ""}
                </span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Step 2 errors / status */}
      {state.error && (
        <p className="text-xs text-red-400 bg-red-950/40 border border-red-900/50 rounded-lg p-2.5">
          ⚠️ {state.error}
        </p>
      )}
      {state.status && (
        <p className="text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-800/50 rounded-lg p-2.5">
          ✅ {state.status}
        </p>
      )}

      {/* Step 2 progress */}
      {state.isRunning && (
        <div className="rounded-xl border border-indigo-400/40 bg-[#090d16]/95 px-4 py-3">
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-200">
              <ArrowPathIcon className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-400" />
              <span className="truncate font-medium">
                {state.stepText || "Обработка…"}
              </span>
            </div>
            <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-indigo-300">
              {state.progress}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 transition-[width] duration-300 ease-out"
              style={{ width: `${state.progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Reset */}
      {state.html && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={state.isRunning}
            onClick={controller.reset}
            className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300 border border-zinc-700 transition cursor-pointer"
          >
            Reset
          </button>
        </div>
      )}
    </section>
  );
}