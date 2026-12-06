import type { HtmlNode } from "@/types/HtmlNode";

export type RangeUnitPosition = "suffix" | "prefix";
export type RangeThumbShape = "solid" | "ring";

export interface RangeBuilderParams {
  rangeClass: string;
  inputName: string;
  min: number;
  max: number;
  step: number;
  value: number;
  unit: string;
  unitPosition: RangeUnitPosition;
  unitSpace: boolean;
  formatThousands: boolean;
  accentColor: string;
  trackColor: string;
  textColor: string;
  trackHeight: number;
  trackRadius: number;
  thumbShape: RangeThumbShape;
  thumbSize: number;
  thumbRingWidth: number;
  thumbInnerBg: string;
  valueFontSize: number;
  valueMarginBottom: number;
}

export function sanitizeRangeClassName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^\.+/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "-");
  return cleaned || "custom-range";
}

export function sanitizeInputName(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_[\]-]/g, "_");
  return cleaned || "myRange";
}

export function clampRangeValue(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  if (min > max) return min;
  return Math.min(max, Math.max(min, val));
}

export function formatRangeDisplayValue(
  val: number | string,
  unit: string,
  unitPosition: RangeUnitPosition,
  unitSpace: boolean,
  formatThousands: boolean,
): string {
  const str = String(val);
  let numStr = str;
  if (formatThousands) {
    const parts = str.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    numStr = parts.join(".");
  }

  const trimmedUnit = unit.trim();
  if (!trimmedUnit) return numStr;

  const sep = unitSpace ? " " : "";
  return unitPosition === "prefix"
    ? `${trimmedUnit}${sep}${numStr}`
    : `${numStr}${sep}${trimmedUnit}`;
}

/**
 * Extracts a hex color suitable for <input type="color"> from CSS values like
 * "var(--accent, #10b981)" or "#10b981". Returns null if none is found.
 */
