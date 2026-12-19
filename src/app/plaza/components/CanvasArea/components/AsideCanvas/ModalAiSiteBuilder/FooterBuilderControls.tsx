"use client";

import React from "react";
import type {
  FooterBuilderOptions,
  FooterLayoutMode,
} from "@/actions/footerTemplateBuilder";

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
    title: "Выделенная карточка CTA/подписки над колонками",
  },
  {
    id: "compact",
    label: "Компактный",
    title: "Одна компактная строка: лого, ссылки, соцсети",
  },
  {
    id: "centered-editorial",
    label: "По центру",
    title: "Центрированный editorial-макет с горизонтальным меню",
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
    <div className="p-3.5 rounded-lg bg-zinc-950/80 border border-indigo-500/35 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-indigo-200 flex items-center gap-1.5">
          <span>📌</span>
          <span>Footer Elements (из шаблонов public/json)</span>
        </span>
        <span className="text-[10px] font-mono text-zinc-400">
          footer + menu-vertical + input-field + soc + ...
        </span>
      </div>

      {/* Основные элементы */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { key: "includeLogo", label: "Лого (a + svg)" },
            { key: "includeDescription", label: "Описание" },
            { key: "includeSocials", label: "Соцсети (soc)" },
            { key: "includeLegalLinks", label: "Legal-ссылки" },
            { key: "includeCopyright", label: "Копирайт" },
            { key: "includeLanguageSwitcher", label: "Языки (select)" },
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
              className={`px-2.5 py-1 text-xs rounded-lg border transition cursor-pointer disabled:opacity-50 ${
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

      {/* Контакты */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-zinc-400 mr-1">Контакты:</span>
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

      {/* Компоновка футера (6 макетов из footerTemplateBuilder) */}
      <div className="space-y-1 pt-1 border-t border-zinc-800/80">
        <span className="text-[11px] text-zinc-400 block">
          Компоновка футера:
        </span>
        <div className="flex flex-wrap gap-1">
          {FOOTER_LAYOUT_OPTIONS.map((mode) => (
            <button
              key={mode.id}
              type="button"
              disabled={disabled}
              title={mode.title}
              onClick={() => onChange({ ...options, layoutMode: mode.id })}
              className={`px-2 py-1 text-[11px] rounded border transition cursor-pointer disabled:opacity-50 ${
                options.layoutMode === mode.id
                  ? "bg-indigo-600/25 border-indigo-400 text-indigo-100 font-semibold"
                  : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Колонки ссылок и Подписка / CTA */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-zinc-800/80">
        <div className="space-y-1">
          <span className="text-[11px] text-zinc-400 block">
            Колонки меню (menu-vertical):
          </span>
          <div className="flex gap-1">
            {([0, 2, 3, 4] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...options, menuColumnsCount: cnt })}
                className={`flex-1 py-1 text-[11px] rounded border transition cursor-pointer disabled:opacity-50 ${
                  options.menuColumnsCount === cnt
                    ? "bg-indigo-600/25 border-indigo-400 text-indigo-100 font-semibold"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700"
                }`}
              >
                {cnt === 0 ? "Нет" : `${cnt} кол.`}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-[11px] text-zinc-400 block">
            Подписка / CTA (input-field + button):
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
                className={`flex-1 py-1 text-[11px] rounded border transition cursor-pointer disabled:opacity-50 ${
                  options.newsletterMode === item.id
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

      {/* Дополнительные опции: согласие и контрастный тёмный фон */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-1.5 border-t border-zinc-800/80">
        {options.newsletterMode === "email-inline" && (
          <label className="flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer select-none">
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
              className="rounded bg-zinc-900 border-zinc-700 text-indigo-600 focus:ring-indigo-500 size-3.5"
            />
            <span>Согласие (f-check)</span>
          </label>
        )}

        <label className="flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={options.darkSurface}
            disabled={disabled}
            onChange={(e) =>
              onChange({ ...options, darkSurface: e.target.checked })
            }
            className="rounded bg-zinc-900 border-zinc-700 text-indigo-600 focus:ring-indigo-500 size-3.5"
          />
          <span>Тёмный фон футера</span>
        </label>
      </div>
    </div>
  );
}
