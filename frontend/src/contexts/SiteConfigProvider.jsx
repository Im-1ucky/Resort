"use client";

import { createContext, useContext, useState } from "react";
import { apiFetch } from "@/services/api";

const SiteConfigContext = createContext({
  resortName: "The Estate",
  updateResortName: async () => {},
});

export function SiteConfigProvider({ initialConfig, children }) {
  const [resortName, setResortName] = useState(
    initialConfig?.resortName || "The Estate"
  );

  const updateResortName = async (newName) => {
    const data = await apiFetch("/settings", {
      method: "PATCH",
      body: JSON.stringify({ resortName: newName }),
    });

    if (data?.settings?.resortName) {
      setResortName(data.settings.resortName);
    }

    return data.settings;
  };

  return (
    <SiteConfigContext.Provider value={{ resortName, updateResortName }}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export const useSiteConfig = () => useContext(SiteConfigContext);
