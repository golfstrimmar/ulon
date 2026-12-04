import { NextResponse } from "next/server";

const ALLOWED_TOKEN_FILES = new Set([
  "colors.css",
  "typography.css",
  "null.css",
]);

const GITHUB_RAW_BASE =
  "https://raw.githubusercontent.com/golfstrimmar/ulon-design-tokens/main";

export async function GET(
  _req: Request,
  context: { params: Promise<{ file: string }> },
) {
  const { file } = await context.params;

  if (!ALLOWED_TOKEN_FILES.has(file)) {
    return NextResponse.json({ error: "Token file not found" }, { status: 404 });
  }

  try {
    const res = await fetch(`${GITHUB_RAW_BASE}/${file}`, {
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Upstream error: ${res.status}` },
        { status: 502 },
      );
    }

    const cssText = await res.text();

    return new NextResponse(cssText, {
      status: 200,
      headers: {
        "Content-Type": "text/css; charset=utf-8",
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    });
  } catch (err) {
    console.error(`[api/tokens/${file}] Failed to fetch design tokens:`, err);
    return NextResponse.json(
      { error: "Failed to load design tokens" },
      { status: 502 },
    );
  }
}
