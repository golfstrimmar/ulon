"use client";

import React from "react";
import type { HeaderBuilderOptions } from "@/actions/ai/builders/header/headerTemplateBuilder";
import { HeaderArrangementDiagram } from "./LayoutMiniDiagrams";

interface HeaderBuilderControlsProps {
  options: HeaderBuilderOptions;
  onChange: (next: HeaderBuilderOptions) => void;
  disabled?: boolean;
}

export function HeaderBuilderControls({
  options,
  onChange,
  disabled = false,
}: HeaderBuilderControlsProps) {
  const toggle = (key: keyof HeaderBuilderOptions) => {
    onChange({
      ...options,
      [key]: !options[key],
    });
  };

  const hasContactsOrExtras =
    options.includePhone ||
    options.includeEmail ||
    options.includeAddress ||
    options.includeSocials ||
    options.includeLanguageSwitcher;

  const isSingleRowActive =
    options.layoutMode === "single-row" || !hasContactsOrExtras;

  return (
    <div className="p-3.5 rounded-lg bg-zinc-950/80 border border-indigo-500/35 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-indigo-200 flex items-center gap-1.5">
          <span>🧭</span>
          <span>Header Elements (из шаблонов public/json)</span>
        </span>
        <span className="text-[10px] font-mono text-zinc-400">
          header-menu + tab-uno + button + ...
        </span>
      </div>

      {/* Основные элементы */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => toggle("includeLogo")}
          className={`px-2.5 py-1 text-xs rounded-lg border transition cursor-pointer disabled:opacity-50 ${
            options.includeLogo
              ? "bg-indigo-600/25 border-indigo-400 text-indigo-100 font-semibold"
              : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700"
          }`}
        >
          {options.includeLogo ? "✓ " : ""}Лого (a + svg)
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => toggle("includeMenu")}
          className={`px-2.5 py-1 text-xs rounded-lg border transition cursor-pointer disabled:opacity-50 ${
            options.includeMenu
              ? "bg-indigo-600/25 border-indigo-400 text-indigo-100 font-semibold"
              : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700"
          }`}
        >
          {options.includeMenu ? "✓ " : ""}Меню + Бургер
        </button>

        {options.includeMenu && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => toggle("cascadingMenu")}
            className={`px-2.5 py-1 text-xs rounded-lg border transition cursor-pointer disabled:opacity-50 ${
              options.cascadingMenu
                ? "bg-emerald-600/20 border-emerald-400/70 text-emerald-200 font-semibold"
                : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700"
            }`}
            title="Вложенные раскрывающиеся пункты меню (tab-uno)"
          >
            {options.cascadingMenu ? "✓ " : ""}Каскадные вкладки
          </button>
        )}

        <button
          type="button"
          disabled={disabled}
          onClick={() => toggle("includeLanguageSwitcher")}
          className={`px-2.5 py-1 text-xs rounded-lg border transition cursor-pointer disabled:opacity-50 ${
            options.includeLanguageSwitcher
              ? "bg-indigo-600/25 border-indigo-400 text-indigo-100 font-semibold"
              : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700"
          }`}
        >
          {options.includeLanguageSwitcher ? "✓ " : ""}Языки (select)
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => toggle("includeSocials")}
          className={`px-2.5 py-1 text-xs rounded-lg border transition cursor-pointer disabled:opacity-50 ${
            options.includeSocials
              ? "bg-indigo-600/25 border-indigo-400 text-indigo-100 font-semibold"
              : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700"
          }`}
        >
          {options.includeSocials ? "✓ " : ""}Соцсети (soc)
        </button>
      </div>

      {/* Контакты */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-zinc-400 mr-1">Контакты:</span>
        {(
          [
            { key: "includePhone", label: "📞 Телефон" },
            { key: "includeEmail", label: "✉️ Почта" },
            { key: "includeAddress", label: "📍 Адрес" },
          ] as const
        ).map((item) => {
          const active = options[item.key];
          return (
            <button
              key={item.key}
              type="button"
              disabled={disabled}
              onClick={() => toggle(item.key)}
              className={`px-2 py-0.5 text-[11px] rounded-md border transition cursor-pointer disabled:opacity-50 ${
                active
                  ? "bg-indigo-600/25 border-indigo-400 text-indigo-100 font-semibold"
                  : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              {active ? "✓ " : ""}
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Расположение элементов (Arrangement) с визуальными схемами */}
      <div className="space-y-1.5 pt-1 border-t border-zinc-800/80">
        <span className="text-[11px] text-zinc-400 block">
          Компоновка шапки:
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {(
            [
              { id: "classic", label: "Classic 3-zone" },
              { id: "menu-left", label: "Logo + Menu ↙" },
              { id: "centered-logo", label: "Logo в центре" },
              { id: "floating-pill", label: "Floating Pill" },
              { id: "minimal-drawer", label: "Minimal + Бургер" },
            ] as const
          ).map((arr) => {
            const isActive = options.arrangement === arr.id;
            return (
              <button
                key={arr.id}
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...options, arrangement: arr.id })}
                className={`p-1.5 rounded-lg border text-left transition cursor-pointer disabled:opacity-50 flex flex-col gap-1 ${
                  isActive
                    ? "bg-indigo-600/25 border-indigo-400 text-indigo-100 font-semibold"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                <HeaderArrangementDiagram
                  arrangement={arr.id}
                  active={isActive}
                />
                <span className="text-[10px] leading-tight truncate">
                  {arr.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Кнопки и Поиск */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-zinc-800/80">
        <div className="space-y-1">
          <span className="text-[11px] text-zinc-400 block">
            Кнопки (button.json):
          </span>
          <div className="flex gap-1">
            {([0, 1, 2] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...options, buttonsCount: cnt })}
                className={`flex-1 py-1 text-[11px] rounded border transition cursor-pointer disabled:opacity-50 ${
                  options.buttonsCount === cnt
                    ? "bg-indigo-600/25 border-indigo-400 text-indigo-100 font-semibold"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700"
                }`}
              >
                {cnt === 0 ? "Нет" : cnt === 1 ? "1 кнопка" : "2 кнопки"}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-[11px] text-zinc-400 block">Поиск:</span>
          <div className="flex gap-1">
            {(
              [
                { id: "none", label: "Нет" },
                { id: "small", label: "Иконка" },
                { id: "full", label: "Поле" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...options, searchType: item.id })}
                className={`flex-1 py-1 text-[11px] rounded border transition cursor-pointer disabled:opacity-50 ${
                  options.searchType === item.id
                    ? "bg-indigo-600/25 border-indigo-400 text-indigo-100 font-semibold"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Компоновка и Sticky */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-zinc-800/80">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-zinc-400">Ряды:</span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange({ ...options, layoutMode: "single-row" })}
            className={`px-2 py-0.5 text-[11px] rounded border transition cursor-pointer ${
              isSingleRowActive
                ? "bg-indigo-600/25 border-indigo-400 text-indigo-100 font-semibold"
                : "bg-zinc-900 border-zinc-800 text-zinc-400"
            }`}
          >
            1 ряд
          </button>
          <button
            type="button"
            disabled={disabled || !hasContactsOrExtras}
            onClick={() => onChange({ ...options, layoutMode: "two-row" })}
            title={
              hasContactsOrExtras
                ? "Контакты, соцсети и язык выносятся в верхнюю полосу Topbar"
                : "Включите контакты, соцсети или языки для режима Topbar"
            }
            className={`px-2 py-0.5 text-[11px] rounded border transition cursor-pointer disabled:opacity-40 ${
              options.layoutMode === "two-row" && hasContactsOrExtras
                ? "bg-indigo-600/25 border-indigo-400 text-indigo-100 font-semibold"
                : "bg-zinc-900 border-zinc-800 text-zinc-400"
            }`}
          >
            2 ряда (Topbar)
          </button>
        </div>

        <label className="flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={options.sticky}
            disabled={disabled}
            onChange={(e) => onChange({ ...options, sticky: e.target.checked })}
            className="rounded bg-zinc-900 border-zinc-700 text-indigo-600 focus:ring-indigo-500 size-3.5"
          />
          <span>Sticky шапка</span>
        </label>
      </div>
    </div>
  );
}
