"use client";

import React, { useMemo, useState } from "react";
import {
  ARCHETYPE_OPTIONS,
  type ArchetypeId,
} from "../../aiSiteBuilderPresets";
import { getCompositionView } from "../compositions";
import type {
  PageSkeletonPreset,
  SkeletonZoneRole,
} from "../../skeletons/pageSkeletonPresets";
import { ZONE_LABELS } from "../zoneModel";

const TOPIC_ZONE_HINTS: Partial<
  Record<ArchetypeId, Partial<Record<SkeletonZoneRole, string>>>
> = {
  landing: {
    header: "Лого и CTA",
    hero: "Оффер",
    main: "Преимущества и тарифы",
    "below-fold": "FAQ и CTA",
    footer: "Контакты",
  },
  corporate: {
    header: "Навигация и услуги",
    hero: "Миссия",
    "sidebar-left": "Практики",
    main: "Кейсы, команда",
    "below-fold": "Награды и пресса",
    footer: "Реквизиты",
  },
  content: {
    header: "Рубрики и поиск",
    hero: "Главная статья",
    "sidebar-left": "Навигация",
    main: "Статьи и API",
    "sidebar-right": "Оглавление",
    footer: "Архив",
  },
  ecommerce: {
    header: "Каталог и корзина",
    hero: "Промо",
    toolbar: "Фильтры",
    "sidebar-left": "Категории",
    main: "Сетка товаров",
    "sidebar-right": "Корзина",
    "below-fold": "Отзывы и доставка",
    footer: "Оплата",
  },
};

interface Phase2ThemePickerProps {
  skeletonId: string;
  topicId: ArchetypeId | null;
  onPick: (id: ArchetypeId) => void;
}

export function Phase2ThemePicker({
  skeletonId,
  topicId,
  onPick,
}: Phase2ThemePickerProps) {
  const [hovered, setHovered] = useState<ArchetypeId | null>(null);
  const view = useMemo(() => getCompositionView(skeletonId), [skeletonId]);
  if (!view) {
    return (
      <div className="text-center text-xs text-slate-400">
        Скелетон не выбран
      </div>
    );
  }

  const activeHint = hovered ?? topicId;
  const topics = ARCHETYPE_OPTIONS.filter((t) => t.available);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-lg font-semibold text-white">
          Выберите тематику
        </h2>
        <p className="text-[12px] text-slate-400">
          Наведите на тему — зоны скелетона подскажут содержимое.
        </p>
      </div>

      <SkeletonWithHints preset={view.preset} hoveredTopic={activeHint} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {topics.map((topic) => {
          const isActive = topicId === topic.id;
          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => onPick(topic.id)}
              onMouseEnter={() => setHovered(topic.id)}
              onMouseLeave={() => setHovered(null)}
              className={[
                "flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-all",
                isActive
                  ? "border-indigo-400 bg-indigo-500/10 ring-1 ring-indigo-400/40"
                  : "border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.04]",
              ].join(" ")}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-lg">
                {topic.icon}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-[13px] font-semibold text-white">
                  {topic.label}
                </span>
                <span className="line-clamp-1 text-[10px] text-slate-400">
                  {topic.desc}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SkeletonWithHints({
  preset,
  hoveredTopic,
}: {
  preset: PageSkeletonPreset;
  hoveredTopic: ArchetypeId | null;
}) {
  const wf = preset.wireframe;
  const hints = hoveredTopic ? TOPIC_ZONE_HINTS[hoveredTopic] ?? {} : {};
  const hintFor = (role: SkeletonZoneRole) =>
    hints[role] ?? ZONE_LABELS[role];

  return (
    <div className="flex min-h-[420px] flex-col gap-2 rounded-xl border border-white/10 bg-[#090d16] p-4">
      {wf.hasAnnouncementBar && (
        <ZoneBand
          label={ZONE_LABELS["top-bar"]}
          hint={hintFor("top-bar")}
          thin
        />
      )}
      {wf.hasHeader && (
        <ZoneBand label={ZONE_LABELS.header} hint={hintFor("header")} thin />
      )}
      {wf.hasHeroBand && (
        <ZoneBand
          label={ZONE_LABELS.hero}
          hint={hintFor("hero")}
          style={{ flex: "0 0 22%" }}
        />
      )}
      {wf.hasTopToolbar && (
        <ZoneBand
          label={ZONE_LABELS.toolbar}
          hint={hintFor("toolbar")}
          thin
        />
      )}
      <div className="flex flex-1 gap-2">
        {wf.columns.map((col) => (
          <div
            key={col.id}
            style={{ flex: `${col.widthPct} 1 0%` }}
            className="flex flex-col items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] p-3 text-center"
          >
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              {ZONE_LABELS[col.role]} · {col.widthPct}%
            </span>
            <span
              className={[
                "text-[12px] font-medium",
                hoveredTopic ? "text-indigo-200" : "text-slate-500",
              ].join(" ")}
            >
              {hintFor(col.role)}
            </span>
          </div>
        ))}
      </div>
      {wf.hasBelowFold && (
        <ZoneBand
          label={ZONE_LABELS["below-fold"]}
          hint={hintFor("below-fold")}
        />
      )}
      {wf.hasFooter && (
        <ZoneBand label={ZONE_LABELS.footer} hint={hintFor("footer")} thin />
      )}
    </div>
  );
}

function ZoneBand({
  label,
  hint,
  style,
  thin,
}: {
  label: string;
  hint: string;
  style?: React.CSSProperties;
  thin?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] ${
        thin ? "py-1.5" : "py-3"
      }`}
      style={style}
    >
      <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500">
        {label}
      </span>
      <span className="text-[11px] font-medium leading-snug text-indigo-200">
        {hint}
      </span>
    </div>
  );
}