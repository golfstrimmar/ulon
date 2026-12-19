import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import {
  ALLOWED_FONT_EXTENSIONS,
  buildFontFaceRule,
  getFontExtension,
  parseFontMetadataFromFileName,
  sanitizeFontFileName,
} from "@/app/plaza/components/PreviewArea/models/fontFaceUtils";

const MAX_FONT_FILE_BYTES = 20 * 1024 * 1024; // 20 MB

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const customFamily = formData.get("fontFamily");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No font file provided" },
        { status: 400 },
      );
    }

    const ext = getFontExtension(file.name);
    if (!ext) {
      return NextResponse.json(
        {
          error: `Unsupported font format. Allowed: ${ALLOWED_FONT_EXTENSIONS.join(", ")}`,
        },
        { status: 400 },
      );
    }

    if (file.size === 0 || file.size > MAX_FONT_FILE_BYTES) {
      return NextResponse.json(
        { error: "Font file size must be between 1 byte and 20 MB" },
        { status: 400 },
      );
    }

    const safeFileName = sanitizeFontFileName(file.name);
    const fontsDir = path.join(process.cwd(), "public", "fonts");
    await mkdir(fontsDir, { recursive: true });

    const targetPath = path.join(fontsDir, safeFileName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(targetPath, buffer);

    const url = `/fonts/${safeFileName}`;
    const metadata = parseFontMetadataFromFileName(
      safeFileName,
      typeof customFamily === "string" ? customFamily : undefined,
    );
    const fontFaceRule = buildFontFaceRule({
      fontFamily: metadata.fontFamily,
      url,
      format: metadata.format,
      fontWeight: metadata.fontWeight,
      fontStyle: metadata.fontStyle,
    });

    return NextResponse.json({
      url,
      fileName: safeFileName,
      fontFamily: metadata.fontFamily,
      fontWeight: metadata.fontWeight,
      fontStyle: metadata.fontStyle,
      format: metadata.format,
      fontFaceRule,
    });
  } catch (err) {
    console.error("[api/fonts] Failed to save font file:", err);
    return NextResponse.json(
      { error: "Failed to save font file" },
      { status: 500 },
    );
  }
}
