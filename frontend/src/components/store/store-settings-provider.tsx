"use client";

import { createContext, useContext, type ReactNode } from "react";
import { FALLBACK_STORE } from "@/lib/store";
import type { StoreSettings } from "@/types/api";

const StoreSettingsContext = createContext<StoreSettings>(FALLBACK_STORE);

export function StoreSettingsProvider({
  settings,
  children,
}: {
  settings: StoreSettings;
  children: ReactNode;
}) {
  return (
    <StoreSettingsContext.Provider value={settings}>
      {children}
    </StoreSettingsContext.Provider>
  );
}

export function useStoreSettings() {
  return useContext(StoreSettingsContext);
}
