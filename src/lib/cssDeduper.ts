/**
 * @file cssDeduper.ts
 * @description Дедупликация CSS: убирает повторяющиеся селекторы, свойства,
 * @keyframes, @font-face и объединяет одинаковые @media блоки.
 */

/** Парсит тело правила в Map, не разрывая `;` внутри кавычек и `url(...)` */
function parseDeclarations(body: string): Map<string, string> {
  const map = new Map<string, string>();
  const declarations: string[] = [];
  let current = "";
  let inQuote: '"' | "'" | null = null;
  let parenDepth = 0;

  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (inQuote) {
      if (ch === "\\" && i + 1 < body.length) {
        current += ch + body[i + 1];
        i++;
        continue;
      }
      if (ch === inQuote) inQuote = null;
      current += ch;
    } else if (ch === "/" && body[i + 1] === "*") {
      const end = body.indexOf("*/", i + 2);
      i = end === -1 ? body.length : end + 1;
      continue;
    } else if (ch === '"' || ch === "'") {
      inQuote = ch;
      current += ch;
    } else if (ch === "(") {
      parenDepth++;
      current += ch;
    } else if (ch === ")") {
      if (parenDepth > 0) parenDepth--;
      current += ch;
    } else if (ch === ";" && parenDepth === 0) {
      declarations.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) declarations.push(current);

  for (const line of declarations) {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const prop = line.slice(0, colonIdx).trim().toLowerCase();
    const val = line.slice(colonIdx + 1).trim();
    if (prop && val) {
      map.set(prop, val); // позднее значение перезаписывает раннее
    }
  }
  return map;
}

/** Сериализует Map деклараций обратно в валидный CSS */
function serializeDeclarations(decls: Map<string, string>): string {
  return Array.from(decls.entries())
    .map(([prop, val]) => `  ${prop}: ${val};`)
    .join("\n");
}

/** Разбивает CSS на блоки верхнего уровня с учётом вложенных скобок, строк и комментариев */
function parseTopBlocks(
  css: string,
): Array<{ selector: string; body: string }> {
  const blocks: Array<{ selector: string; body: string }> = [];
  let pos = 0;
  const len = css.length;

  while (pos < len) {
    while (pos < len) {
      if (/\s/.test(css[pos])) {
        pos++;
      } else if (css[pos] === "/" && css[pos + 1] === "*") {
        const end = css.indexOf("*/", pos + 2);
        pos = end === -1 ? len : end + 2;
      } else {
        break;
      }
    }
    if (pos >= len) break;

    let selector = "";
    while (pos < len && css[pos] !== "{") {
      if (css[pos] === "/" && css[pos + 1] === "*") {
        const end = css.indexOf("*/", pos + 2);
        pos = end === -1 ? len : end + 2;
      } else {
        selector += css[pos++];
      }
    }
    if (pos >= len || css[pos] !== "{") break;
    selector = selector.trim();
    pos++;

    let depth = 1;
    const bodyStart = pos;
    let inQuote: '"' | "'" | null = null;
    while (pos < len && depth > 0) {
      const ch = css[pos];
      if (inQuote) {
        if (ch === "\\" && pos + 1 < len) {
          pos += 2;
          continue;
        }
        if (ch === inQuote) inQuote = null;
      } else if (ch === '"' || ch === "'") {
        inQuote = ch;
      } else if (ch === "/" && css[pos + 1] === "*") {
        const end = css.indexOf("*/", pos + 2);
        pos = end === -1 ? len : end + 2;
        continue;
      } else if (ch === "{") {
        depth++;
      } else if (ch === "}") {
        depth--;
      }
      pos++;
    }

    const body = css.slice(bodyStart, pos - 1).trim();
    if (selector) {
      blocks.push({ selector, body });
    }
  }

  return blocks;
}

/**
 * Дедуплицирует CSS:
 * 1. Одинаковые селекторы (включая :root) объединяются в одно правило (последние свойства побеждают).
 * 2. Внутри правил удаляются повторяющиеся свойства.
 * 3. Одинаковые @media / @supports / @container объединяются в один блок с рекурсивной дедупликацией.
 * 4. Одинаковые @keyframes и @font-face дедуплицируются.
 */
export function deduplicateCss(css: string): string {
  if (!css.trim()) return "";

  const blocks = parseTopBlocks(css);
  const rulesMap = new Map<string, Map<string, string>>();
  const order: string[] = [];

  const nestedAtMap = new Map<string, string[]>();
  const nestedAtOrder: string[] = [];

  const keyframesMap = new Map<string, string>();
  const keyframesOrder: string[] = [];

  const fontFaceSeen = new Set<string>();
  const otherAtRules: string[] = [];

  for (const block of blocks) {
    const sel = block.selector.replace(/\s+/g, " ").trim();

    if (/^@(?:media|supports|container)\b/i.test(sel)) {
      if (!nestedAtMap.has(sel)) {
        nestedAtMap.set(sel, []);
        nestedAtOrder.push(sel);
      }
      nestedAtMap.get(sel)!.push(block.body);
      continue;
    }

    if (/^@(?:-webkit-|-moz-|-o-)?keyframes\b/i.test(sel)) {
      if (!keyframesMap.has(sel)) {
        keyframesOrder.push(sel);
      }
      keyframesMap.set(sel, `${sel} {\n${block.body}\n}`);
      continue;
    }

    if (/^@font-face\b/i.test(sel)) {
      const decls = parseDeclarations(block.body);
      const sig = Array.from(decls.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([k, v]) => `${k}:${v}`)
        .join(";");
      if (!fontFaceSeen.has(sig)) {
        fontFaceSeen.add(sig);
        otherAtRules.push(`${sel} {\n${serializeDeclarations(decls)}\n}`);
      }
      continue;
    }

    if (sel.startsWith("@")) {
      const ruleText = `${sel} {\n${block.body}\n}`;
      if (!otherAtRules.includes(ruleText)) {
        otherAtRules.push(ruleText);
      }
      continue;
    }

    if (!rulesMap.has(sel)) {
      rulesMap.set(sel, new Map());
      order.push(sel);
    }

    const existing = rulesMap.get(sel)!;
    const incoming = parseDeclarations(block.body);
    for (const [prop, val] of incoming) {
      existing.set(prop, val);
    }
  }

  const result: string[] = [];

  for (const atRule of otherAtRules) {
    result.push(atRule);
  }

  for (const selector of order) {
    const decls = rulesMap.get(selector)!;
    if (decls.size === 0) continue;
    result.push(`${selector} {\n${serializeDeclarations(decls)}\n}`);
  }

  for (const kfName of keyframesOrder) {
    const kfBlock = keyframesMap.get(kfName);
    if (kfBlock) result.push(kfBlock);
  }

  for (const atSel of nestedAtOrder) {
    const combinedBody = nestedAtMap.get(atSel)!.join("\n\n");
    const dedupedInner = deduplicateCss(combinedBody);
    if (dedupedInner.trim()) {
      result.push(`${atSel} {\n${dedupedInner}\n}`);
    }
  }

  return result.join("\n\n");
}
