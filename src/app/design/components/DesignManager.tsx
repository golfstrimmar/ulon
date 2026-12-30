// design/components/DesignManager.tsx

"use client";

import { useState, useMemo } from "react";
import { FigmaJsonInput } from "@/app/design/components/FigmaJsonInput";
import { FigmaColorsViewer } from "@/app/design/components/FigmaColorsViewer";
import { FigmaTextsViewer } from "@/app/design/components/FigmaTextsViewer";
import { FigmaLibraryMatchPanel } from "@/app/design/components/FigmaLibraryMatchPanel";
import { parseFigmaJsonSafe } from "@/app/design/utils/figmaCssUtils";

export function DesignManager() {
  const [rawJson, setRawJson] = useState("");
  const parsedJson = useMemo(() => parseFigmaJsonSafe(rawJson), [rawJson]);

  return (
    <div className="flex flex-col gap-8 mx-auto p-6">
      <FigmaJsonInput
        value={rawJson}
        parsedJson={parsedJson}
        onChange={setRawJson}
        onClear={() => setRawJson("")}
      />
      <FigmaLibraryMatchPanel parsedJson={parsedJson} />
      <FigmaColorsViewer rawJson={rawJson} parsedJson={parsedJson} />
      <FigmaTextsViewer rawJson={rawJson} parsedJson={parsedJson} />
    </div>
  );
}
