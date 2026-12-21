/**
 * @file themeMappingStorage.ts
 * @description Изолированный слой IndexedDB для хранения активного ThemeMapping.
 */

import {
  DEFAULT_THEME_MAPPING,
  THEME_MAPPING_UPDATED_EVENT,
  normalizeThemeMapping,
  type ThemeMapping,
  type ThemeMappingPresetInput,
} from "@/app/plaza/components/ThemeMapping/models/themeMappingModel";

const DB_NAME = "ulon_theme_mapping_db";
const DB_VERSION = 1;

export const STORES = {
  THEME_MAPPINGS: "theme_mappings",
} as const;

const ACTIVE_KEY = "active_theme_mapping";

export function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      return reject(new Error("IndexedDB is not available"));
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORES.THEME_MAPPINGS)) {
        db.createObjectStore(STORES.THEME_MAPPINGS, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Failed to open IndexedDB"));
  });
}

export async function getActiveThemeMapping(): Promise<ThemeMapping> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.THEME_MAPPINGS, "readonly");
    const store = tx.objectStore(STORES.THEME_MAPPINGS);
    const req = store.get(ACTIVE_KEY);

    req.onsuccess = () => {
      if (req.result?.mapping) {
        resolve(normalizeThemeMapping(req.result.mapping));
      } else {
        resolve(normalizeThemeMapping(DEFAULT_THEME_MAPPING));
      }
    };

    req.onerror = () =>
      reject(req.error || new Error("Failed to get active ThemeMapping"));
    tx.oncomplete = () => db.close();
  });
}

export async function saveActiveThemeMapping(
  input: ThemeMappingPresetInput | ThemeMapping,
): Promise<ThemeMapping> {
  const normalized = normalizeThemeMapping({
    ...input,
    updatedAt: Date.now(),
  });
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.THEME_MAPPINGS, "readwrite");
    const store = tx.objectStore(STORES.THEME_MAPPINGS);
    const req = store.put({ id: ACTIVE_KEY, mapping: normalized });

    req.onsuccess = () => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent(THEME_MAPPING_UPDATED_EVENT, { detail: normalized }),
        );
      }
      resolve(normalized);
    };

    req.onerror = () =>
      reject(req.error || new Error("Failed to save active ThemeMapping"));
    tx.oncomplete = () => db.close();
  });
}

export async function clearThemeMapping(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.THEME_MAPPINGS, "readwrite");
    const store = tx.objectStore(STORES.THEME_MAPPINGS);
    const req = store.delete(ACTIVE_KEY);

    req.onsuccess = () => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent(THEME_MAPPING_UPDATED_EVENT, {
            detail: normalizeThemeMapping(DEFAULT_THEME_MAPPING),
          }),
        );
      }
      resolve();
    };

    req.onerror = () =>
      reject(req.error || new Error("Failed to clear ThemeMapping"));
    tx.oncomplete = () => db.close();
  });
}
