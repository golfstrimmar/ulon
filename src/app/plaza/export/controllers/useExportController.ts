import { useState, useCallback, useEffect } from "react";
import { buildProductionBundle } from "../models/productionBuilder";
import type { TabId, ProductionBundle } from "../models/types";
import { TABS } from "../lib/constants";
import {
  downloadFile,
  downloadZip,
  downloadReactZip,
  buildProductionZipBlob,
} from "../lib/downloadUtils";
import { generateReactProjectAction } from "@/actions/reactGenerator.actions";
import {
  deployToNetlifyAction,
  getNetlifyDeployStatusAction,
} from "@/actions/netlifyDeploy.actions";

export type ReactExportStatus =
  | "idle"
  | "analyzing"
  | "generating"
  | "packing"
  | "done"
  | "error";

export type NetlifyDeployStatus =
  | "idle"
  | "packing"
  | "uploading"
  | "processing"
  | "done"
  | "error";

const SITE_URL_STORAGE_KEY = "plaza_export_site_url";

export function useExportController() {
  const [activeTab, setActiveTab] = useState<TabId>("preview");
  const [bundle, setBundle] = useState<ProductionBundle | null>(null);
  const [isBuilding, setIsBuilding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [siteUrl, setSiteUrlState] = useState<string>("");

  // React AI export state
  const [reactStatus, setReactStatus] = useState<ReactExportStatus>("idle");
  const [reactError, setReactError] = useState<string | null>(null);

  // Netlify deploy state
  const [netlifyStatus, setNetlifyStatus] =
    useState<NetlifyDeployStatus>("idle");
  const [netlifyUrl, setNetlifyUrl] = useState<string | null>(null);
  const [netlifyError, setNetlifyError] = useState<string | null>(null);

  const setSiteUrl = useCallback((value: string) => {
    setSiteUrlState(value);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(SITE_URL_STORAGE_KEY, value);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const runBuild = useCallback(
    async (overrideSiteUrl?: string) => {
      setIsBuilding(true);
      setError(null);
      const rawUrl = (overrideSiteUrl ?? siteUrl).trim();
      try {
        const result = await buildProductionBundle(
          rawUrl ? { seo: { canonicalUrl: rawUrl } } : undefined,
        );
        setBundle(result);
      } catch (e) {
        setError(String(e));
      } finally {
        setIsBuilding(false);
      }
    },
    [siteUrl],
  );

  useEffect(() => {
    let initialUrl = "";
    if (typeof window !== "undefined") {
      try {
        initialUrl = window.localStorage.getItem(SITE_URL_STORAGE_KEY) || "";
      } catch {
        initialUrl = "";
      }
      if (initialUrl) {
        setSiteUrlState(initialUrl);
      }
    }
    void runBuild(initialUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleBuild = useCallback(() => {
    void runBuild();
  }, [runBuild]);

  const getContent = useCallback(
    (tab: TabId): string => {
      if (!bundle) return "";
      if (tab === "html") return bundle.html;
      if (tab === "css") return bundle.css;
      if (tab === "js") return bundle.js;
      return "";
    },
    [bundle],
  );

  const activeTabMeta = TABS.find((t) => t.id === activeTab);

  const handleDownloadActiveTab = useCallback(() => {
    if (!activeTabMeta?.filename || activeTab === "preview") return;
    downloadFile(activeTabMeta.filename, getContent(activeTab));
  }, [activeTabMeta, activeTab, getContent]);

  const handleDownloadZip = useCallback(async () => {
    if (!bundle) return;
    await downloadZip(bundle);
  }, [bundle]);

  const handleDownloadFile = useCallback(
    (filename: string, content: string) => {
      downloadFile(filename, content);
    },
    [],
  );

  // ─── React AI Export ───────────────────────────────────────────────

  const handleReactExport = useCallback(async () => {
    if (!bundle) return;
    setReactError(null);
    setReactStatus("analyzing");

    try {
      setReactStatus("generating");
      const result = await generateReactProjectAction({
        html: bundle.html,
        js: bundle.js,
        css: bundle.css,
      });

      if (!result.success || !result.appCode) {
        setReactStatus("error");
        setReactError(result.error || "AI did not return valid React code");
        return;
      }

      setReactStatus("packing");
      await downloadReactZip({
        appCode: result.appCode,
        components: result.components || [],
        bundle,
        canonicalUrl: siteUrl.trim() || undefined,
      });

      setReactStatus("done");
      setTimeout(() => setReactStatus("idle"), 3000);
    } catch (e) {
      setReactStatus("error");
      setReactError(String(e));
    }
  }, [bundle, siteUrl]);

  // ─── Netlify CI/CD Deploy ──────────────────────────────────────────

  const handleNetlifyDeploy = useCallback(async () => {
    if (!bundle) return;
    setNetlifyError(null);
    setNetlifyStatus("packing");

    try {
      const zipBlob = await buildProductionZipBlob(bundle);

      setNetlifyStatus("uploading");
      const formData = new FormData();
      formData.append("file", zipBlob, "production-build.zip");
      formData.append("title", `Plaza deploy (${new Date().toLocaleString()})`);

      const deployRes = await deployToNetlifyAction(formData);
      if (!deployRes.success || !deployRes.deployId) {
        setNetlifyStatus("error");
        setNetlifyError(deployRes.error || "Failed to start Netlify deploy");
        return;
      }

      const initialLiveUrl = deployRes.url || null;
      if (initialLiveUrl) {
        setNetlifyUrl(initialLiveUrl);
      }

      if (deployRes.state === "ready") {
        if (initialLiveUrl && !siteUrl.trim()) {
          setSiteUrl(initialLiveUrl);
          void runBuild(initialLiveUrl);
        }
        setNetlifyStatus("done");
        setTimeout(() => setNetlifyStatus("idle"), 3000);
        return;
      }

      setNetlifyStatus("processing");
      for (let attempt = 0; attempt < 30; attempt++) {
        await new Promise((r) => setTimeout(r, 1500));
        const statusRes = await getNetlifyDeployStatusAction(
          deployRes.deployId,
        );

        if (!statusRes.success) {
          setNetlifyStatus("error");
          setNetlifyError(statusRes.error || "Failed to check deploy status");
          return;
        }

        const liveUrl = statusRes.url || initialLiveUrl;
        if (liveUrl) {
          setNetlifyUrl(liveUrl);
        }

        if (statusRes.state === "ready") {
          if (liveUrl && !siteUrl.trim()) {
            setSiteUrl(liveUrl);
            void runBuild(liveUrl);
          }
          setNetlifyStatus("done");
          setTimeout(() => setNetlifyStatus("idle"), 3000);
          return;
        }

        if (statusRes.state === "error") {
          setNetlifyStatus("error");
          setNetlifyError(
            statusRes.errorMessage || "Netlify reported a deploy error",
          );
          return;
        }
      }

      setNetlifyStatus("done");
      setTimeout(() => setNetlifyStatus("idle"), 3000);
    } catch (e) {
      setNetlifyStatus("error");
      setNetlifyError(String(e));
    }
  }, [bundle, siteUrl, setSiteUrl, runBuild]);

  return {
    activeTab,
    setActiveTab,
    bundle,
    isBuilding,
    error,
    siteUrl,
    setSiteUrl,
    handleBuild,
    getContent,
    activeTabMeta,
    handleDownloadActiveTab,
    handleDownloadZip,
    handleDownloadFile,
    reactStatus,
    reactError,
    handleReactExport,
    netlifyStatus,
    netlifyUrl,
    netlifyError,
    handleNetlifyDeploy,
  };
}