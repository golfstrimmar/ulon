// design/components/DesignManager.tsx

"use client";

import { useState, useMemo } from "react";
import { ChevronDownIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { FigmaJsonInput } from "@/app/design/components/FigmaJsonInput";
import { FigmaColorsViewer } from "@/app/design/components/FigmaColorsViewer";
import { FigmaTextsViewer } from "@/app/design/components/FigmaTextsViewer";
import { FigmaLibraryMatchPanel } from "@/app/design/components/FigmaLibraryMatchPanel";
import { parseFigmaJsonSafe } from "@/app/design/utils/figmaCssUtils";

export function DesignManager() {
  const [rawJson, setRawJson] = useState("");
  const [showRawInspector, setShowRawInspector] = useState(false);
  const parsedJson = useMemo(() => parseFigmaJsonSafe(rawJson), [rawJson]);

  return (
    <div className="flex flex-col gap-8 mx-auto p-6">
      <FigmaJsonInput
        section="top"
        value={rawJson}
        parsedJson={parsedJson}
        onChange={setRawJson}
        onClear={() => setRawJson("")}
      />
      <FigmaLibraryMatchPanel parsedJson={parsedJson} />

      <div className="border border-zinc-800 rounded-2xl bg-zinc-900/50 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowRawInspector((prev) => !prev)}
          className="w-full flex items-center justify-between px-4 py-3 text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/80 transition cursor-pointer"
        >
          <span className="flex items-center gap-2">
            {showRawInspector ? (
              <ChevronDownIcon className="w-4 h-4" />
            ) : (
              <ChevronRightIcon className="w-4 h-4" />
            )}
            <span>Figma Plugin JSON, Colors & Texts (инспектор)</span>
          </span>
          <span className="text-[11px] text-zinc-500">
            {showRawInspector ? "Скрыть" : "Показать"}
          </span>
        </button>

        {showRawInspector && (
          <div className="flex flex-col gap-8 p-4 pt-2 border-t border-zinc-800/80">
            <FigmaJsonInput
              section="json"
              value={rawJson}
              parsedJson={parsedJson}
              onChange={setRawJson}
              onClear={() => setRawJson("")}
            />
            <FigmaColorsViewer rawJson={rawJson} parsedJson={parsedJson} />
            <FigmaTextsViewer rawJson={rawJson} parsedJson={parsedJson} />
          </div>
        )}
      </div>
    </div>
  );
}
