"use client";

import React from "react";
import type {
  FooterBuilderOptions,
  FooterLayoutMode,
} from "@/actions/ai/builders/footer/footerTemplateBuilder";
import { FooterLayoutDiagram } from "./LayoutMiniDiagrams";

interface FooterBuilderControlsProps {
  options: FooterBuilderOptions;
  onChange: (next: FooterBuilderOptions) => void;
  disabled?: boolean;
}

const FOOTER_LAYOUT_OPTIONS: Array<{
  id: FooterLayoutMode;
  label: string;
  title: string;
}> = [
  {
    id: "columns",
    label: "Колонки",
    title: "Классическая сетка: бренд + колонки меню + подписка",
  },
  {
    id: "cta-top",
    label: "Верхний CTA",
    title: "Выделенная карточка CTA или подписки над колонками",
  },
  {
    id: "compact",
    label: "Компактный",
    title: "Одна компактная строка: логотип, ссылки, соцсети",
  },
  {
    id: "centered-editorial",
    label: "По центру",
    title: "Центрированный макет с горизонтальным меню",
  },
  {
    id: "split-asymmetric",
    label: "Split-карточка",
    title: "Слева акцентная карточка с формой, справа сетка колонок",
  },
  {
    id: "bento-cards",
    label: "Bento-плитки",
    title: "Модульные карточки для бренда, колонок и контактов",
  },
];

export function FooterBuilderControls({
  options,
  onChange,
  disabled = false,
}: FooterBuilderControlsProps) {
  const toggle = (key: keyof FooterBuilderOptions) => {
    onChange({
      ...options,
      [key]: !options[key],
    });
  };

  return (
    <div className="space-y-3 rounded-lg border border-indigo-500/35 bg-zinc-950/80 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-indigo-200">
          <span aria-hidden="true">📌</span>
          <span>Настройки подвала (Footer)</span>
        </span>
        <span className="font-mono text-[10px] text-zinc-400">
          Лого · Колонки · Подписка
        </span>
      </div>

      {/* Основные элементы */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { key: "includeLogo", label: "Логотип" },
            { key: "includeDescription", label: "Описание" },
            { key: "includeSocials", label: "Соцсети" },
            { key: "includeLegalLinks", label: "Правовые ссылки" },
            { key: "includeCopyright", label: "Копирайт" },
            { key: "includeLanguageSwitcher", label: "Языки" },
            { key: "includeBackToTop", label: "Кнопка «Наверх»" },
          ] as const
        ).map((item) => {
          const active = options[item.key];
          return (
            <button
              key={item.key}
              type="button"
              disabled={disabled}
              onClick={() => toggle(item.key)}
              className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs transition disabled:opacity-50 ${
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

      {/* Контакты */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] text-zinc-400">Контакты:</span>
        {(
          [
            { key: "includePhone", label: "📞 Телефон" },
            { key: "includeEmail", label: "✉️ Почта" },
            { key: "includeAddress", label: "📍 Адрес" },
            { key: "includeWorkingHours", label: "🕒 Часы работы" },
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

      {/* Компоновка футера */}
      <div className="space-y-1.5 border-t border-zinc-800/80 pt-2">
        <span className="block text-[11px] text-zinc-400">
          Компоновка подвала:
        </span>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {FOOTER_LAYOUT_OPTIONS.map((mode) => {
            const isActive = options.layoutMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                disabled={disabled}
                title={mode.title}
                onClick={() => onChange({ ...options, layoutMode: mode.id })}
                className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-1.5 text-left transition disabled:opacity-50 ${
                  isActive
                    ? "border-indigo-400 bg-indigo-600/25 font-semibold text-indigo-100"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                <FooterLayoutDiagram mode={mode.id} active={isActive} />
                <span className="truncate text-[10px] leading-tight">
                  {mode.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Колонки ссылок и Подписка / CTA */}
      <div className="grid grid-cols-1 gap-2.5 border-t border-zinc-800/80 pt-2 sm:grid-cols-2">
        <div className="space-y-1">
          <span className="block text-[11px] text-zinc-400">
            Колонки меню:
          </span>
          <div className="flex gap-1">
            {([0, 2, 3, 4] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...options, menuColumnsCount: cnt })}
                className={`flex-1 cursor-pointer rounded border py-1 text-[11px] transition disabled:opacity-50 ${
                  options.menuColumnsCount === cnt
                    ? "border-indigo-400 bg-indigo-600/25 font-semibold text-indigo-100"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700"
                }`}
              >
                {cnt === 0 ? "Нет" : `${cnt} кол.`}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <span className="block text-[11px] text-zinc-400">
            Подписка / CTA:
          </span>
          <div className="flex gap-1">
            {(
              [
                { id: "none", label: "Нет" },
                { id: "email-inline", label: "Email-форма" },
                { id: "cta-button", label: "CTA-кнопка" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() =>
                  onChange({ ...options, newsletterMode: item.id })
                }
                className={`flex-1 cursor-pointer rounded border py-1 text-[11px] transition disabled:opacity-50 ${
                  options.newsletterMode === item.id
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

      {/* Дополнительная опция согласия */}
      {options.newsletterMode === "email-inline" && (
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-zinc-800/80 pt-2">
          <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-300 select-none">
            <input
              type="checkbox"
              checked={options.includeNewsletterConsent}
              disabled={disabled}
              onChange={(e) =>
                onChange({
                  ...options,
                  includeNewsletterConsent: e.target.checked,
                })
              }
              className="size-3.5 cursor-pointer rounded border-zinc-700 bg-zinc-900 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Чекбокс согласия</span>
          </label>
        </div>
      )}
    </div>
  );
}