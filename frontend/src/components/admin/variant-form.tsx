"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import {
  adminArchiveVariant,
  adminCreateVariant,
  adminSetBundleComponents,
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

export type ComponentOption = {
  id: string;
  label: string;
  sku: string;
  stock: number;
};

type ComponentRow = {
  component_variant_id: string;
  quantity: number;
};

export function VariantForm({
  productId,
  variant,
  isBundle = false,
  initialComponents = [],
  componentOptions = [],
  onClose,
}: {
  productId: string;
  variant?: Variant;
  isBundle?: boolean;
  initialComponents?: ComponentRow[];
  componentOptions?: ComponentOption[];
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
  const [components, setComponents] =
    useState<ComponentRow[]>(initialComponents);
  const [newComponentId, setNewComponentId] = useState("");
  const [newComponentQuantity, setNewComponentQuantity] = useState("1");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);

  function update<K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function addComponent() {
    if (!newComponentId) return;
    const quantity = Math.max(1, Number(newComponentQuantity) || 1);
    setComponents((current) => {
      const existing = current.find(
        (item) => item.component_variant_id === newComponentId,
      );
      if (existing) {
        return current.map((item) =>
          item.component_variant_id === newComponentId
            ? { ...item, quantity: item.quantity + quantity }
            : item,
        );
      }
      return [
        ...current,
        { component_variant_id: newComponentId, quantity },
      ];
    });
    setNewComponentId("");
    setNewComponentQuantity("1");
  }

  function removeComponent(id: string) {
    setComponents((current) =>
      current.filter((item) => item.component_variant_id !== id),
    );
  }

  function componentLabel(id: string) {
    const option = componentOptions.find((item) => item.id === id);
    return option?.label ?? id;
  }

  function componentSku(id: string) {
    return componentOptions.find((item) => item.id === id)?.sku ?? "";
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    if (isBundle && components.length === 0) {
      setError("Agrega al menos una pieza al combo.");
      setLoading(false);
      return;
    }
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

      let saved: Variant;
      if (variant) {
        saved = await adminUpdateVariant(variant.id, payload);
      } else {
        saved = await adminCreateVariant(productId, payload);
      }
      if (isBundle && saved?.id) {
        await adminSetBundleComponents(saved.id, components);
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

      {isBundle ? (
        <div className="mt-4 rounded-lg border border-mostaza/40 bg-mostaza/10 p-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-cafe">
            Componentes del combo
          </h3>
          <p className="mt-1 text-[11px] text-tinta-suave">
            El stock del combo se calcula con estas piezas. El precio se define
            en la variante.
          </p>

          {components.length === 0 ? (
            <p className="mt-3 rounded-lg bg-papel p-2.5 text-xs text-tinta-suave">
              Todavía no hay piezas. Agrega al menos una.
            </p>
          ) : (
            <ul className="mt-3 space-y-1.5">
              {components.map((component) => (
                <li
                  key={component.component_variant_id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-papel px-3 py-2 text-xs"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-bosque">
                      {component.quantity} × {componentLabel(component.component_variant_id)}
                    </span>
                    <span className="block text-[10px] text-tinta-suave">
                      {componentSku(component.component_variant_id)}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      removeComponent(component.component_variant_id)
                    }
                    aria-label="Quitar componente"
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-tinta-suave hover:bg-arena hover:text-error"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <select
              value={newComponentId}
              onChange={(event) => setNewComponentId(event.target.value)}
              aria-label="Pieza del combo"
              className="h-10 min-w-0 flex-1 rounded-lg border border-borde bg-papel px-2.5 text-xs text-bosque focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
            >
              <option value="">Elegir pieza…</option>
              {componentOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label} ({option.stock} en stock)
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={newComponentQuantity}
              onChange={(event) => setNewComponentQuantity(event.target.value)}
              aria-label="Cantidad del componente"
              className="h-10 w-20 rounded-lg border border-borde bg-papel px-2.5 text-xs text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
            />
            <button
              type="button"
              onClick={addComponent}
              disabled={!newComponentId}
              className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg bg-bosque px-3 text-xs font-bold text-crema hover:bg-[#1B3422] disabled:opacity-50"
            >
              <Plus className="size-3.5" />
              Agregar
            </button>
          </div>
          {componentOptions.length === 0 ? (
            <p className="mt-2 text-[11px] font-semibold text-error">
              No hay variantes disponibles de otros productos para armar el
              combo.
            </p>
          ) : null}
        </div>
      ) : null}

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
