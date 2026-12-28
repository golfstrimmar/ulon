#!/usr/bin/env node
import fsp from "node:fs/promises";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const ROOT = process.cwd();
const INCOMING = path.resolve(process.argv[2] || path.join(ROOT, "_updates"));
const IGNORE_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  ".turbo",
  "dist",
  "build",
  "out",
  "_updates",
]);
const CODE_EXT_RE = /\.(ts|tsx|js|jsx|mjs|cjs)$/i;

async function collectFiles(dir, ignoreSet = new Set(), baseDir = dir) {
  const result = [];
  const entries = await fsp.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (ignoreSet.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      result.push(...(await collectFiles(full, ignoreSet, baseDir)));
    } else if (entry.isFile()) {
      result.push({
        full,
        name: entry.name,
        rel: path.relative(baseDir, full).split(path.sep).join("/"),
      });
    }
  }
  return result;
}

function extractFileTag(text) {
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < Math.min(5, lines.length); i++) {
    const m = lines[i].match(
      /^\s*(?:\/\/|\/\*|<!--)\s*@file:\s*(.+?)\s*(?:\*\/|-->)?\s*$/,
    );
    if (m) {
      const targetPath = m[1].trim().replace(/\\/g, "/");
      lines.splice(i, 1);
      if (i === 0 && lines[0] === "") lines.shift();
      return { targetPath, cleanText: lines.join("\n") };
    }
  }
  return { targetPath: null, cleanText: text };
}

function extractExports(text) {
  const re =
    /\bexport\s+(?:default\s+)?(?:async\s+)?(?:function|const|let|var|class|interface|type|enum)\s+([A-Za-z_$][\w$]{2,})/g;
  const names = new Set();
  let m;
  while ((m = re.exec(text)) !== null) names.add(m[1]);
  return [...names];
}

async function findByExports(incomingText, projectFiles) {
  const symbols = extractExports(incomingText);
  if (symbols.length === 0) return [];

  const scored = [];
  for (const pf of projectFiles) {
    if (!CODE_EXT_RE.test(pf.name)) continue;
    const content = await fsp.readFile(pf.full, "utf8").catch(() => "");
    if (!content) continue;

    let hits = 0;
    for (const sym of symbols) {
      const declRe = new RegExp(
        `\\bexport\\s+(?:default\\s+)?(?:async\\s+)?(?:function|const|let|var|class|interface|type|enum)\\s+${sym}\\b`,
      );
      if (declRe.test(content)) hits += 1;
    }
    if (hits > 0) scored.push({ pf, hits });
  }

  if (scored.length === 0) return [];
  scored.sort((a, b) => b.hits - a.hits);
  const topHits = scored[0].hits;
  return scored.filter((s) => s.hits === topHits).map((s) => s.pf);
}

async function pickMatch(label, matches) {
  if (matches.length === 1) return matches[0];
  if (!input.isTTY) return null;

  const rl = readline.createInterface({ input, output });
  try {
    console.log(`\nНайдено несколько совпадений для "${label}":`);
    matches.forEach((m, i) => console.log(`  ${i + 1}) ${m.rel}`));
    const ans = await rl.question("Номер (0 — пропустить): ");
    const idx = Number.parseInt(ans.trim(), 10) - 1;
    return matches[idx] ?? null;
  } finally {
    rl.close();
  }
}

async function main() {
  await fsp.mkdir(INCOMING, { recursive: true });
  const incoming = await collectFiles(INCOMING);

  if (incoming.length === 0) {
    console.log(`Папка пуста: ${INCOMING}`);
    return;
  }

  const projectFiles = await collectFiles(ROOT, IGNORE_DIRS);

  for (const file of incoming) {
    const rawText = await fsp.readFile(file.full, "utf8");
    const { targetPath, cleanText } = extractFileTag(rawText);

    let matches = [];

    // 1. Поиск по метке // @file: ...
    if (targetPath) {
      const cleanTarget = targetPath.replace(/^\/+/, "");
      matches = projectFiles.filter(
        (p) =>
          p.full.replace(/\\/g, "/").toLowerCase() ===
            targetPath.toLowerCase() ||
          p.rel === cleanTarget ||
          p.rel.endsWith(`/${cleanTarget}`),
      );
    }

    // 2. Поиск по имени файла (если это не ai_studio_code*)
    if (matches.length === 0 && !/^ai_studio_code/i.test(file.name)) {
      const cleanName = file.name.replace(/\s+\(\d+\)(\.[^.]+)$/, "$1");
      matches = projectFiles.filter(
        (p) => p.name === file.name || p.name === cleanName,
      );
    }

    // 3. Поиск по экспортируемым функциям/компонентам внутри файла
    if (matches.length === 0) {
      matches = await findByExports(cleanText, projectFiles);
    }

    if (matches.length === 0) {
      console.log(`❓ Не удалось определить файл в проекте: ${file.rel}`);
      continue;
    }

    const target = await pickMatch(targetPath || file.rel, matches);
    if (!target) {
      console.log(`⏭️  Пропущен: ${file.rel}`);
      continue;
    }

    await fsp.writeFile(target.full, cleanText, "utf8");
    await fsp.unlink(file.full);
    console.log(`✅ ${target.rel}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
