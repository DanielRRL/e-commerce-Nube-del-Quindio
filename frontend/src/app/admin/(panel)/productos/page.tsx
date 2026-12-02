import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Plus,
  Search,
  Star,
  Layers3,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { adminServerFetch } from "@/lib/admin-server";
import { firstParam, type CatalogSearchParams } from "@/lib/catalog";
import { formatCOP } from "@/lib/money";
import type { AdminCategory, AdminProductPage } from "@/types/admin";

export const metadata: Metadata = {
  title: "Productos",
};

const statusLabels: Record<string, string> = {
  active: "Activo",
  draft: "Borrador",
  archived: "Archivado",
};

const statusVariants: Record<string, "success" | "mustard" | "sand"> = {
  active: "success",
  draft: "mustard",
  archived: "sand",
};

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const params = await searchParams;
  const query = firstParam(params.q);
  const status = firstParam(params.status);

  let data: AdminProductPage | null = null;
  let categories: AdminCategory[] = [];
  let failed = false;
  try {
    const search = new URLSearchParams();
    if (query) search.set("q", query);
    if (status) search.set("status", status);
    search.set("limit", "100");
    [data, categories] = await Promise.all([
      adminServerFetch<AdminProductPage>(
        `/api/v1/admin/products?${search.toString()}`,
      ),
      adminServerFetch<{ data: AdminCategory[] }>(
        "/api/v1/admin/categories",
      ).then((response) => response.data ?? []),
    ]);
  } catch {
    failed = true;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
            Catálogo
          </p>
          <h1 className="mt-1 font-display text-4xl leading-tight text-bosque">
            Productos
          </h1>
          <p className="mt-2 text-sm text-tinta-suave">
            Precios, variantes, imágenes y visibilidad de la tienda.
          </p>
        </div>
        <ButtonLink href="/admin/productos/nuevo">
          <Plus className="size-4" />
          Nuevo producto
        </ButtonLink>
      </div>

      <form
        method="get"
        className="flex flex-col gap-2 rounded-card border border-borde bg-papel p-3 shadow-sm sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-tinta-suave" />
          <label htmlFor="product-search" className="sr-only">
            Buscar producto
          </label>
          <input
            id="product-search"
            name="q"
            defaultValue={query}
            placeholder="Buscar por nombre o SKU…"
            className="h-11 w-full rounded-lg border border-borde bg-crema pl-9 pr-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
          />
        </div>
        <label htmlFor="product-status" className="sr-only">
          Filtrar por estado
        </label>
        <select
          id="product-status"
          name="status"
          defaultValue={status}
          className="h-11 rounded-lg border border-borde bg-crema px-3 text-sm font-semibold text-bosque focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo sm:w-44"
        >
          <option value="">Todos</option>
          <option value="active">Activos</option>
          <option value="draft">Borradores</option>
          <option value="archived">Archivados</option>
        </select>
        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-bosque px-5 text-sm font-bold text-crema hover:bg-[#1B3422]"
        >
          Filtrar
        </button>
        {query || status ? (
          <Link
            href="/admin/productos"
            className="inline-flex min-h-11 items-center justify-center px-3 text-xs font-bold text-ladrillo underline"
          >
            Limpiar
          </Link>
        ) : null}
      </form>

      {failed || !data ? (
        <div className="rounded-card border border-error/30 bg-papel p-8 text-center">
          <AlertTriangle className="mx-auto size-7 text-error" />
          <h2 className="mt-3 font-display text-2xl text-bosque">
            No pudimos cargar los productos.
          </h2>
          <p className="mt-1 text-sm text-tinta-suave">
            Intenta de nuevo en unos segundos.
          </p>
          <ButtonLink href="/admin/productos" className="mt-4">
            Reintentar
          </ButtonLink>
        </div>
      ) : (
        <>
          <p className="text-xs text-tinta-suave">
            <span className="font-bold text-bosque">
              {data.pagination.total}
            </span>{" "}
            {data.pagination.total === 1 ? "producto" : "productos"}
            {categories.length > 0 ? ` · ${categories.length} categorías` : ""}
          </p>

          <div className="hidden overflow-hidden rounded-card border border-borde bg-papel md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-arena/40 text-[10px] uppercase tracking-[0.1em] text-tinta-suave">
                <tr>
                  <th className="px-4 py-3 font-bold">Producto</th>
                  <th className="px-4 py-3 font-bold">Categoría</th>
                  <th className="px-4 py-3 font-bold">Variantes</th>
                  <th className="px-4 py-3 font-bold">Stock</th>
                  <th className="px-4 py-3 text-right font-bold">Precio</th>
                  <th className="px-4 py-3 font-bold">Estado</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-borde">
                {data.data.map((product) => (
                  <tr key={product.id} className="hover:bg-arena/20">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/productos/${product.id}`}
                        className="font-semibold text-bosque hover:text-ladrillo"
                      >
                        {product.name}
                      </Link>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-tinta-suave">
                        {product.is_bundle ? (
                          <>
                            <Layers3 className="size-3" /> Combo ·{" "}
                          </>
                        ) : null}
                        {product.featured ? (
                          <>
                            <Star className="size-3 fill-mostaza text-mostaza" />{" "}
                            Destacado ·{" "}
                          </>
                        ) : null}
                        {product.slug}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-tinta-suave">
                      {product.category.name}
                    </td>
                    <td className="px-4 py-3 text-tinta-suave">
                      {product.variant_count}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          product.total_stock === 0
                            ? "font-bold text-error"
                            : "font-semibold text-bosque"
                        }
                      >
                        {product.total_stock}
                      </span>
                    </td>
                    <td className="price-tabular px-4 py-3 text-right text-bosque">
                      {product.price_from_cop
                        ? product.price_from_cop === product.price_to_cop
                          ? formatCOP(product.price_from_cop)
                          : `${formatCOP(product.price_from_cop)} – ${formatCOP(product.price_to_cop)}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={statusVariants[product.status] ?? "sand"}>
                        {statusLabels[product.status] ?? product.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/productos/${product.id}`}
                        aria-label={`Editar ${product.name}`}
                        className="inline-flex size-8 items-center justify-center rounded-lg text-bosque hover:bg-arena"
                      >
                        <ArrowRight className="size-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2.5 md:hidden">
            {data.data.map((product) => (
              <Link
                key={product.id}
                href={`/admin/productos/${product.id}`}
                className="block rounded-card border border-borde bg-papel p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg leading-tight text-bosque">
                      {product.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-tinta-suave">
                      {product.category.name}
                    </p>
                  </div>
                  <Badge variant={statusVariants[product.status] ?? "sand"}>
                    {statusLabels[product.status] ?? product.status}
                  </Badge>
                </div>
                <div className="mt-3 flex items-end justify-between gap-2">
                  <p className="text-xs text-tinta-suave">
                    {product.variant_count} variantes ·{" "}
                    <span
                      className={
                        product.total_stock === 0
                          ? "font-bold text-error"
                          : "font-bold text-bosque"
                      }
                    >
                      {product.total_stock} en stock
                    </span>
                  </p>
                  <p className="price-tabular text-sm font-bold text-ladrillo">
                    {product.price_from_cop
                      ? formatCOP(product.price_from_cop)
                      : "—"}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          {data.data.length === 0 ? (
            <div className="rounded-card border border-dashed border-borde bg-papel/60 px-5 py-10 text-center text-sm text-tinta-suave">
              {query || status
                ? "No hay productos con esos filtros."
                : "Todavía no hay productos. Crea el primero."}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
