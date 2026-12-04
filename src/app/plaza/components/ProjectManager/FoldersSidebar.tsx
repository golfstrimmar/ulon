"use client";

import React, { useState } from "react";
import {
  FolderIcon,
  FolderPlusIcon,
  PencilSquareIcon,
  TrashIcon,
  CheckIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import type { FolderItem } from "./projectManager.types";

interface FoldersSidebarProps {
  folders: FolderItem[];
  activeFolderId: string | null;
  onSelectFolder: (id: string) => void;
  onCreateFolder: (name: string) => Promise<boolean>;
  onRenameFolder: (id: string, name: string) => Promise<boolean>;
  onDeleteFolder: (id: string) => Promise<boolean>;
}

export function FoldersSidebar({
  folders,
  activeFolderId,
  onSelectFolder,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
}: FoldersSidebarProps) {
  const [newFolderName, setNewFolderName] = useState("");
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [folderEditVal, setFolderEditVal] = useState("");

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const ok = await onCreateFolder(newFolderName);
    if (ok) {
      setNewFolderName("");
      setIsCreatingFolder(false);
    }
  };

  const handleSaveRenameFolder = async (id: string) => {
    if (!folderEditVal.trim()) return;
    await onRenameFolder(id, folderEditVal);
    setEditingFolderId(null);
  };

  return (
    <div className="w-72 border-r border-zinc-800 bg-zinc-950/80 flex flex-col shrink-0">
      <div className="p-3 border-b border-zinc-800 flex items-center justify-between">
        <span className="text-xs font-bold font-mono text-zinc-400 uppercase tracking-wider">
          Websites / Folders ({folders.length})
        </span>
        <button
          type="button"
          onClick={() => setIsCreatingFolder(true)}
          className="p-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-blue-400 transition"
          title="Create new site folder"
        >
          <FolderPlusIcon className="w-4 h-4" />
        </button>
      </div>

      {isCreatingFolder && (
        <form
          onSubmit={handleCreateFolder}
          className="p-3 border-b border-zinc-800 flex gap-1.5"
        >
          <input
            type="text"
            autoFocus
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="Folder name (e.g. My Shop)"
            className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1 text-xs text-zinc-100 focus:outline-none focus:border-blue-500 font-mono"
          />
          <button
            type="submit"
            disabled={!newFolderName.trim()}
            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-lg text-xs font-semibold"
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => setIsCreatingFolder(false)}
            className="px-2 py-1 text-zinc-400 hover:text-white text-xs"
          >
            ✕
          </button>
        </form>
      )}

      <div className="flex-1 overflow-y-auto custom-scrollbar p-2 flex flex-col gap-1">
        {folders.length === 0 ? (
          <div className="h-40 flex flex-col items-center justify-center text-center p-4 text-xs text-zinc-500">
            <span>No folders yet.</span>
            <span>Click + above to create a folder for this website.</span>
          </div>
        ) : (
          folders.map((folder) => {
            const isActive = folder.id === activeFolderId;
            const isEditing = folder.id === editingFolderId;

            return (
              <div
                key={folder.id}
                onClick={() => onSelectFolder(folder.id)}
                className={`group p-2.5 rounded-xl border flex items-center justify-between gap-2 transition cursor-pointer select-none ${
                  isActive
                    ? "bg-blue-600/15 border-blue-500/80 text-white font-medium shadow-sm"
                    : "bg-zinc-900/50 border-zinc-800/80 text-zinc-300 hover:bg-zinc-800/60"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <FolderIcon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-blue-400" : "text-zinc-500"
                    }`}
                  />
                  {isEditing ? (
                    <div
                      className="flex items-center gap-1 flex-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        autoFocus
                        value={folderEditVal}
                        onChange={(e) => setFolderEditVal(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            void handleSaveRenameFolder(folder.id);
                          }
                          if (e.key === "Escape") setEditingFolderId(null);
                        }}
                        className="w-full bg-zinc-950 border border-zinc-700 rounded px-1.5 py-0.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveRenameFolder(folder.id)}
                        className="text-emerald-400 p-0.5"
                      >
                        <CheckIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingFolderId(null)}
                        className="text-zinc-400 p-0.5"
                      >
                        <XMarkIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs truncate">{folder.name}</span>
                  )}
                </div>

                {!isEditing && (
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingFolderId(folder.id);
                        setFolderEditVal(folder.name);
                      }}
                      title="Rename folder"
                      className="p-1 hover:text-blue-300 text-zinc-400"
                    >
                      <PencilSquareIcon className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (
                          confirm(
                            `Delete folder «${folder.name}» and all its projects?`,
                          )
                        ) {
                          void onDeleteFolder(folder.id);
                        }
                      }}
                      title="Delete folder"
                      className="p-1 hover:text-red-400 text-zinc-400"
                    >
                      <TrashIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {!isEditing && (
                  <span className="text-[10px] font-mono text-zinc-500 group-hover:hidden">
                    {folder.projects?.length || 0}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
