"use client";

import { useEffect } from "react";
import { useCartStore } from "@/stores/cart";

export function CartHydrator() {
  useEffect(() => {
    void useCartStore.persist.rehydrate();
  }, []);

  return null;
}
