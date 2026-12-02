"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { cartCount, useCartStore } from "@/stores/cart";

export function CartButton() {
  const count = useCartStore((state) => cartCount(state.items));

  return (
    <Link
      href="/carrito"
      aria-label={`Carrito, ${count} productos`}
      className="relative inline-flex size-11 items-center justify-center rounded-full text-bosque transition-colors hover:bg-arena focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo focus-visible:ring-offset-2 focus-visible:ring-offset-crema"
    >
      <ShoppingBag className="size-5" strokeWidth={1.8} />
      {count > 0 ? (
        <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-ladrillo text-[10px] font-bold text-crema">
          {count > 9 ? "9+" : count}
        </span>
      ) : null}
    </Link>
  );
}
