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
    <div className="space-y-3 rounded-lg border border-indigo-500/35 bg-zinc-950/80 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-indigo-200">
          <span aria-hidden="true">🧭</span>
          <span>Настройки шапки (Header)</span>
        </span>
        <span className="font-mono text-[10px] text-zinc-400">
          Лого · Меню · Поиск · CTA
        </span>
      </div>

      {/* Основные элементы */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => toggle("includeLogo")}
          className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs transition disabled:opacity-50 ${
            options.includeLogo
              ? "border-indigo-400 bg-indigo-600/25 font-semibold text-indigo-100"
              : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700"
          }`}
        >
          {options.includeLogo ? "✓ " : ""}Логотип
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => toggle("includeMenu")}
          className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs transition disabled:opacity-50 ${
            options.includeMenu
              ? "border-indigo-400 bg-indigo-600/25 font-semibold text-indigo-100"
              : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700"
          }`}
        >
          {options.includeMenu ? "✓ " : ""}Меню и бургер
        </button>

        {options.includeMenu && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => toggle("cascadingMenu")}
            className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs transition disabled:opacity-50 ${
              options.cascadingMenu
                ? "border-emerald-400/70 bg-emerald-600/20 font-semibold text-emerald-200"
                : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700"
            }`}
            title="Вложенные раскрывающиеся пункты меню"
          >
            {options.cascadingMenu ? "✓ " : ""}Выпадающее меню
          </button>
        )}

        <button
          type="button"
          disabled={disabled}
          onClick={() => toggle("includeLanguageSwitcher")}
          className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs transition disabled:opacity-50 ${
            options.includeLanguageSwitcher
              ? "border-indigo-400 bg-indigo-600/25 font-semibold text-indigo-100"
              : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700"
          }`}
        >
          {options.includeLanguageSwitcher ? "✓ " : ""}Языки
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => toggle("includeSocials")}
          className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs transition disabled:opacity-50 ${
            options.includeSocials
              ? "border-indigo-400 bg-indigo-600/25 font-semibold text-indigo-100"
              : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700"
          }`}
        >
          {options.includeSocials ? "✓ " : ""}Соцсети
        </button>
      </div>

      {/* Контакты */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] text-zinc-400">Контакты:</span>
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
              className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] transition disabled:opacity-50 ${
                active
                  ? "border-indigo-400 bg-indigo-600/25 font-semibold text-indigo-100"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              {active ? "✓ " : ""}
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Компоновка шапки */}
      <div className="space-y-1.5 border-t border-zinc-800/80 pt-2">
        <span className="block text-[11px] text-zinc-400">
          Компоновка шапки:
        </span>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {(
            [
              { id: "classic", label: "Классическая (3 зоны)" },
              { id: "menu-left", label: "Лого и меню слева" },
              { id: "centered-logo", label: "Логотип по центру" },
              { id: "floating-pill", label: "Плавающая панель" },
              { id: "minimal-drawer", label: "Минимал + бургер" },
            ] as const
          ).map((arr) => {
            const isActive = options.arrangement === arr.id;
            return (
              <button
                key={arr.id}
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...options, arrangement: arr.id })}
                className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-1.5 text-left transition disabled:opacity-50 ${
                  isActive
                    ? "border-indigo-400 bg-indigo-600/25 font-semibold text-indigo-100"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                <HeaderArrangementDiagram
                  arrangement={arr.id}
                  active={isActive}
                />
                <span className="truncate text-[10px] leading-tight">
                  {arr.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Кнопки и Поиск */}
      <div className="grid grid-cols-1 gap-2.5 border-t border-zinc-800/80 pt-2 sm:grid-cols-2">
        <div className="space-y-1">
          <span className="block text-[11px] text-zinc-400">
            Кнопки действий:
          </span>
          <div className="flex gap-1">
            {([0, 1, 2] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...options, buttonsCount: cnt })}
                className={`flex-1 cursor-pointer rounded border py-1 text-[11px] transition disabled:opacity-50 ${
                  options.buttonsCount === cnt
                    ? "border-indigo-400 bg-indigo-600/25 font-semibold text-indigo-100"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700"
                }`}
              >
                {cnt === 0 ? "Нет" : cnt === 1 ? "1 кнопка" : "2 кнопки"}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <span className="block text-[11px] text-zinc-400">Поиск:</span>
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
                className={`flex-1 cursor-pointer rounded border py-1 text-[11px] transition disabled:opacity-50 ${
                  options.searchType === item.id
                    ? "border-indigo-400 bg-indigo-600/25 font-semibold text-indigo-100"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Ряды и Sticky */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-zinc-400">Ряды:</span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange({ ...options, layoutMode: "single-row" })}
            className={`cursor-pointer rounded border px-2 py-0.5 text-[11px] transition ${
              isSingleRowActive
                ? "border-indigo-400 bg-indigo-600/25 font-semibold text-indigo-100"
                : "border-zinc-800 bg-zinc-900 text-zinc-400"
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
            className={`cursor-pointer rounded border px-2 py-0.5 text-[11px] transition disabled:opacity-40 ${
              options.layoutMode === "two-row" && hasContactsOrExtras
                ? "border-indigo-400 bg-indigo-600/25 font-semibold text-indigo-100"
                : "border-zinc-800 bg-zinc-900 text-zinc-400"
            }`}
          >
            2 ряда (Topbar)
          </button>
        </div>

        <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-300 select-none">
          <input
            type="checkbox"
            checked={options.sticky}
            disabled={disabled}
            onChange={(e) => onChange({ ...options, sticky: e.target.checked })}
            className="size-3.5 cursor-pointer rounded border-zinc-700 bg-zinc-900 text-indigo-600 focus:ring-indigo-500"
          />
          <span>Закреплённая шапка</span>
        </label>
      </div>
    </div>
  );
}