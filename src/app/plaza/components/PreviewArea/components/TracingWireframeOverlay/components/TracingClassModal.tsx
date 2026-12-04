"use client";

import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

interface TracingClassModalProps {
  isOpen: boolean;
  mounted: boolean;
  sectionClassInput: string;
  onChangeInput: (val: string) => void;
  isCommitting: boolean;
  ulCount: number;
  configuredUlCount: number;
  onOpenListModal: () => void;
  onCommit: (sectionClassName: string) => void;
  onClose: () => void;
}

export function TracingClassModal({
  isOpen,
  mounted,
  sectionClassInput,
  onChangeInput,
  isCommitting,
  ulCount,
  configuredUlCount,
  onOpenListModal,
  onCommit,
  onClose,
}: TracingClassModalProps) {
  const classInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => classInputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      data-wireframe-ui="true"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 cursor-default"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!sectionClassInput.trim()) return;
          onCommit(sectionClassInput);
        }}
        className="w-full max-w-md bg-zinc-900 border border-cyan-500/50 rounded-2xl p-5 shadow-2xl flex flex-col gap-4 text-zinc-100"
      >
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-bold text-white font-mono">
            Класс секции (БЭМ-блок)
          </h3>
          <p className="text-xs text-zinc-400">
            Сгенерирует БЭМ-классы для всей структуры (как{" "}
            <code className="text-cyan-300">-- class</code>) и сохранит все{" "}
            <code className="text-fuchsia-300">flex / border / bg</code> стили в
            общий файл стилей под эти классы.
          </p>
        </div>

        {ulCount > 0 && (
          <div className="px-3 py-2 rounded-xl bg-teal-950/35 border border-teal-500/40 flex items-center justify-between gap-2 text-xs">
            <div className="flex flex-col">
              <span className="font-mono font-bold text-teal-300">
                Списков &lt;ul&gt;: {ulCount}
              </span>
              <span className="text-[11px] text-zinc-400">
                {configuredUlCount > 0
                  ? `Настроено: ${configuredUlCount} из ${ulCount}`
                  : "Можно задать направление и состав <li>"}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenListModal}
              className="px-2.5 py-1 rounded-lg bg-teal-600/30 hover:bg-teal-600/50 border border-teal-400/60 text-teal-200 font-mono font-bold text-[11px] transition cursor-pointer shrink-0"
            >
              Настроить &lt;ul&gt;
            </button>
          </div>
        )}

        <input
          ref={classInputRef}
          type="text"
          value={sectionClassInput}
          onChange={(e) => onChangeInput(e.target.value)}
          placeholder="Например: expert, hero, reviews, footer..."
          className="w-full bg-zinc-950 border border-zinc-700 focus:border-cyan-400 rounded-xl px-3.5 py-2 text-sm font-mono text-white outline-none"
          autoComplete="off"
        />

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800">
          <button
            type="button"
            disabled={isCommitting}
            onClick={() => onCommit("")}
            className="px-3 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition cursor-pointer"
            title="Сохранить ноды без генерации БЭМ-классов"
          >
            Без класса
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isCommitting}
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs border border-zinc-700 text-zinc-300 hover:bg-zinc-800 transition cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={!sectionClassInput.trim() || isCommitting}
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white transition cursor-pointer"
            >
              {isCommitting ? "Сохранение..." : "Создать + Стили"}
            </button>
          </div>
        </div>
      </form>
    </div>,
    document.body,
  );
}
