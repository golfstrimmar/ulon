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
const DB_VERSION = 2;

export const STORES = {
  THEME_MAPPINGS: "theme_mappings",
  CUSTOM_THEMES: "custom_themes",
} as const;

export const CUSTOM_THEMES_UPDATED_EVENT = "ulon-custom-themes-updated";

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
      if (!db.objectStoreNames.contains(STORES.CUSTOM_THEMES)) {
        db.createObjectStore(STORES.CUSTOM_THEMES, { keyPath: "id" });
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

export async function listCustomThemes(): Promise<ThemeMapping[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CUSTOM_THEMES, "readonly");
    const store = tx.objectStore(STORES.CUSTOM_THEMES);
    const req = store.getAll();

    req.onsuccess = () => {
      const items = Array.isArray(req.result) ? req.result : [];
      const normalized = items
        .map((item) => normalizeThemeMapping(item))
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      resolve(normalized);
    };

    req.onerror = () =>
      reject(req.error || new Error("Failed to list custom themes"));
    tx.oncomplete = () => db.close();
  });
}

export async function saveCustomTheme(
  input: ThemeMappingPresetInput | ThemeMapping,
): Promise<ThemeMapping> {
  const normalized = normalizeThemeMapping({
    ...input,
    updatedAt: Date.now(),
  });
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CUSTOM_THEMES, "readwrite");
    const store = tx.objectStore(STORES.CUSTOM_THEMES);
    const req = store.put(normalized);

    req.onsuccess = () => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent(CUSTOM_THEMES_UPDATED_EVENT, { detail: normalized }),
        );
      }
      resolve(normalized);
    };

    req.onerror = () =>
      reject(req.error || new Error("Failed to save custom theme"));
    tx.oncomplete = () => db.close();
  });
}

export async function deleteCustomTheme(id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CUSTOM_THEMES, "readwrite");
    const store = tx.objectStore(STORES.CUSTOM_THEMES);
    const req = store.delete(id);

    req.onsuccess = () => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent(CUSTOM_THEMES_UPDATED_EVENT));
      }
      resolve();
    };

    req.onerror = () =>
      reject(req.error || new Error("Failed to delete custom theme"));
    tx.oncomplete = () => db.close();
  });
}
