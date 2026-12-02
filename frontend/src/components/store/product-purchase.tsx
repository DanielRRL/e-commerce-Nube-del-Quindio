"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Check,
  ChevronRight,
  MessageCircle,
  PackageCheck,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { QuantityStepper } from "@/components/store/quantity-stepper";
import { useStoreSettings } from "@/components/store/store-settings-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import { whatsappLink } from "@/lib/whatsapp";
import { useCartStore } from "@/stores/cart";
import type { Product, Variant } from "@/types/api";

const shippingLabels: Record<string, string> = {
  boxed: "Empaque protegido",
  standard: "Entrega estándar",
  oversized: "Producto voluminoso",
  split: "Entrega dividida",
};

function variantDetails(variant: Variant) {
  const dimensions = [variant.width_cm, variant.length_cm, variant.height_cm]
    .filter((value): value is number => typeof value === "number")
    .join(" × ");

  return [
    variant.configuration,
    variant.color,
    variant.finish,
    dimensions ? `${dimensions} cm` : "",
  ].filter(Boolean);
}

function variantSummary(variant: Variant) {
  const dimensions = [variant.width_cm, variant.length_cm]
    .filter((value): value is number => typeof value === "number")
    .join(" × ");

  return (
    [variant.configuration, dimensions ? `${dimensions} cm` : ""]
      .filter(Boolean)
      .join(" · ") || variant.sku
  );
}

