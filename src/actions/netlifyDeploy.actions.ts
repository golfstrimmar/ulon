"use server";

const NETLIFY_API = "https://api.netlify.com/api/v1";

export interface NetlifyDeployResult {
  success: boolean;
  deployId?: string;
  state?: string;
  url?: string;
  deployUrl?: string;
  adminUrl?: string;
  error?: string;
}

export interface NetlifyDeployStatusResult {
  success: boolean;
  deployId?: string;
  state?: string;
  url?: string;
  deployUrl?: string;
  errorMessage?: string | null;
  error?: string;
}

function getNetlifyConfig(): { token: string; siteId: string } | null {
  const token = process.env.NETLIFY_AUTH_TOKEN?.replace(
    /^["']|["']$/g,
    "",
  ).trim();
  const siteId = process.env.NETLIFY_SITE_ID?.replace(
    /^["']|["']$/g,
    "",
  ).trim();
  if (!token || !siteId) return null;
  return { token, siteId };
}

/**
 * 🔹 Server Action: Отправляет ZIP-архив бандла на Netlify (деплой / передеплой)
 */
export async function deployToNetlifyAction(
  formData: FormData,
): Promise<NetlifyDeployResult> {
  const config = getNetlifyConfig();
  if (!config) {
    return {
      success: false,
      error: "Missing NETLIFY_AUTH_TOKEN or NETLIFY_SITE_ID in .env.local",
    };
  }

  try {
    const file = formData.get("file");
    if (!(file instanceof Blob) || file.size === 0) {
      return { success: false, error: "Empty ZIP archive provided" };
    }

    const rawTitle = formData.get("title");
    const title =
      typeof rawTitle === "string" && rawTitle.trim()
        ? rawTitle.trim()
        : `Plaza deploy ${new Date().toISOString()}`;

    const zipBuffer = await file.arrayBuffer();

    const targetUrl = new URL(`${NETLIFY_API}/sites/${config.siteId}/deploys`);
    targetUrl.searchParams.set("title", title);

    const res = await fetch(targetUrl.toString(), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/zip",
      },
      body: zipBuffer,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        success: false,
        error:
          data?.message || data?.error || `Netlify API error (${res.status})`,
      };
    }

    return {
      success: true,
      deployId: data.id,
      state: data.state,
      url: data.ssl_url || data.url,
      deployUrl: data.deploy_ssl_url || data.deploy_url,
      adminUrl: data.admin_url,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to deploy to Netlify",
    };
  }
}

/**
 * 🔹 Server Action: Проверка статуса публикации деплоя на Netlify
 */
export async function getNetlifyDeployStatusAction(
  deployId: string,
): Promise<NetlifyDeployStatusResult> {
  const config = getNetlifyConfig();
  if (!config) {
    return {
      success: false,
      error: "Missing NETLIFY_AUTH_TOKEN or NETLIFY_SITE_ID",
    };
  }

  if (!deployId?.trim()) {
    return { success: false, error: "deployId is required" };
  }

  try {
    const res = await fetch(
      `${NETLIFY_API}/deploys/${encodeURIComponent(deployId.trim())}`,
      {
        headers: {
          Authorization: `Bearer ${config.token}`,
        },
        cache: "no-store",
      },
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        success: false,
        error: data?.message || `Netlify status error (${res.status})`,
      };
    }

    return {
      success: true,
      deployId: data.id,
      state: data.state,
      url: data.ssl_url || data.url,
      deployUrl: data.deploy_ssl_url || data.deploy_url,
      errorMessage: data.error_message || null,
    };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to check Netlify status",
    };
  }
}