export function extractHexColor(cssColor: string): string | null {
  const match = cssColor.match(/#[0-9a-fA-F]{6}\b/);
  return match ? match[0].toLowerCase() : null;
}

export function buildRangeNodes(params: RangeBuilderParams): HtmlNode[] {
  const cls = sanitizeRangeClassName(params.rangeClass);
  const inputName = sanitizeInputName(params.inputName);
  const min = Number.isFinite(params.min) ? params.min : 0;
  const max = Number.isFinite(params.max) && params.max >= min ? params.max : min + 100;
  const step = Number.isFinite(params.step) && params.step > 0 ? params.step : 1;
  const value = clampRangeValue(params.value, min, max);

  const trackHeight = Math.max(1, Number(params.trackHeight) || 4);
  const trackRadius = Math.max(0, Number(params.trackRadius) || 0);
  const thumbSize = Math.max(6, Number(params.thumbSize) || 16);
  const thumbRingWidth = Math.max(
    1,
    Math.min(Math.floor(thumbSize / 2), Number(params.thumbRingWidth) || 3),
  );
  const thumbInnerBg = params.thumbInnerBg.trim() || "#ffffff";
  const thumbAppearanceCss =
    params.thumbShape === "ring"
      ? `background-color: var(--range-thumb-bg, #ffffff); border: ${thumbRingWidth}px solid var(--range-accent); box-sizing: border-box;`
      : "background-color: var(--range-accent); border: none;";
  const valueFontSize = Math.max(8, Number(params.valueFontSize) || 14);
  const valueMarginBottom = Math.max(0, Number(params.valueMarginBottom) || 0);

  const accentColor = params.accentColor.trim() || "var(--accent, #10b981)";
  const trackColor = params.trackColor.trim() || "var(--slate-200, #e5e7eb)";
  const textColor = params.textColor.trim() || "var(--navy-900, #0f172a)";

  const unit = params.unit.trim();
  const initialDisplay = formatRangeDisplayValue(
    value,
    unit,
    params.unitPosition,
    params.unitSpace,
    params.formatThousands,
  );

  const initFnName = `init_${cls.replace(/-/g, "_")}`;
  const unitLiteral = JSON.stringify(unit);
  const unitPosLiteral = JSON.stringify(params.unitPosition);
  const sepLiteral = JSON.stringify(params.unitSpace ? " " : "");
  const thousandsLiteral = params.formatThousands ? "true" : "false";

  const scriptText = `/* @component: .${cls} */
(function () {
  function ${initFnName}() {
    document.querySelectorAll('.${cls}').forEach(function (container) {
      if (container.dataset.initialized === 'true') return;
      container.dataset.initialized = 'true';
      const range = container.querySelector('input[type="range"]');
      const valDisplay = container.querySelector('.range-value');
      if (!range || !valDisplay) return;
      const unit = container.dataset.unit !== undefined ? container.dataset.unit : ${unitLiteral};
      const unitPos = container.dataset.unitPos || ${unitPosLiteral};
      const sep = ${sepLiteral};
      const useThousands = ${thousandsLiteral};
      function formatVal(raw) {
        let s = String(raw);
        if (useThousands) {
          const parts = s.split('.');
          parts[0] = parts[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g, ' ');
          s = parts.join('.');
        }
        if (!unit) return s;
        return unitPos === 'prefix' ? (unit + sep + s) : (s + sep + unit);
      }
      function updateRange() {
        valDisplay.textContent = formatVal(range.value);
        const min = range.min !== '' ? parseFloat(range.min) : 0;
        const max = range.max !== '' ? parseFloat(range.max) : 100;
        const val = range.value !== '' ? parseFloat(range.value) : 0;
        const pct = max === min ? 0 : ((val - min) / (max - min)) * 100;
        range.style.background = 'linear-gradient(to right, var(--range-accent, #10b981) ' + pct + '%, var(--range-track, #e5e7eb) ' + pct + '%)';
      }
      range.addEventListener('input', updateRange);
      updateRange();
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ${initFnName});
  } else {
    ${initFnName}();
  }
  setTimeout(${initFnName}, 300);
})();
/* @end: .${cls} */`;

  const wrapAttributes: Record<string, string> = {};
  if (unit) {
    wrapAttributes["data-unit"] = unit;
    wrapAttributes["data-unit-pos"] = params.unitPosition;
  }

  return [
    {
      tag: "div",
      text: "",
      class: `range-wrap ${cls}`,
      style: `--range-accent: ${accentColor}; --range-track: ${trackColor}; --range-text: ${textColor};${params.thumbShape === "ring" ? ` --range-thumb-bg: ${thumbInnerBg};` : ""} position: relative; width: 100%; box-sizing: border-box;`,
      attributes: wrapAttributes,
      children: [
        {
          tag: "div",
          text: initialDisplay,
          class: "range-value",
          style: `text-align: center; font-size: ${valueFontSize}px; font-weight: 600; color: var(--range-text); margin-bottom: ${valueMarginBottom}px;`,
          attributes: {},
          children: [],
        },
        {
          tag: "input",
          text: "",
          class: "range-input",
          style: `accent-color: var(--range-accent); -webkit-appearance: none; appearance: none; height: ${trackHeight}px; padding: 0; display: block; width: 100%; border-radius: ${trackRadius}px; border: none !important; background: var(--range-track); outline: none !important; cursor: pointer; margin: 12px 0; &::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; height: ${thumbSize}px; width: ${thumbSize}px; border-radius: 50%; ${thumbAppearanceCss} cursor: ew-resize; transition: transform 0.1s ease; } &::-moz-range-thumb { height: ${thumbSize}px; width: ${thumbSize}px; border-radius: 50%; ${thumbAppearanceCss} cursor: ew-resize; } &:active::-webkit-slider-thumb { transform: scale(1.15); }`,
          attributes: {
            max: String(max),
            min: String(min),
            name: inputName,
            step: String(step),
            type: "range",
            value: String(value),
          },
          children: [],
        },
      ],
    },
    {
      tag: "script",
      text: scriptText,
      class: "",
      style: "",
      attributes: {},
      children: [],
    },
  ];
}
