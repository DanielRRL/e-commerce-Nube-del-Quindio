"use client";

import { useEffect } from "react";
import { useCartStore } from "@/stores/cart";

export function CartHydrator() {
  useEffect(() => {
    let active = true;
    const markHydrated = () => {
      if (active) useCartStore.getState().setHydrated(true);
    };
    const unsubscribe = useCartStore.persist.onFinishHydration(markHydrated);

    if (useCartStore.persist.hasHydrated()) {
      markHydrated();
    } else {
      void useCartStore.persist.rehydrate();
    }

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return null;
}
