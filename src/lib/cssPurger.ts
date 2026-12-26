/**
 * @file cssPurger.ts
 * @description Удаляет CSS-правила, чьи селекторы не используются в HTML (и JS-состояниях).
 * Работает полностью в браузере, без внешних зависимостей.
 */

export interface PurgeResult {
  css: string;
  kept: number;
  removed: number;
}

const RUNTIME_STATE_CLASSES = [
  "_active",
  "_is-active",
  "_is-visible",
  "_has-active",
  "active",
  "is-active",
  "is-open",
  "swiper-slide-active",
  "swiper-slide-next",
  "swiper-slide-prev",
  "swiper-pagination-bullet",
  "swiper-pagination-bullet-active",
];

/** Парсит все имена классов из HTML-строки */
function extractClassesFromHtml(html: string): Set<string> {
  const classes = new Set<string>();
  const classAttrRe = /class=["']([^"']+)["']/g;
  let m: RegExpExecArray | null;
  while ((m = classAttrRe.exec(html)) !== null) {
    m[1].split(/\s+/).forEach((cls) => cls && classes.add(cls));
  }
  return classes;
}

/** Извлекает динамические классы состояний, добавляемые скриптами */
function extractRuntimeClassesFromJs(js: string): Set<string> {
  const classes = new Set<string>(RUNTIME_STATE_CLASSES);
  if (!js || !js.trim()) return classes;

  const pushTokens = (raw: string) => {
    for (const token of raw.split(/[\s,]+/).filter(Boolean)) {
      if (/^[a-zA-Z_-][a-zA-Z0-9_-]*$/.test(token)) {
        classes.add(token);
      }
    }
  };

  const classListRe =
    /classList\.(?:add|remove|toggle|contains|replace)\s*\(([^)]*)\)/g;
  let m: RegExpExecArray | null;
  while ((m = classListRe.exec(js)) !== null) {
    const quotedRe = /(['"])([^'"]+)\1/g;
    let qm: RegExpExecArray | null;
    while ((qm = quotedRe.exec(m[1])) !== null) {
      pushTokens(qm[2]);
    }
  }

  const directApiRe =
    /(?:setAttribute\s*\(\s*['"]class['"]\s*,|className\s*[+=!]{1,3}\s*|[a-zA-Z0-9_$]*Class(?:es)?\s*:\s*)\s*(['"])([^'"]+)\1/g;
  while ((m = directApiRe.exec(js)) !== null) {
    pushTokens(m[2]);
  }

  return classes;
}

/** Разбивает CSS на массив блоков {selector, body} с учётом вложенных фигурных скобок, строк и комментариев */
function parseCssBlocks(
  css: string,
): Array<{ selector: string; body: string; raw: string }> {
  const blocks: Array<{ selector: string; body: string; raw: string }> = [];
  let pos = 0;
  const len = css.length;

  const skipWhitespaceAndComments = () => {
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
  };

  while (pos < len) {
    skipWhitespaceAndComments();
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
    const raw = `${selector} {\n${body}\n}`;

    if (selector) {
      blocks.push({ selector, body, raw });
    }
  }

  return blocks;
}

/**
 * Определяет, нужно ли всегда сохранять блок (не зависит от classlist HTML)
 */
function isAlwaysKept(selector: string): boolean {
  const s = selector.trim().toLowerCase();
  return (
    s.startsWith("@") ||
    s === ":root" ||
    s === "*" ||
    s === "*, *::before, *::after" ||
    s.startsWith("*, *") ||
    s === "html" ||
    s === "body" ||
    s === "html, body" ||
    s.startsWith("html ") ||
    s.startsWith("body ") ||
    s.startsWith(":root") ||
    /^[a-z][a-z0-9]*(\s*,\s*[a-z][a-z0-9]*)*$/i.test(s)
  );
}

/** Разделяет список селекторов по верхнеуровневым запятым */
function splitSelectorBranches(selector: string): string[] {
  const branches: string[] = [];
  let current = "";
  let parenDepth = 0;
  let bracketDepth = 0;
  let inQuote: '"' | "'" | null = null;

  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i];
    if (inQuote) {
      if (ch === "\\" && i + 1 < selector.length) {
        current += ch + selector[i + 1];
        i++;
        continue;
      }
      if (ch === inQuote) inQuote = null;
      current += ch;
    } else if (ch === '"' || ch === "'") {
      inQuote = ch;
      current += ch;
    } else if (ch === "(") {
      parenDepth++;
      current += ch;
    } else if (ch === ")") {
      if (parenDepth > 0) parenDepth--;
      current += ch;
    } else if (ch === "[") {
      bracketDepth++;
      current += ch;
    } else if (ch === "]") {
      if (bracketDepth > 0) bracketDepth--;
      current += ch;
    } else if (ch === "," && parenDepth === 0 && bracketDepth === 0) {
      if (current.trim()) branches.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) branches.push(current.trim());
  return branches;
}

/** Убирает содержимое :not(...) и [...] перед извлечением обязательных классов ветки */
function stripNotAndAttributes(branch: string): string {
  let out = "";
  let i = 0;
  let bracketDepth = 0;
  let inQuote: '"' | "'" | null = null;

  while (i < branch.length) {
    const ch = branch[i];
    if (inQuote) {
      if (ch === "\\" && i + 1 < branch.length) {
        i += 2;
        continue;
      }
      if (ch === inQuote) inQuote = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inQuote = ch;
      i++;
      continue;
    }
    if (ch === "[") {
      bracketDepth++;
      i++;
      continue;
    }
    if (ch === "]") {
      if (bracketDepth > 0) bracketDepth--;
      i++;
      continue;
    }
    if (bracketDepth > 0) {
      i++;
      continue;
    }

    if (branch.slice(i, i + 5).toLowerCase() === ":not(") {
      i += 5;
      let depth = 1;
      let innerQuote: '"' | "'" | null = null;
      while (i < branch.length && depth > 0) {
        const c = branch[i];
        if (innerQuote) {
          if (c === "\\" && i + 1 < branch.length) {
            i += 2;
            continue;
          }
          if (c === innerQuote) innerQuote = null;
        } else if (c === '"' || c === "'") {
          innerQuote = c;
        } else if (c === "(") {
          depth++;
        } else if (c === ")") {
          depth--;
        }
        i++;
      }
      continue;
    }

    out += ch;
    i++;
  }

  return out;
}

/**
 * Извлекает обязательные имена классов из одной ветки селектора
 */
function extractClassesFromBranch(branch: string): string[] {
  const cleaned = stripNotAndAttributes(branch);
  const classes: string[] = [];
  const re = /\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(cleaned)) !== null) {
    classes.push(m[1]);
  }
  return classes;
}

function purgeWithSet(css: string, usedClasses: Set<string>): PurgeResult {
  const blocks = parseCssBlocks(css);
  let kept = 0;
  let removed = 0;
  const keptBlocks: string[] = [];

  for (const block of blocks) {
    const sel = block.selector.trim();
    if (/^@(?:media|supports|container)\b/i.test(sel)) {
      const inner = purgeWithSet(block.body, usedClasses);
      if (inner.css.trim()) {
        keptBlocks.push(`${block.selector} {\n${inner.css}\n}`);
        kept += inner.kept;
        removed += inner.removed;
      }
      continue;
    }

    if (isAlwaysKept(block.selector)) {
      keptBlocks.push(block.raw);
      kept++;
      continue;
    }

    const branches = splitSelectorBranches(block.selector);
    const isUsed = branches.some((branch) => {
      const branchClasses = extractClassesFromBranch(branch);
      return (
        branchClasses.length === 0 ||
        branchClasses.every((cls) => usedClasses.has(cls))
      );
    });

    if (isUsed) {
      keptBlocks.push(block.raw);
      kept++;
    } else {
      removed++;
    }
  }

  return {
    css: keptBlocks.join("\n\n"),
    kept,
    removed,
  };
}

/**
 * Удаляет неиспользуемые CSS-правила на основе classlist из HTML (и JS-состояний).
 * Всегда сохраняет: :root, *, html, body, @media, @keyframes и т.д.
 */
export function purgeUnusedCss(
  html: string,
  css: string,
  js = "",
): PurgeResult {
  if (!css.trim()) return { css: "", kept: 0, removed: 0 };

  const usedClasses = extractClassesFromHtml(html);
  for (const rtCls of extractRuntimeClassesFromJs(js)) {
    usedClasses.add(rtCls);
  }

  return purgeWithSet(css, usedClasses);
}
