"use client";

import Link from "next/link";
import {
  ArrowRight,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import { EmptyState } from "@/components/store/empty-state";
import { QuantityStepper } from "@/components/store/quantity-stepper";
import { ButtonLink } from "@/components/ui/button";
import { formatCOP } from "@/lib/money";
import { whatsappLink } from "@/lib/whatsapp";
import { useStoreSettings } from "@/components/store/store-settings-provider";
import { cartCount, cartSubtotal, useCartStore } from "@/stores/cart";

export function CartView() {
  const items = useCartStore((state) => state.items);
  const isHydrated = useCartStore((state) => state.isHydrated);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const clear = useCartStore((state) => state.clear);
  const store = useStoreSettings();

  if (!isHydrated) {
    return (
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="flex gap-4 rounded-card border border-borde bg-papel p-4"
            >
              <div className="size-24 animate-pulse rounded-xl bg-arena" />
              <div className="flex-1 space-y-2">
                <div className="h-5 w-2/3 animate-pulse rounded bg-arena" />
                <div className="h-4 w-1/3 animate-pulse rounded bg-arena/80" />
                <div className="h-10 w-40 animate-pulse rounded bg-arena/70" />
              </div>
            </div>
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-card bg-arena/60" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag className="size-7" />}
        title="Tu carrito está esperando."
        description="Todavía no has agregado nada. Mira los colchones y combos o escríbenos para armar tu descanso con calma."
        action={{ href: "/productos", label: "Ver productos" }}
        secondary={
          <Link
            href={whatsappLink(
              "Hola, quiero asesoría para elegir mi colchón.",
              store.whatsapp_number,
            )}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-ladrillo underline"
          >
            <MessageCircle className="size-4" />
            Preguntar por WhatsApp
          </Link>
        }
      />
    );
  }

  const count = cartCount(items);
  const subtotal = cartSubtotal(items);

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div>
        <div className="flex items-end justify-between gap-3 border-b border-borde pb-3">
          <p className="text-sm text-tinta-suave">
            <span className="font-bold text-bosque">{count}</span>{" "}
            {count === 1 ? "producto" : "productos"} en tu pedido
          </p>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("¿Vaciar el carrito?")) clear();
            }}
            className="text-xs font-bold text-tinta-suave underline decoration-ladrillo underline-offset-4 hover:text-ladrillo"
          >
            Vaciar carrito
          </button>
        </div>

        <div>
          {items.map((item) => (
            <article
              key={item.variantId}
              className="flex gap-3 border-b border-borde py-5 sm:gap-5"
            >
              <Link
                href={`/producto/${item.productSlug}`}
                className="relative size-24 shrink-0 overflow-hidden rounded-xl border border-borde bg-arena sm:size-28"
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="size-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <img
                    src="/images/placeholders/product-placeholder.svg"
                    alt={item.productName}
                    className="size-full object-cover"
                    loading="lazy"
                  />
                )}
              </Link>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/producto/${item.productSlug}`}
                      className="font-display text-lg leading-tight text-bosque hover:text-ladrillo sm:text-xl"
                    >
                      {item.productName}
                    </Link>
                    <p className="mt-1 text-xs text-tinta-suave">
                      {item.variantName}
                    </p>
                    {item.isBundle ? (
                      <span className="mt-2 inline-flex rounded-full bg-bosque px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-crema">
                        Combo
                      </span>
                    ) : null}
                    <p className="price-tabular mt-2 text-xs text-tinta-suave">
                      {formatCOP(item.priceCop)} c/u
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.variantId)}
                    aria-label={`Eliminar ${item.productName} del carrito`}
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-tinta-suave transition-colors hover:bg-arena hover:text-error"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <QuantityStepper
                    value={item.quantity}
                    onChange={(quantity) =>
                      setQuantity(item.variantId, quantity)
                    }
                    min={1}
                    max={10}
                    label={`Cantidad de ${item.productName}`}
                  />
                  <p className="price-tabular text-xl font-extrabold tracking-[-0.02em] text-ladrillo">
                    {formatCOP(item.priceCop * item.quantity)}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-tinta-suave">
          <span className="inline-flex items-center gap-1.5">
            <Truck className="size-4 text-ladrillo" />
            Entrega local en Armenia y municipios cercanos
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-4 text-ladrillo" />
            Precios y stock se confirman al crear el pedido
          </span>
        </div>
      </div>

      <aside className="rounded-card border border-borde bg-papel p-5 shadow-warm lg:sticky lg:top-32">
        <h2 className="font-display text-2xl text-bosque">Resumen</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-tinta-suave">Subtotal</dt>
            <dd className="price-tabular font-bold text-bosque">
              {formatCOP(subtotal)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-tinta-suave">Envío</dt>
            <dd className="text-right text-xs font-semibold text-tinta-suave">
              Se calcula en el checkout
            </dd>
          </div>
        </dl>

        <div className="mt-4 border-t border-borde pt-4">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-display text-xl text-bosque">
              Total parcial
            </span>
            <span className="price-tabular text-2xl font-extrabold tracking-[-0.02em] text-ladrillo">
              {formatCOP(subtotal)}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-tinta-suave">
            El total final incluye el envío de tu municipio y se muestra antes
            de crear el pedido.
          </p>
        </div>

        <ButtonLink
          href="/checkout"
          size="lg"
          className="mt-5 w-full justify-between"
        >
          Continuar al checkout
          <ArrowRight className="size-4" />
        </ButtonLink>
        <Link
          href="/productos"
          className="mt-3 flex min-h-10 items-center justify-center text-sm font-bold text-bosque underline decoration-ladrillo decoration-2 underline-offset-4 hover:text-ladrillo"
        >
          Seguir comprando
        </Link>

        <Link
          href={whatsappLink(
            "Hola, tengo una duda sobre mi carrito en Nube Quindío.",
            store.whatsapp_number,
          )}
          target="_blank"
          rel="noreferrer"
          className="mt-2 flex min-h-10 items-center justify-center gap-2 text-sm font-bold text-ladrillo"
        >
          <MessageCircle className="size-4" />
          Preguntar por WhatsApp
        </Link>

        <div className="mt-5 rounded-lg bg-arena/45 p-3 text-xs leading-relaxed text-tinta-suave">
          <p className="font-bold text-bosque">Compra sin cuenta</p>
          <p className="mt-1">
            El pedido queda pendiente hasta que confirmemos disponibilidad,
            pago y entrega.
          </p>
        </div>
      </aside>
    </div>
  );
}
