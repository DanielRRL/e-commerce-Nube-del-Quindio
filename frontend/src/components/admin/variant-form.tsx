"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle, Save, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import {
  adminArchiveVariant,
  adminCreateVariant,
  adminUpdateVariant,
} from "@/lib/admin-api";
import type { Variant } from "@/types/api";

const inputClass =
  "h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo";
const labelClass = "mb-1 block text-[11px] font-bold text-bosque";

function toNumberOrNull(value: string) {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function VariantForm({
  productId,
  variant,
  onClose,
}: {
  productId: string;
  variant?: Variant;
  onClose: () => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    sku: variant?.sku ?? "",
    name: variant?.name ?? "",
    sizeLabel: variant?.size_label ?? "",
    configuration: variant?.configuration ?? "",
    width: variant?.width_cm?.toString() ?? "",
    length: variant?.length_cm?.toString() ?? "",
    height: variant?.height_cm?.toString() ?? "",
    price: variant?.price_cop?.toString() ?? "",
    compare: variant?.compare_at_price_cop?.toString() ?? "",
    stock: variant?.stock_quantity?.toString() ?? "0",
    lowStock: variant?.low_stock_threshold?.toString() ?? "2",
    trackStock: variant?.track_stock ?? true,
    shippingClass: variant?.shipping_class ?? "standard",
    requiresAssembly: variant?.requires_assembly ?? false,
    packageCount: variant?.package_count?.toString() ?? "1",
    active: variant?.active ?? true,
    sortOrder: variant?.sort_order?.toString() ?? "0",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);

  function update<K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const payload = {
        sku: form.sku.trim(),
        name: form.name.trim(),
        size_label: form.sizeLabel.trim(),
        configuration: form.configuration.trim(),
        color: "",
        finish: "",
        width_cm: toNumberOrNull(form.width),
        length_cm: toNumberOrNull(form.length),
        height_cm: toNumberOrNull(form.height),
        price_cop: Number(form.price || 0),
        compare_at_price_cop: toNumberOrNull(form.compare),
        stock_quantity: variant ? 0 : Number(form.stock || 0),
        low_stock_threshold: Number(form.lowStock || 0),
        track_stock: form.trackStock,
        shipping_class: form.shippingClass,
        requires_assembly: form.requiresAssembly,
        package_count: Number(form.packageCount || 1),
        weight_kg: null,
        specs: [],
        active: form.active,
        sort_order: Number(form.sortOrder || 0),
      };

      if (variant) {
        await adminUpdateVariant(variant.id, payload);
      } else {
        await adminCreateVariant(productId, payload);
      }
      router.refresh();
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "No pudimos guardar la variante.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleArchive() {
    if (!variant) return;
    setLoading(true);
    setError(null);
    try {
      await adminArchiveVariant(variant.id);
      setArchiveOpen(false);
      router.refresh();
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "No pudimos archivar la variante.",
      );
      setArchiveOpen(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-card border border-salvia/50 bg-papel p-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-xl text-bosque">
          {variant ? "Editar variante" : "Nueva variante"}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-bold text-tinta-suave underline"
        >
          Cerrar
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="variant-sku" className={labelClass}>
            SKU *
          </label>
          <input
            id="variant-sku"
            value={form.sku}
            onChange={(event) => update("sku", event.target.value)}
            required
            className={inputClass}
            placeholder="COL-ORT-140"
          />
        </div>
        <div>
          <label htmlFor="variant-name" className={labelClass}>
            Nombre *
          </label>
          <input
            id="variant-name"
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
            required
            className={inputClass}
            placeholder="Doble 140 × 190 cm"
          />
        </div>
        <div>
          <label htmlFor="variant-size" className={labelClass}>
            Medida (etiqueta)
          </label>
          <input
            id="variant-size"
            value={form.sizeLabel}
            onChange={(event) => update("sizeLabel", event.target.value)}
            className={inputClass}
            placeholder="Doble"
          />
        </div>
        <div>
          <label htmlFor="variant-price" className={labelClass}>
            Precio COP *
          </label>
          <input
            id="variant-price"
            type="number"
            inputMode="numeric"
            value={form.price}
            onChange={(event) => update("price", event.target.value)}
            required
            className={inputClass}
            placeholder="1450000"
          />
        </div>
        <div>
          <label htmlFor="variant-compare" className={labelClass}>
            Precio antes (opcional)
          </label>
          <input
            id="variant-compare"
            type="number"
            inputMode="numeric"
            value={form.compare}
            onChange={(event) => update("compare", event.target.value)}
            className={inputClass}
            placeholder="1650000"
          />
        </div>
        <div>
          <label htmlFor="variant-config" className={labelClass}>
            Configuración
          </label>
          <input
            id="variant-config"
            value={form.configuration}
            onChange={(event) => update("configuration", event.target.value)}
            className={inputClass}
            placeholder="Entera, dividida…"
          />
        </div>
        <div>
          <label htmlFor="variant-width" className={labelClass}>
            Ancho (cm)
          </label>
          <input
            id="variant-width"
            type="number"
            inputMode="numeric"
            value={form.width}
            onChange={(event) => update("width", event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="variant-length" className={labelClass}>
            Largo (cm)
          </label>
          <input
            id="variant-length"
            type="number"
            inputMode="numeric"
            value={form.length}
            onChange={(event) => update("length", event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="variant-height" className={labelClass}>
            Alto (cm)
          </label>
          <input
            id="variant-height"
            type="number"
            inputMode="numeric"
            value={form.height}
            onChange={(event) => update("height", event.target.value)}
            className={inputClass}
          />
        </div>
        {!variant ? (
          <div>
            <label htmlFor="variant-stock" className={labelClass}>
              Stock inicial
            </label>
            <input
              id="variant-stock"
              type="number"
              inputMode="numeric"
              value={form.stock}
              onChange={(event) => update("stock", event.target.value)}
              className={inputClass}
            />
          </div>
        ) : (
          <div>
            <span className={labelClass}>Stock actual</span>
            <p className="flex h-10 items-center rounded-lg bg-arena/50 px-3 text-sm font-bold text-bosque">
              {variant.stock_quantity} unidades
            </p>
            <p className="mt-1 text-[10px] text-tinta-suave">
              Se ajusta desde Inventario para registrar movimiento.
            </p>
          </div>
        )}
        <div>
          <label htmlFor="variant-low-stock" className={labelClass}>
            Umbral stock bajo
          </label>
          <input
            id="variant-low-stock"
            type="number"
            inputMode="numeric"
            value={form.lowStock}
            onChange={(event) => update("lowStock", event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="variant-shipping" className={labelClass}>
            Tipo de envío
          </label>
          <select
            id="variant-shipping"
            value={form.shippingClass}
            onChange={(event) =>
              update(
                "shippingClass",
                event.target.value as typeof form.shippingClass,
              )
            }
            className={inputClass}
          >
            <option value="boxed">En caja</option>
            <option value="standard">Estándar</option>
            <option value="oversized">Voluminoso</option>
            <option value="split">Dividido</option>
          </select>
        </div>
        <div>
          <label htmlFor="variant-packages" className={labelClass}>
            N.º de paquetes
          </label>
          <input
            id="variant-packages"
            type="number"
            inputMode="numeric"
            value={form.packageCount}
            onChange={(event) => update("packageCount", event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="variant-order" className={labelClass}>
            Orden
          </label>
          <input
            id="variant-order"
            type="number"
            inputMode="numeric"
            value={form.sortOrder}
            onChange={(event) => update("sortOrder", event.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-4 text-xs font-semibold text-bosque">
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.trackStock}
            onChange={(event) => update("trackStock", event.target.checked)}
            className="size-4 accent-ladrillo"
          />
          Controlar stock
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.requiresAssembly}
            onChange={(event) =>
              update("requiresAssembly", event.target.checked)
            }
            className="size-4 accent-ladrillo"
          />
          Requiere armado
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(event) => update("active", event.target.checked)}
            className="size-4 accent-ladrillo"
          />
          Activa
        </label>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-3 rounded-lg bg-error/5 p-2.5 text-xs font-semibold text-error"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm" disabled={loading}>
          {loading ? (
            <>
              <LoaderCircle className="size-4 animate-spin" />
              Guardando…
            </>
          ) : (
            <>
              <Save className="size-4" />
              Guardar variante
            </>
          )}
        </Button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-9 rounded-lg px-3 text-xs font-bold text-tinta-suave hover:bg-arena"
        >
          Cancelar
        </button>
        {variant ? (
          <button
            type="button"
            onClick={() => setArchiveOpen(true)}
            className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-error hover:bg-error/5"
          >
            <Trash2 className="size-3.5" />
            Archivar variante
          </button>
        ) : null}
      </div>

      <ConfirmDialog
        open={archiveOpen}
        title="Archivar variante"
        description="La variante dejará de mostrarse en la tienda. No se borra si tiene pedidos históricos."
        confirmLabel="Archivar"
        danger
        pending={loading}
        onConfirm={handleArchive}
        onCancel={() => setArchiveOpen(false)}
      />
    </form>
  );
}
