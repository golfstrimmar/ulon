"use server";

import fs from "node:fs/promises";
import path from "node:path";
import type { HtmlNode } from "@/types/HtmlNode";
import type {
  PresetFolderInfo,
  ThemeConfig,
} from "@/features/preset-saver/types";
import { sanitizeHtmlNodes } from "@/features/preset-saver/sanitizeNodes";

const JSON_ROOT = path.resolve(process.cwd(), "public", "json");
const THEMES_ROOT = path.resolve(process.cwd(), "public", "themes");

function sanitizeSegment(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\.json$/i, "")
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function resolveInsideDir(root: string, ...segments: string[]): string {
  const target = path.resolve(root, ...segments);
  if (target !== root && !target.startsWith(root + path.sep)) {
    throw new Error("Недопустимый путь сохранения");
  }
  return target;
}

export interface ListPresetFoldersResult {
  success: boolean;
  folders: PresetFolderInfo[];
  error?: string;
}

/**
 * 🔹 Server Action: Получить все папки и JSON-пресеты из public/json
 */
export async function listPresetFoldersAction(): Promise<ListPresetFoldersResult> {
  try {
    await fs.mkdir(JSON_ROOT, { recursive: true });
    const entries = await fs.readdir(JSON_ROOT, { withFileTypes: true });
    const folders: PresetFolderInfo[] = [];

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const folderPath = resolveInsideDir(JSON_ROOT, entry.name);
      const files = (await fs.readdir(folderPath))
        .filter((f) => f.endsWith(".json"))
        .sort();

      folders.push({ name: entry.name, files });
    }

    return {
      success: true,
      folders: folders.sort((a, b) => a.name.localeCompare(b.name)),
    };
  } catch (err: any) {
    return {
      success: false,
      folders: [],
      error: err?.message || "Ошибка чтения директории public/json",
    };
  }
}

/**
 * 🔹 Server Action: Прочитать все темы из public/themes/*.json для маппинга
 */
export async function listThemesAction(): Promise<ThemeConfig[]> {
  try {
    const entries = await fs.readdir(THEMES_ROOT, { withFileTypes: true });
    const themes: ThemeConfig[] = [];

    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
      const raw = await fs.readFile(
        resolveInsideDir(THEMES_ROOT, entry.name),
        "utf-8",
      );
      const parsed = JSON.parse(raw) as ThemeConfig;
      if (parsed && parsed.id) {
        themes.push(parsed);
      }
    }

    return themes.sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

export interface SavePresetInput {
  folderName: string;
  fileName: string;
  nodes: HtmlNode[];
  overwrite?: boolean;
}

export interface SavePresetResult {
  success: boolean;
  relativePath?: string;
  fullPath?: string;
  error?: string;
}

/**
 * 🔹 Server Action: Создать папку (если её нет) и сохранить пресет в public/json/<folder>/<file>.json
 */
export async function savePresetAction(
  input: SavePresetInput,
): Promise<SavePresetResult> {
  try {
    if (!Array.isArray(input.nodes) || input.nodes.length === 0) {
      return {
        success: false,
        error: "На канвасе нет элементов для сохранения",
      };
    }

    const safeFolder = sanitizeSegment(input.folderName || "");
    const safeFile = sanitizeSegment(input.fileName || "");

    if (!safeFolder) {
      return {
        success: false,
        error: "Укажите корректное имя папки (латиница, цифры, - или _)",
      };
    }
    if (!safeFile) {
      return {
        success: false,
        error: "Укажите корректное имя файла (латиница, цифры, - или _)",
      };
    }

    const folderPath = resolveInsideDir(JSON_ROOT, safeFolder);
    await fs.mkdir(folderPath, { recursive: true });

    const filePath = resolveInsideDir(
      JSON_ROOT,
      safeFolder,
      `${safeFile}.json`,
    );

    if (!input.overwrite) {
      try {
        await fs.access(filePath);
        return {
          success: false,
          error: `Файл "${safeFolder}/${safeFile}.json" уже существует`,
        };
      } catch (err: any) {
        if (err?.code !== "ENOENT") throw err;
      }
    }

    const cleanNodes = sanitizeHtmlNodes(input.nodes);
    const jsonContent = JSON.stringify(cleanNodes, null, 2) + "\n";
    await fs.writeFile(filePath, jsonContent, "utf-8");

    return {
      success: true,
      relativePath: `public/json/${safeFolder}/${safeFile}.json`,
      fullPath: filePath,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Ошибка при сохранении пресета",
    };
  }
}
