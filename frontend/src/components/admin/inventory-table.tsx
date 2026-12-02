"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Boxes,
  LoaderCircle,
  Package,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { adminAdjustStock } from "@/lib/admin-api";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import type { Variant } from "@/types/api";

export type InventoryRow = {
  productId: string;
  productName: string;
  productSlug: string;
  variant: Variant;
};

const reasons = [
  { value: "purchase", label: "Compra a proveedor" },
  { value: "return", label: "Devolución" },
  { value: "adjustment", label: "Ajuste o conteo" },
  { value: "damage", label: "Daño o pérdida" },
];

export function InventoryTable({ rows }: { rows: InventoryRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "low" | "out">("all");
  const [selected, setSelected] = useState<InventoryRow | null>(null);
  const [mode, setMode] = useState<"set" | "delta">("set");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("adjustment");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (filter === "low" && row.variant.stock_quantity > row.variant.low_stock_threshold) {
        return false;
      }
      if (filter === "out" && row.variant.stock_quantity > 0) {
        return false;
      }
      if (!text) return true;
      return (
        row.productName.toLowerCase().includes(text) ||
        row.variant.name.toLowerCase().includes(text) ||
        row.variant.sku.toLowerCase().includes(text)
      );
    });
  }, [rows, query, filter]);

  function openAdjust(row: InventoryRow) {
    setSelected(row);
    setMode("set");
    setQuantity(String(row.variant.stock_quantity));
    setReason("adjustment");
    setNote("");
    setError(null);
    setSuccess(null);
  }

  async function handleAdjust(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setLoading(true);
    setError(null);
    try {
      await adminAdjustStock(selected.variant.id, {
        mode,
        quantity: Number(quantity),
        reason,
        note: note.trim() || undefined,
      });
      setSuccess("Stock actualizado.");
      setSelected(null);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "No pudimos ajustar el stock.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 rounded-card border border-borde bg-papel p-3 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-tinta-suave" />
          <label htmlFor="inventory-search" className="sr-only">
            Buscar en inventario
          </label>
          <input
            id="inventory-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar producto, variante o SKU…"
            className="h-11 w-full rounded-lg border border-borde bg-crema pl-9 pr-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
          />
        </div>
        <div className="flex gap-1.5">
          {(
            [
              ["all", "Todos"],
              ["low", "Stock bajo"],
              ["out", "Agotados"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={cn(
                "min-h-11 rounded-lg px-3 text-xs font-bold",
                filter === value
                  ? "bg-bosque text-crema"
                  : "bg-arena/50 text-bosque hover:bg-arena",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {success ? (
        <p className="rounded-lg bg-exito/10 p-3 text-sm font-semibold text-exito">
          {success}
        </p>
      ) : null}

      <div className="overflow-hidden rounded-card border border-borde bg-papel">
        <div className="hidden grid-cols-[1.5fr_1fr_0.6fr_0.6fr_auto] gap-3 bg-arena/40 px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.1em] text-tinta-suave md:grid">
          <span>Producto / variante</span>
          <span>SKU</span>
          <span>Stock</span>
          <span>Umbral</span>
          <span />
        </div>
        {filtered.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-tinta-suave">
            No hay variantes con esos filtros.
          </div>
        ) : (
          filtered.map((row) => {
            const low = row.variant.stock_quantity <= row.variant.low_stock_threshold;
            const out = row.variant.stock_quantity === 0;
            return (
              <div
                key={row.variant.id}
                className="grid gap-2 border-t border-borde px-4 py-3 text-sm md:grid-cols-[1.5fr_1fr_0.6fr_0.6fr_auto] md:items-center md:gap-3"
              >
                <div className="min-w-0">
                  <Link
                    href={`/admin/productos/${row.productId}`}
                    className="truncate font-semibold text-bosque hover:text-ladrillo"
                  >
                    {row.productName}
                  </Link>
                  <p className="truncate text-[11px] text-tinta-suave">
                    {row.variant.name} · {formatCOP(row.variant.price_cop)}
                  </p>
                </div>
                <span className="text-xs text-tinta-suave">{row.variant.sku}</span>
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      "text-base font-bold",
                      out ? "text-error" : low ? "text-alerta" : "text-bosque",
                    )}
                  >
                    {row.variant.stock_quantity}
                  </span>
                  {out ? (
                    <Badge variant="brick">Agotado</Badge>
                  ) : low ? (
                    <Badge variant="mustard">Bajo</Badge>
                  ) : null}
                </span>
                <span className="text-xs text-tinta-suave">
                  {row.variant.low_stock_threshold}
                </span>
                <button
                  type="button"
                  onClick={() => openAdjust(row)}
                  className="justify-self-start rounded-lg bg-bosque px-3 py-2 text-xs font-bold text-crema hover:bg-[#1B3422] md:justify-self-end"
                >
                  Ajustar
                </button>
              </div>
            );
          })
        )}
      </div>

      {selected ? (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-cafe/50 p-4 backdrop-blur-sm sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="stock-title"
            className="w-full max-w-md rounded-[1.5rem] border border-borde bg-papel p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="stock-title"
                  className="font-display text-2xl text-bosque"
                >
                  Ajustar stock
                </h2>
                <p className="mt-1 text-xs text-tinta-suave">
                  {selected.productName} · {selected.variant.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Cerrar"
                className="inline-flex size-9 items-center justify-center rounded-lg text-tinta-suave hover:bg-arena"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-3 flex items-center gap-2 rounded-lg bg-arena/40 p-3 text-sm">
              <Boxes className="size-4 text-ladrillo" />
              Stock actual:{" "}
              <span className="font-bold text-bosque">
                {selected.variant.stock_quantity}
              </span>
            </div>

            <form onSubmit={handleAdjust} className="mt-4 space-y-3">
              <div>
                <label htmlFor="stock-mode" className="mb-1 block text-[11px] font-bold text-bosque">
                  Tipo de ajuste
                </label>
                <select
                  id="stock-mode"
                  value={mode}
                  onChange={(event) =>
                    setMode(event.target.value as "set" | "delta")
                  }
                  className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-bosque focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
                >
                  <option value="set">Fijar nuevo stock</option>
                  <option value="delta">Sumar unidades</option>
                </select>
              </div>
              <div>
                <label htmlFor="stock-quantity" className="mb-1 block text-[11px] font-bold text-bosque">
                  {mode === "set" ? "Stock nuevo *" : "Unidades a sumar *"}
                </label>
                <input
                  id="stock-quantity"
                  type="number"
                  min={0}
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  required
                  className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
                />
              </div>
              <div>
                <label htmlFor="stock-reason" className="mb-1 block text-[11px] font-bold text-bosque">
                  Motivo *
                </label>
                <select
                  id="stock-reason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-bosque focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
                >
                  {reasons.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="stock-note" className="mb-1 block text-[11px] font-bold text-bosque">
                  Nota (opcional)
                </label>
                <input
                  id="stock-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
                  placeholder="Conteo físico, proveedor…"
                />
              </div>

              {error ? (
                <p role="alert" className="rounded-lg bg-error/5 p-2.5 text-xs font-semibold text-error">
                  {error}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelected(null)}
                  disabled={loading}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <>
                      <LoaderCircle className="size-4 animate-spin" />
                      Guardando…
                    </>
                  ) : (
                    <>
                      <Package className="size-4" />
                      Guardar stock
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
