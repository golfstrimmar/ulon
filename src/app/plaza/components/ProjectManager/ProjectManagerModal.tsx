"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CloudArrowUpIcon } from "@heroicons/react/24/outline";
import ButtonClose from "@/components/ButtonClose";
import { useProjectManager } from "./useProjectManager";
import { FoldersSidebar } from "./FoldersSidebar";
import { ProjectsListPane } from "./ProjectsListPane";

interface ProjectManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProjectManagerModal({
  isOpen,
  onClose,
}: ProjectManagerModalProps) {
  const {
    folders,
    activeFolder,
    activeFolderId,
    setActiveFolderId,
    isSaving,
    actionError,
    createFolder,
    renameFolder,
    deleteFolder,
    saveCurrentCanvasAsProject,
    updateProjectWithCurrentCanvas,
    loadProjectToCanvas,
    renameProject,
    deleteProject,
  } = useProjectManager();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-6"
        >
          <div
            className="w-full max-w-5xl h-[85vh] bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-100"
            role="dialog"
            aria-modal="true"
          >
            <div className="h-14 px-6 border-b border-zinc-800 bg-zinc-900/60 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-600/20 text-blue-400 border border-blue-500/30">
                  <CloudArrowUpIcon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-zinc-100 tracking-wide">
                    Cloud Projects & Site Fragments
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    Neon PostgreSQL storage connected to your user account
                  </p>
                </div>
              </div>
              <ButtonClose setClose={onClose} />
            </div>

            {actionError && (
              <div className="px-6 py-2 bg-red-950/40 border-b border-red-800/60 text-xs text-red-300">
                ⚠️ {actionError}
              </div>
            )}

            <div className="flex-1 flex overflow-hidden">
              <FoldersSidebar
                folders={folders}
                activeFolderId={activeFolderId}
                onSelectFolder={setActiveFolderId}
                onCreateFolder={createFolder}
                onRenameFolder={renameFolder}
                onDeleteFolder={deleteFolder}
              />

              <ProjectsListPane
                activeFolder={activeFolder}
                isSaving={isSaving}
                onSaveCurrentCanvas={saveCurrentCanvasAsProject}
                onUpdateProject={updateProjectWithCurrentCanvas}
                onLoadProject={loadProjectToCanvas}
                onRenameProject={renameProject}
                onDeleteProject={deleteProject}
                onCloseModal={onClose}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
