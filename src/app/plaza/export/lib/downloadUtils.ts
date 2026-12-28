import type { ProductionBundle } from "../models/types";
import type { GeneratedComponent } from "@/actions/reactGenerator.actions";
import {
  buildPackageJson,
  buildViteConfig,
  buildTsConfig,
  buildTailwindConfig,
  buildPostcssConfig,
  buildIndexHtml,
  buildMainTsx,
  buildIndexCss,
  buildReadme,
} from "./reactTemplate";

/**
 * Скачивает текстовый файл в браузере через Blob и временную ссылку
 */
export function downloadFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), {
    href: url,
    download: filename,
  });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function extractReactSeoFromHtml(
  html: string,
  canonicalUrl?: string,
): {
  title?: string;
  description?: string;
  canonicalUrl?: string;
  lang?: string;
} {
  const langMatch = html.match(/<html\b[^>]*\blang=(["'])([^"']+)\1/i);
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const descMatch = html.match(
    /<meta\b[^>]*\bname=(["'])description\1[^>]*\bcontent=(["'])([^"']*)\2/i,
  );
  const canonicalMatch = html.match(
    /<link\b[^>]*\brel=(["'])canonical\1[^>]*\bhref=(["'])([^"']*)\2/i,
  );

  return {
    lang: langMatch?.[2]?.trim() || undefined,
    title: titleMatch?.[1]?.trim() || undefined,
    description: descMatch?.[3]?.trim() || undefined,
    canonicalUrl:
      canonicalUrl?.trim() || canonicalMatch?.[3]?.trim() || undefined,
  };
}

/**
 * Собирает React Vite проект в zip-архив и запускает скачивание.
 * Берёт сгенерированные ИИ компоненты + шаблон Vite + ассеты из бандла.
 */
export async function downloadReactZip({
  appCode,
  components,
  bundle,
  canonicalUrl,
}: {
  appCode: string;
  components: GeneratedComponent[];
  bundle: ProductionBundle;
  canonicalUrl?: string;
}): Promise<void> {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();

  // 1. Корневые конфиги Vite-проекта
  zip.file("package.json", buildPackageJson());
  zip.file("vite.config.ts", buildViteConfig());
  zip.file("tsconfig.json", buildTsConfig());
  zip.file("tailwind.config.js", buildTailwindConfig());
  zip.file("postcss.config.js", buildPostcssConfig());
  zip.file("README.md", buildReadme());

  // 2. index.html c SVG-спрайтом, favicon и canonical
  const seo = extractReactSeoFromHtml(bundle.html || "", canonicalUrl);
  zip.file("index.html", buildIndexHtml(bundle.spriteContainer || "", seo));

  // 3. src/main.tsx — точка входа React
  const srcFolder = zip.folder("src")!;
  srcFolder.file("main.tsx", buildMainTsx());

  // 4. src/index.css — Tailwind директивы + пользовательский CSS
  srcFolder.file("index.css", buildIndexCss(bundle.css || ""));

  // 5. src/App.tsx — корневой компонент (от ИИ)
  srcFolder.file("App.tsx", appCode);

  // 6. src/components/*.tsx — дочерние компоненты (от ИИ)
  if (components.length > 0) {
    const componentsFolder = srcFolder.folder("components")!;
    for (const comp of components) {
      const fileName = comp.path
        .replace(/^src\/components\//, "")
        .replace(/^\//, "");
      componentsFolder.file(fileName, comp.code);
    }
  }

  // 7. public/ — картинки, favicon.svg, спрайт и статика для Vite
  if (bundle.assets && bundle.assets.length > 0) {
    const publicFolder = zip.folder("public")!;
    for (const asset of bundle.assets) {
      const targetPath = asset.path
        ? asset.path.replace(/^\/+/, "")
        : `assets/${asset.name}`;
      publicFolder.file(targetPath, asset.blob);
    }
  }

  // Генерация и скачивание архива
  const blob = await zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
  });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), {
    href: url,
    download: "react-project.zip",
  });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Собирает production-бандл в ZIP Blob
 */
export async function buildProductionZipBlob(
  bundle: ProductionBundle,
): Promise<Blob> {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();

  zip.file("index.html", bundle.html);
  zip.file("styles.css", bundle.css);
  if (bundle.js.trim()) {
    zip.file("scripts.js", bundle.js);
  }

  if (bundle.assets && bundle.assets.length > 0) {
    for (const asset of bundle.assets) {
      const targetPath = asset.path
        ? asset.path.replace(/^\/+/, "")
        : `assets/${asset.name}`;
      zip.file(targetPath, asset.blob);
    }
  }

  return zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
  });
}

/**
 * Упаковывает сгенерированные файлы бандла в zip-архив и запускает скачивание
 */
export async function downloadZip(bundle: ProductionBundle): Promise<void> {
  const blob = await buildProductionZipBlob(bundle);
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), {
    href: url,
    download: "production-build.zip",
  });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}