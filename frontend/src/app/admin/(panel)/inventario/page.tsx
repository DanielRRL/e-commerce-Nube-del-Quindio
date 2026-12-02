import type { Metadata } from "next";
import { AlertTriangle, Boxes } from "lucide-react";
import {
  InventoryTable,
  type InventoryRow,
} from "@/components/admin/inventory-table";
import { ButtonLink } from "@/components/ui/button";
import { adminServerFetch } from "@/lib/admin-server";
import type { AdminProductPage } from "@/types/admin";
import type { Product } from "@/types/api";

export const metadata: Metadata = {
  title: "Inventario",
};

export default async function AdminInventoryPage() {
  let rows: InventoryRow[] = [];
  let failed = false;

  try {
    const page = await adminServerFetch<AdminProductPage>(
      "/api/v1/admin/products?limit=100",
    );
    const details = await Promise.all(
      page.data.map((product) =>
        adminServerFetch<Product>(`/api/v1/admin/products/${product.id}`),
      ),
    );
    rows = details
      .flatMap((product) =>
        (product.variants ?? [])
          .filter((variant) => variant.active)
          .map((variant) => ({
            productId: product.id,
            productName: product.name,
            productSlug: product.slug,
            variant,
          })),
      )
      .sort((a, b) =>
        `${a.productName} ${a.variant.name}`.localeCompare(
          `${b.productName} ${b.variant.name}`,
          "es",
        ),
      );
  } catch {
    failed = true;
  }

  const lowCount = rows.filter(
    (row) =>
      row.variant.stock_quantity <= row.variant.low_stock_threshold &&
      row.variant.stock_quantity > 0,
  ).length;
  const outCount = rows.filter((row) => row.variant.stock_quantity === 0).length;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
          Operación
        </p>
        <h1 className="mt-1 font-display text-4xl leading-tight text-bosque">
          Inventario
        </h1>
        <p className="mt-2 text-sm text-tinta-suave">
          Ajusta el stock con motivo y movimiento registrado. No edites el stock
          desde el producto.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-card border border-borde bg-papel p-4 shadow-sm">
          <Boxes className="size-5 text-ladrillo" />
          <p className="mt-3 font-display text-3xl leading-none text-bosque">
            {rows.length}
          </p>
          <p className="mt-1 text-xs font-semibold text-tinta-suave">
            Variantes activas
          </p>
        </div>
        <div className="rounded-card border border-borde bg-papel p-4 shadow-sm">
          <AlertTriangle className="size-5 text-alerta" />
          <p className="mt-3 font-display text-3xl leading-none text-alerta">
            {lowCount}
          </p>
          <p className="mt-1 text-xs font-semibold text-tinta-suave">
            Con stock bajo
          </p>
        </div>
        <div className="rounded-card border border-borde bg-papel p-4 shadow-sm">
          <AlertTriangle className="size-5 text-error" />
          <p className="mt-3 font-display text-3xl leading-none text-error">
            {outCount}
          </p>
          <p className="mt-1 text-xs font-semibold text-tinta-suave">
            Agotadas
          </p>
        </div>
      </div>

      {failed ? (
        <div className="rounded-card border border-error/30 bg-papel p-8 text-center">
          <AlertTriangle className="mx-auto size-7 text-error" />
          <h2 className="mt-3 font-display text-2xl text-bosque">
            No pudimos cargar el inventario.
          </h2>
          <ButtonLink href="/admin/inventario" className="mt-4">
            Reintentar
          </ButtonLink>
        </div>
      ) : (
        <InventoryTable rows={rows} />
      )}
    </div>
  );
}
