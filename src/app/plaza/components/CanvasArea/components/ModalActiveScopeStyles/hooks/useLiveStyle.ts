import { useCallback, useEffect } from "react";
import { LIVE_STYLE_ID } from "@/app/plaza/components/CanvasArea/constants/theme";

const UNITLESS_CSS_PROPS = new Set([
  "opacity",
  "z-index",
  "font-weight",
  "line-height",
  "flex-grow",
  "flex-shrink",
  "order",
  "zoom",
  "scale",
]);

export function useLiveStyle() {
  const extractNumericProp = useCallback(
    (propName: string, scssText: string): number => {
      if (!scssText) return 0;
      const escaped = propName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(
        `(?:^|[\\s;{])${escaped}\\s*:\\s*(-?[0-9]+(?:\\.[0-9]+)?)px`,
        "i",
      );
      const match = scssText.match(regex);
      return match ? parseFloat(match[1]) : 0;
    },
    [],
  );

  // 🔹 Мгновенный инжект в DOM preview без базы
  const applyLiveStyle = useCallback(
    (selector: string, prop: string, rawValue: string | number) => {
      if (!selector) return;

      // Очищаем селектор от лишних точек и пробелов
      const cleanClass = selector.trim().replace(/^\./, "").split(/\s+/)[0];

      // Форматируем значение: не допускаем pxpx и не пишем px для безразмерных свойств
      let valStr = String(rawValue).trim();
      const isUnitless = UNITLESS_CSS_PROPS.has(prop.toLowerCase());
      if (typeof rawValue === "number") {
        valStr = isUnitless ? String(rawValue) : `${rawValue}px`;
      } else if (!isUnitless && /^-?\d+(?:\.\d+)?$/.test(valStr)) {
        valStr = `${valStr}px`;
      }

      const cssRule = `.${cleanClass} { ${prop}: ${valStr} !important; }`;

      const inject = (doc: Document) => {
        if (!doc.head) return;
        let tag = doc.getElementById(LIVE_STYLE_ID) as HTMLStyleElement | null;
        if (!tag) {
          tag = doc.createElement("style");
          tag.id = LIVE_STYLE_ID;
          doc.head.appendChild(tag);
        }
        tag.textContent = cssRule;
      };

      // Инжектим в основной документ и ВО ВСЕ IFRAME на странице (0 ms задержки)
      inject(document);
      document.querySelectorAll("iframe").forEach((iframe) => {
        try {
          if (iframe.contentDocument) inject(iframe.contentDocument);
        } catch {}
      });
    },
    [],
  );

  const removeLiveStyle = useCallback(() => {
    document.getElementById(LIVE_STYLE_ID)?.remove();
    document.querySelectorAll("iframe").forEach((iframe) => {
      try {
        iframe.contentDocument?.getElementById(LIVE_STYLE_ID)?.remove();
      } catch {}
    });
  }, []);

  useEffect(() => () => removeLiveStyle(), [removeLiveStyle]);

  return { extractNumericProp, applyLiveStyle, removeLiveStyle };
}
