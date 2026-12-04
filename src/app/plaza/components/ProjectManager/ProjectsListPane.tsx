"use client";

import React, { useState } from "react";
import {
  FolderIcon,
  PencilSquareIcon,
  TrashIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
  CloudArrowUpIcon,
  DocumentDuplicateIcon,
  CheckIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import type { FolderItem } from "./projectManager.types";

interface ProjectsListPaneProps {
  activeFolder: FolderItem | null;
  isSaving: boolean;
  onSaveCurrentCanvas: (name: string, folderId: string) => Promise<boolean>;
  onUpdateProject: (id: string) => Promise<boolean>;
  onLoadProject: (id: string) => Promise<boolean>;
  onRenameProject: (id: string, name: string) => Promise<boolean>;
  onDeleteProject: (id: string) => Promise<boolean>;
  onCloseModal: () => void;
}

export function ProjectsListPane({
  activeFolder,
  isSaving,
  onSaveCurrentCanvas,
  onUpdateProject,
  onLoadProject,
  onRenameProject,
  onDeleteProject,
  onCloseModal,
}: ProjectsListPaneProps) {
  const [newProjectName, setNewProjectName] = useState("");
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projectEditVal, setProjectEditVal] = useState("");
  const [updatingProjectId, setUpdatingProjectId] = useState<string | null>(
    null,
  );

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim() || !activeFolder) return;
    const ok = await onSaveCurrentCanvas(newProjectName, activeFolder.id);
    if (ok) setNewProjectName("");
  };

  const handleSaveRenameProject = async (id: string) => {
    if (!projectEditVal.trim()) return;
    await onRenameProject(id, projectEditVal);
    setEditingProjectId(null);
  };

  const handleUpdateProject = async (id: string, name: string) => {
    if (
      !confirm(
        `Update project «${name}» with the current canvas version from local database?`,
      )
    ) {
      return;
    }
    setUpdatingProjectId(id);
    try {
      await onUpdateProject(id);
    } finally {
      setUpdatingProjectId(null);
    }
  };

  const handleLoadProject = async (id: string) => {
    const ok = await onLoadProject(id);
    if (ok) onCloseModal();
  };

  return (
    <div className="flex-1 bg-zinc-950 flex flex-col overflow-hidden">
      {activeFolder ? (
        <>
          <div className="p-4 border-b border-zinc-800 bg-zinc-900/40 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                <CloudArrowUpIcon className="w-4 h-4 text-blue-400" />
                Save Current Canvas into «{activeFolder.name}»
              </span>
              <span className="text-[11px] text-zinc-500 font-mono">
                Captures HTML nodes, SCSS classes & Scripts
              </span>
            </div>

            <form onSubmit={handleSaveProject} className="flex gap-2">
              <input
                type="text"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="Fragment name (e.g. Header v1, Pricing Section, Hero Banner)"
                className="flex-1 bg-zinc-950 border border-zinc-700/80 rounded-xl px-3.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-blue-500 font-mono"
              />
              <button
                type="submit"
                disabled={isSaving || !newProjectName.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white rounded-xl text-xs font-bold transition shadow-md shadow-blue-900/30 flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                {isSaving ? "Saving..." : "Save to Cloud"}
              </button>
            </form>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-mono text-zinc-500 pb-1">
              <span>SAVED FRAGMENTS IN THIS WEBSITE</span>
              <span>{activeFolder.projects?.length || 0} items</span>
            </div>

            {activeFolder.projects?.length === 0 ? (
              <div className="h-48 border border-dashed border-zinc-800 rounded-xl flex flex-col items-center justify-center text-xs text-zinc-500 gap-1">
                <DocumentDuplicateIcon className="w-8 h-8 text-zinc-700 mb-1" />
                <span>No saved fragments in this folder yet.</span>
                <span>
                  Type a name above and click &quot;Save to Cloud&quot;.
                </span>
              </div>
            ) : (
              activeFolder.projects.map((proj) => {
                const isEditing = proj.id === editingProjectId;

                return (
                  <div
                    key={proj.id}
                    className="p-3 rounded-xl border border-zinc-800 bg-zinc-900/50 hover:bg-zinc-900 flex items-center justify-between gap-3 transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <DocumentDuplicateIcon className="w-4 h-4 text-blue-400 shrink-0" />
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 flex-1">
                          <input
                            type="text"
                            autoFocus
                            value={projectEditVal}
                            onChange={(e) => setProjectEditVal(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                void handleSaveRenameProject(proj.id);
                              }
                              if (e.key === "Escape") setEditingProjectId(null);
                            }}
                            className="flex-1 bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1 text-xs text-white font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => void handleSaveRenameProject(proj.id)}
                            className="text-emerald-400 p-1"
                          >
                            <CheckIcon className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingProjectId(null)}
                            className="text-zinc-400 p-1"
                          >
                            <XMarkIcon className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-semibold text-zinc-200 truncate">
                            {proj.name}
                          </span>
                          <span className="text-[10px] font-mono text-zinc-500">
                            Updated:{" "}
                            {new Date(proj.updatedAt).toLocaleDateString()} at{" "}
                            {new Date(proj.updatedAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleLoadProject(proj.id)}
                          title="Load this fragment onto canvas"
                          className="px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 border border-blue-500/40 text-blue-300 text-xs font-bold transition flex items-center gap-1 cursor-pointer active:scale-95"
                        >
                          <ArrowDownTrayIcon className="w-3.5 h-3.5" />
                          <span>Load</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingProjectId(proj.id);
                            setProjectEditVal(proj.name);
                          }}
                          title="Rename fragment"
                          className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition cursor-pointer"
                        >
                          <PencilSquareIcon className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void handleUpdateProject(proj.id, proj.name)
                          }
                          title="Update project with current local canvas version"
                          disabled={updatingProjectId === proj.id || isSaving}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 hover:text-emerald-200 text-xs font-bold transition flex items-center gap-1 cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <ArrowPathIcon
                            className={`w-3.5 h-3.5 ${
                              updatingProjectId === proj.id
                                ? "animate-spin text-emerald-400"
                                : ""
                            }`}
                          />
                          <span>Update</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Delete fragment «${proj.name}»?`)) {
                              void onDeleteProject(proj.id);
                            }
                          }}
                          title="Delete fragment"
                          className="p-1.5 rounded-lg bg-zinc-800 hover:bg-red-950/60 text-zinc-400 hover:text-red-400 transition cursor-pointer"
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : (
        <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-500 text-xs gap-2">
          <FolderIcon className="w-12 h-12 text-zinc-800" />
          <span>
            Select or create a website folder on the left to view and save
            fragments.
          </span>
        </div>
      )}
    </div>
  );
}
