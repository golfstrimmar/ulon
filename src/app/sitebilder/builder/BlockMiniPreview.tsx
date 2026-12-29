"use client";

import React from "react";
import type { WorkspaceBlockType } from "../corporate/corporatePresets";
import { getSemanticInfo, type BlockSemantic } from "./blockSemantic";

export function BlockMiniPreview({
  type,
  active = false,
}: {
  type: WorkspaceBlockType;
  active?: boolean;
}) {
  const { semantic } = getSemanticInfo(type);
  const bg = active ? "bg-indigo-500/15" : "bg-white/[0.04]";
  const border = active ? "border-indigo-400/60" : "border-white/10";

  return (
    <div
      className={`flex h-14 w-full items-center justify-center overflow-hidden rounded-md border ${border} ${bg} p-1.5`}
    >
      {renderSemantic(semantic, active)}
    </div>
  );
}

function renderSemantic(semantic: BlockSemantic, active: boolean) {
  const accent = active ? "bg-indigo-400/70" : "bg-white/40";
  const soft = active ? "bg-indigo-400/40" : "bg-white/20";
  const dim = active ? "bg-indigo-400/30" : "bg-white/15";

  switch (semantic) {
    case "slider":
      return (
        <div className="flex h-full w-full items-center justify-between gap-1">
          <div className="h-4 w-1.5 rounded-full bg-white/30" />
          <div className="flex flex-1 gap-1">
            <div className={`h-full flex-1 rounded ${accent}`} />
            <div className={`h-full flex-1 rounded ${soft}`} />
            <div className={`h-full flex-1 rounded ${soft}`} />
          </div>
          <div className="h-4 w-1.5 rounded-full bg-white/30" />
        </div>
      );

    case "gallery":
      return (
        <div className="grid h-full w-full grid-cols-4 gap-0.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className={`rounded-sm ${i < 2 ? accent : i < 6 ? soft : dim}`}
            />
          ))}
        </div>
      );

    case "form":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-1">
          <div className={`h-2 w-full rounded-sm ${soft}`} />
          <div className="flex gap-1">
            <div className={`h-2 flex-1 rounded-sm ${dim}`} />
            <div className={`h-2 w-6 rounded-sm ${accent}`} />
          </div>
        </div>
      );

    case "table":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-0.5">
          <div className={`h-1.5 rounded-sm ${accent}`} />
          <div className={`h-1 rounded-sm ${soft}`} />
          <div className={`h-1 rounded-sm ${soft}`} />
          <div className={`h-1 rounded-sm ${dim}`} />
        </div>
      );

    case "accordion":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-0.5">
          <div className="flex items-center gap-1">
            <div className={`h-1.5 flex-1 rounded-sm ${soft}`} />
            <div className={`h-1.5 w-1.5 rounded-sm ${accent}`} />
          </div>
          <div className="flex items-center gap-1">
            <div className={`h-1.5 flex-1 rounded-sm ${dim}`} />
            <div className={`h-1.5 w-1.5 rounded-sm ${dim}`} />
          </div>
          <div className="flex items-center gap-1">
            <div className={`h-1.5 flex-1 rounded-sm ${dim}`} />
            <div className={`h-1.5 w-1.5 rounded-sm ${dim}`} />
          </div>
        </div>
      );

    case "cards":
      return (
        <div className="flex h-full w-full items-center gap-1">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`flex h-full flex-1 flex-col justify-end gap-0.5 rounded ${soft} p-0.5`}
            >
              <div className={`h-1 rounded-sm ${accent}`} />
            </div>
          ))}
        </div>
      );

    case "banner":
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1">
          <div className={`h-2 w-2/3 rounded-sm ${accent}`} />
          <div className={`h-1 w-1/2 rounded-sm ${soft}`} />
          <div className={`h-2 w-1/3 rounded-sm ${accent}`} />
        </div>
      );

    case "timeline":
      return (
        <div className="flex h-full w-full items-center gap-1.5">
          <div className={`h-full w-0.5 ${soft}`} />
          <div className="flex flex-1 flex-col justify-between gap-1">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-1">
                <div className={`h-1.5 w-1.5 rounded-full ${accent}`} />
                <div className={`h-1 flex-1 rounded-sm ${soft}`} />
              </div>
            ))}
          </div>
        </div>
      );

    case "feed":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-1">
          <div className="flex gap-1">
            <div className={`h-4 w-4 rounded ${accent}`} />
            <div className="flex flex-1 flex-col justify-center gap-0.5">
              <div className={`h-1 rounded-sm ${soft}`} />
              <div className={`h-1 w-2/3 rounded-sm ${dim}`} />
            </div>
          </div>
          <div className="flex gap-1">
            <div className={`h-4 w-4 rounded ${soft}`} />
            <div className="flex flex-1 flex-col justify-center gap-0.5">
              <div className={`h-1 rounded-sm ${dim}`} />
              <div className={`h-1 w-2/3 rounded-sm ${dim}`} />
            </div>
          </div>
        </div>
      );

    case "video":
      return (
        <div className="relative flex h-full w-full items-center justify-center rounded bg-white/10">
          <div
            className={`h-0 w-0 border-y-[6px] border-l-[10px] border-y-transparent ${
              active ? "border-l-indigo-300" : "border-l-white/60"
            }`}
          />
        </div>
      );

    case "calculator":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-1.5">
          <div className="flex items-center gap-1">
            <div className={`h-1 flex-1 rounded-full ${soft}`} />
            <div className={`h-1.5 w-1.5 rounded-full ${accent}`} />
          </div>
          <div className="flex items-center gap-1">
            <div className={`h-1 flex-1 rounded-full ${soft}`} />
            <div className={`h-1.5 w-1.5 rounded-full ${accent}`} />
          </div>
        </div>
      );

    case "reviews":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-1">
          <div className="flex gap-0.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className={`h-1.5 w-1.5 rounded-sm ${accent}`} />
            ))}
          </div>
          <div className={`h-1 w-full rounded-sm ${soft}`} />
          <div className={`h-1 w-2/3 rounded-sm ${dim}`} />
        </div>
      );

    case "subscribe":
      return (
        <div className="flex h-full w-full flex-col justify-center gap-1">
          <div className={`h-1.5 w-2/3 rounded-sm ${accent}`} />
          <div className="flex gap-1">
            <div className={`h-2 flex-1 rounded-sm ${dim}`} />
            <div className={`h-2 w-4 rounded-sm ${accent}`} />
          </div>
        </div>
      );

    case "section":
    default:
      return (
        <div className="flex h-full w-full flex-col justify-center gap-1">
          <div className={`h-1.5 w-1/2 rounded-sm ${accent}`} />
          <div className={`h-1 w-full rounded-sm ${soft}`} />
          <div className={`h-1 w-2/3 rounded-sm ${dim}`} />
        </div>
      );
  }
}