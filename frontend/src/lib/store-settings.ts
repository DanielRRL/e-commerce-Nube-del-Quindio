import { cache } from "react";
import { getStore } from "./api";
import { FALLBACK_STORE } from "./store";
import type { StoreSettings } from "@/types/api";

export const loadStoreSettings = cache(async (): Promise<StoreSettings> => {
  try {
    const settings = await getStore();
    return { ...FALLBACK_STORE, ...settings };
  } catch {
    return FALLBACK_STORE;
  }
});
