import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, "public");
const DEMO_DIR = path.join(PUBLIC_DIR, "demo");

const RASTER_EXTS = new Set([".png", ".jpg", ".jpeg", ".bmp", ".tiff", ".tif"]);
const SEARCH_DIRS = [path.join(ROOT, "src"), path.join(PUBLIC_DIR, "json")];
const CODE_EXTS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".css",
  ".scss",
  ".html",
]);

const WEBP_QUALITY = 82;
const MAX_DIMENSION = 1920;

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function walkDir(dir) {
  const results = [];
  let entries = [];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return results;
  }

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await walkDir(fullPath)));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

async function main() {
  const demoFiles = await walkDir(DEMO_DIR);
  if (demoFiles.length === 0) {
    console.log("Папка public/demo пуста или не найдена:", DEMO_DIR);
    return;
  }

  const replacements = new Map();
  let totalBefore = 0;
  let totalAfter = 0;
  let convertedCount = 0;
  let skippedSvgCount = 0;

  for (const filePath of demoFiles) {
    const ext = path.extname(filePath).toLowerCase();

    if (ext === ".svg" || ext === ".gif" || ext === ".ico") {
      skippedSvgCount += 1;
      continue;
    }

    // Читаем в Buffer, чтобы на Windows не блокировался файл перед удалением
    const inputBuf = await fs.readFile(filePath);
    const beforeSize = inputBuf.length;

    if (ext === ".webp") {
      // Уже WebP — просто дожмём, если получится легче
      try {
        const outBuf = await sharp(inputBuf)
          .rotate()
          .resize({
            width: MAX_DIMENSION,
            height: MAX_DIMENSION,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: WEBP_QUALITY, effort: 5 })
          .toBuffer();

        if (outBuf.length < beforeSize) {
          await fs.writeFile(filePath, outBuf);
          totalBefore += beforeSize;
          totalAfter += outBuf.length;
          convertedCount += 1;
          console.log(
            `↻ ${path.relative(DEMO_DIR, filePath)} (${formatBytes(beforeSize)} -> ${formatBytes(outBuf.length)})`,
          );
        }
      } catch (err) {
        console.warn(`⚠ Ошибка сжатия ${filePath}:`, err.message);
      }
      continue;
    }

    if (!RASTER_EXTS.has(ext)) {
      continue;
    }

    const parsed = path.parse(filePath);
    const webpPath = path.join(parsed.dir, `${parsed.name}.webp`);

    try {
      const outBuf = await sharp(inputBuf)
        .rotate()
        .resize({
          width: MAX_DIMENSION,
          height: MAX_DIMENSION,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: WEBP_QUALITY, effort: 5 })
        .toBuffer();

      await fs.writeFile(webpPath, outBuf);
      if (webpPath !== filePath) {
        await fs.unlink(filePath);
      }

      const oldRel =
        "/" + path.relative(PUBLIC_DIR, filePath).replace(/\\/g, "/");
      const newRel =
        "/" + path.relative(PUBLIC_DIR, webpPath).replace(/\\/g, "/");

      replacements.set(oldRel, newRel);
      replacements.set(oldRel.slice(1), newRel.slice(1)); // на случай путей без ведущего "/"

      totalBefore += beforeSize;
      totalAfter += outBuf.length;
      convertedCount += 1;

      console.log(
        `✓ ${path.relative(DEMO_DIR, filePath)} -> ${path.basename(webpPath)} (${formatBytes(beforeSize)} -> ${formatBytes(outBuf.length)})`,
      );
    } catch (err) {
      console.warn(`⚠ Не удалось конвертировать ${filePath}:`, err.message);
    }
  }

  // Обновляем ссылки в src/ и public/json/
  let updatedFilesCount = 0;
  if (replacements.size > 0) {
    const sortedPairs = Array.from(replacements.entries()).sort(
      (a, b) => b[0].length - a[0].length,
    );

    const codeFiles = (
      await Promise.all(SEARCH_DIRS.map((dir) => walkDir(dir)))
    ).flat();

    for (const codePath of codeFiles) {
      if (!CODE_EXTS.has(path.extname(codePath).toLowerCase())) continue;

      const raw = await fs.readFile(codePath, "utf8");
      let next = raw;

      for (const [oldStr, newStr] of sortedPairs) {
        if (next.includes(oldStr)) {
          next = next.replaceAll(oldStr, newStr);
        }
      }

      if (next !== raw) {
        await fs.writeFile(codePath, next, "utf8");
        updatedFilesCount += 1;
        console.log(`✎ Обновлены ссылки: ${path.relative(ROOT, codePath)}`);
      }
    }
  }

  const savedPct =
    totalBefore > 0
      ? Math.round(((totalBefore - totalAfter) / totalBefore) * 100)
      : 0;

  console.log("\n=== Готово ===");
  console.log(`Конвертировано/сжато: ${convertedCount}`);
  console.log(`Пропущено вектор/gif/ico: ${skippedSvgCount}`);
  console.log(
    `Вес: ${formatBytes(totalBefore)} -> ${formatBytes(totalAfter)} (-${savedPct}%)`,
  );
  console.log(`Обновлено файлов со ссылками: ${updatedFilesCount}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
