"use client";

import React from "react";
import { BuilderWizard } from "./builder/BuilderWizard";
import { useModalAiSiteBuilder } from "./useModalAiSiteBuilder";

export default function SitebilderPage() {
  const builder = useModalAiSiteBuilder();
  return <BuilderWizard builder={builder} />;
}