export function ProductPurchase({
  product,
  siteUrl,
}: {
  product: Product;
  siteUrl: string;
}) {
  const variants = useMemo(
    () => (product.variants ?? []).filter((variant) => variant.active),
    [product.variants],
  );
  const initialVariant =
    variants.find((variant) => variant.available) ?? variants[0];
  const [selectedId, setSelectedId] = useState(initialVariant?.id ?? "");
  const selected = variants.find((variant) => variant.id === selectedId);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const addItem = useCartStore((state) => state.addItem);
  const store = useStoreSettings();

  useEffect(() => {
    if (!added) return;
    const timeout = window.setTimeout(() => setAdded(false), 2600);
    return () => window.clearTimeout(timeout);
  }, [added]);

  const available = Boolean(selected?.available);
  const maxQuantity = selected
    ? selected.track_stock
      ? Math.max(1, Math.min(selected.stock_quantity, 10))
      : 10
    : 1;
  const details = selected ? variantDetails(selected) : [];
  const savings =
    selected?.compare_at_price_cop && selected.compare_at_price_cop > selected.price_cop
      ? selected.compare_at_price_cop - selected.price_cop
      : 0;

  function handleAdd() {
    if (!selected || !available) return;
    addItem(
      {
        variantId: selected.id,
        productSlug: product.slug,
        productName: product.name,
        variantName: selected.name,
        priceCop: selected.price_cop,
        imageUrl: product.images?.[0]?.url_600,
        isBundle: product.is_bundle,
      },
      quantity,
    );
    setAdded(true);
  }

  function handleVariantChange(variant: Variant) {
    setSelectedId(variant.id);
    setQuantity(1);
    setAdded(false);
  }

  const whatsappMessage = [
    `Hola, quiero asesoría con ${product.name}`,
    selected ? `en ${selected.name}` : "",
    `— ${siteUrl}/producto/${product.slug}`,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="lg:sticky lg:top-32">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link
          href={`/categoria/${product.category.slug}`}
          className="rounded-full bg-arena px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-bosque hover:bg-borde"
        >
          {product.category.name}
        </Link>
        {product.is_bundle ? (
          <span className="rounded-full bg-bosque px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-crema">
            Combo
          </span>
        ) : null}
        {product.featured ? (
          <span className="rounded-full bg-mostaza px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-cafe">
            Destacado
          </span>
        ) : null}
      </div>

      <h1 className="font-display text-4xl leading-[0.98] tracking-[-0.03em] text-bosque sm:text-5xl">
        {product.name}
      </h1>
      {product.short_description ? (
        <p className="mt-3 text-base leading-relaxed text-tinta-suave">
          {product.short_description}
        </p>
      ) : null}

      <div className="mt-6 rounded-card border border-borde bg-papel p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
          <p className="price-tabular text-3xl font-extrabold leading-none tracking-[-0.02em] text-ladrillo sm:text-4xl">
            {selected ? formatCOP(selected.price_cop) : "Por confirmar"}
          </p>
          {selected?.compare_at_price_cop &&
          selected.compare_at_price_cop > selected.price_cop ? (
            <p className="price-tabular text-base text-tinta-suave line-through">
              {formatCOP(selected.compare_at_price_cop)}
            </p>
          ) : null}
          {savings > 0 ? (
            <span className="rounded-full bg-exito/10 px-2.5 py-1 text-xs font-bold text-exito">
              Ahorras {formatCOP(savings)}
            </span>
          ) : null}
        </div>
        <p className="mt-2 text-xs text-tinta-suave">
          Precio en pesos colombianos. El envío se calcula en el checkout según
          tu municipio.
        </p>

        {variants.length > 0 ? (
          <div className="mt-6">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-bosque">
                Elige tu medida
              </p>
              {details.length > 0 ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-tinta-suave">
                  <Ruler className="size-3.5" />
                  {details.join(" · ")}
                </span>
              ) : null}
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {variants.map((variant) => {
                const isSelected = variant.id === selectedId;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => handleVariantChange(variant)}
                    aria-pressed={isSelected}
                    className={cn(
                      "flex min-h-14 flex-col items-start justify-center rounded-lg border px-3.5 py-2.5 text-left transition-colors",
                      isSelected
                        ? "border-bosque bg-bosque text-crema"
                        : "border-borde bg-crema text-bosque hover:border-salvia hover:bg-arena/50",
                      !variant.available && "opacity-70",
                    )}
                  >
                    <span className="text-sm font-bold">
                      {variant.size_label || variant.name}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 flex w-full items-center justify-between gap-2 text-[11px]",
                        isSelected ? "text-arena" : "text-tinta-suave",
                      )}
                    >
                      <span className="truncate">{variantSummary(variant)}</span>
                      <span
                        className={cn(
                          "font-bold",
                          isSelected ? "text-crema" : "text-ladrillo",
                        )}
                      >
                        {formatCOP(variant.price_cop)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold",
              available
                ? "bg-exito/10 text-exito"
                : "bg-error/10 text-error",
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                available ? "bg-exito" : "bg-error",
              )}
            />
            {selected?.availability_label ?? "Por confirmar"}
          </span>
          {selected && selected.track_stock && selected.stock_quantity > 0 ? (
            <span className="text-xs text-tinta-suave">
              {selected.stock_quantity === 1
                ? "Queda 1 unidad"
                : `Quedan ${selected.stock_quantity} unidades`}
            </span>
          ) : null}
        </div>

        {available ? (
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <QuantityStepper
              value={quantity}
              onChange={setQuantity}
              max={maxQuantity}
            />
            <Button
              type="button"
              size="lg"
              onClick={handleAdd}
              className="flex-1"
            >
              {added ? (
                <>
                  <Check className="size-4" />
                  Agregado al carrito
                </>
              ) : (
                <>
                  <ShoppingBag className="size-4" />
                  Agregar al carrito
                </>
              )}
            </Button>
          </div>
        ) : (
          <div className="mt-5 rounded-lg border border-borde bg-arena/50 p-4">
            <p className="text-sm font-semibold text-bosque">
              Esta medida está agotada.
            </p>
            <p className="mt-1 text-xs leading-relaxed text-tinta-suave">
              Escríbenos y te avisamos cuando llegue o te proponemos una
              alternativa parecida.
            </p>
          </div>
        )}

        {added ? (
          <p className="mt-3 text-sm font-semibold text-exito" role="status">
            Listo.{" "}
            <Link href="/carrito" className="underline">
              Ver carrito
            </Link>{" "}
            o sigue mirando.
          </p>
        ) : null}

        <Link
          href={whatsappLink(whatsappMessage, store.whatsapp_number)}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-bosque/30 px-4 text-sm font-bold text-bosque transition-colors hover:bg-arena/60"
        >
          <MessageCircle className="size-4" />
          Preguntar por WhatsApp
        </Link>
      </div>

      <ul className="mt-5 grid gap-2.5 text-sm text-tinta-suave sm:grid-cols-2">
        <li className="flex items-center gap-2">
          <Truck className="size-4 shrink-0 text-ladrillo" />
          {shippingLabels[selected?.shipping_class ?? ""] ?? "Entrega local"}
        </li>
        <li className="flex items-center gap-2">
          <ShieldCheck className="size-4 shrink-0 text-ladrillo" />
          Garantía y respaldo
        </li>
        <li className="flex items-center gap-2">
          <PackageCheck className="size-4 shrink-0 text-ladrillo" />
          {selected?.requires_assembly ? "Requiere armado" : "Entrega coordinada"}
        </li>
        <li className="flex items-center gap-2">
          <BadgeCheck className="size-4 shrink-0 text-ladrillo" />
          Asesoría antes de comprar
        </li>
      </ul>

      <p className="mt-4 flex items-center gap-1 text-xs text-tinta-suave">
        <ChevronRight className="size-3.5 text-ladrillo" />
        ¿Dudas con la medida?{" "}
        <Link
          href="/guia-de-medidas"
          className="font-bold text-ladrillo underline"
        >
          Revisa la guía
        </Link>
      </p>
    </div>
  );
}
