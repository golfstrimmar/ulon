"use server";

import fs from "node:fs/promises";
import path from "node:path";
import {
  getFontExtension,
  parseFontMetadataFromFileName,
} from "@/app/plaza/components/PreviewArea/models/fontFaceUtils";

export interface PublicFontFile {
  fileName: string;
  url: string;
  fontFamily: string;
  fontWeight: string;
  fontStyle: "normal" | "italic";
  format: string;
}

export async function listPublicFontsAction(): Promise<PublicFontFile[]> {
  try {
    const fontsDir = path.join(process.cwd(), "public", "fonts");
    const entries = await fs.readdir(fontsDir, { withFileTypes: true });
    const result: PublicFontFile[] = [];

    for (const entry of entries) {
      if (!entry.isFile()) continue;
      if (!getFontExtension(entry.name)) continue;

      const meta = parseFontMetadataFromFileName(entry.name);
      result.push({
        fileName: entry.name,
        url: `/fonts/${encodeURIComponent(entry.name)}`,
        fontFamily: meta.fontFamily,
        fontWeight: meta.fontWeight,
        fontStyle: meta.fontStyle,
        format: meta.format,
      });
    }

    return result.sort((a, b) => a.fontFamily.localeCompare(b.fontFamily));
  } catch {
    return [];
  }
}
