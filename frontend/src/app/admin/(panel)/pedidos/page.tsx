import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Download, Search } from "lucide-react";
import { AdminOrderTable } from "@/components/admin/order-table";
import { ButtonLink } from "@/components/ui/button";
import { adminServerFetch } from "@/lib/admin-server";
import { firstParam, type CatalogSearchParams } from "@/lib/catalog";
import { ORDER_STATUS_LABELS } from "@/lib/checkout";
import type { AdminOrderPage } from "@/types/admin";

export const metadata: Metadata = {
  title: "Pedidos",
};

const PAGE_SIZE = 20;

const statusOptions = [
  "pending_confirmation",
  "confirmed",
  "preparing",
  "ready",
  "in_transit",
  "delivered",
  "cancelled",
];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const params = await searchParams;
  const status = firstParam(params.status);
  const query = firstParam(params.q);
  const page = Math.max(1, Number(firstParam(params.page)) || 1);

  let data: AdminOrderPage | null = null;
  let failed = false;
  try {
    const search = new URLSearchParams();
    if (status) search.set("status", status);
    if (query) search.set("q", query);
    search.set("page", String(page));
    search.set("limit", String(PAGE_SIZE));
    data = await adminServerFetch<AdminOrderPage>(
      `/api/v1/admin/orders?${search.toString()}`,
    );
  } catch {
    failed = true;
  }

  function pageHref(target: number) {
    const search = new URLSearchParams();
    if (status) search.set("status", status);
    if (query) search.set("q", query);
    if (target > 1) search.set("page", String(target));
    const queryString = search.toString();
    return queryString ? `/admin/pedidos?${queryString}` : "/admin/pedidos";
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
            Operación
          </p>
          <h1 className="mt-1 font-display text-4xl leading-tight text-bosque">
            Pedidos
          </h1>
          <p className="mt-2 text-sm text-tinta-suave">
            Confirma stock, coordina pagos y sigue cada entrega.
          </p>
        </div>
        <a
          href="/api/v1/admin/orders/export.csv"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-borde bg-papel px-4 text-sm font-bold text-bosque hover:bg-arena"
        >
          <Download className="size-4" />
          Exportar CSV
        </a>
      </div>

      <form
        method="get"
        className="flex flex-col gap-2 rounded-card border border-borde bg-papel p-3 shadow-sm sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-tinta-suave" />
          <label htmlFor="order-search" className="sr-only">
            Buscar pedido
          </label>
          <input
            id="order-search"
            name="q"
            defaultValue={query}
            placeholder="Buscar por cliente, teléfono o número…"
            className="h-11 w-full rounded-lg border border-borde bg-crema pl-9 pr-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
          />
        </div>
        <div>
          <label htmlFor="order-status" className="sr-only">
            Filtrar por estado
          </label>
          <select
            id="order-status"
            name="status"
            defaultValue={status}
            className="h-11 w-full rounded-lg border border-borde bg-crema px-3 text-sm font-semibold text-bosque focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo sm:w-52"
          >
            <option value="">Todos los estados</option>
            {statusOptions.map((value) => (
              <option key={value} value={value}>
                {ORDER_STATUS_LABELS[value] ?? value}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-bosque px-5 text-sm font-bold text-crema hover:bg-[#1B3422]"
        >
          Filtrar
        </button>
        {status || query ? (
          <Link
            href="/admin/pedidos"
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
            No pudimos cargar los pedidos.
          </h2>
          <p className="mt-1 text-sm text-tinta-suave">
            Intenta de nuevo en unos segundos.
          </p>
          <ButtonLink href="/admin/pedidos" className="mt-4">
            Reintentar
          </ButtonLink>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-tinta-suave">
            <p>
              <span className="font-bold text-bosque">{data.pagination.total}</span>{" "}
              {data.pagination.total === 1 ? "pedido" : "pedidos"}
              {status ? ` en ${ORDER_STATUS_LABELS[status] ?? status}` : ""}
            </p>
            {query ? <p>Búsqueda: “{query}”</p> : null}
          </div>

          <AdminOrderTable
            orders={data.data}
            emptyMessage={
              status || query
                ? "No hay pedidos con esos filtros."
                : "Todavía no hay pedidos en la tienda."
            }
          />

          {data.pagination.total_pages > 1 ? (
            <nav
              aria-label="Paginación de pedidos"
              className="flex items-center justify-center gap-2 pt-2"
            >
              {page > 1 ? (
                <Link
                  href={pageHref(page - 1)}
                  className="inline-flex min-h-10 items-center rounded-lg border border-borde bg-papel px-3 text-sm font-bold text-bosque hover:bg-arena"
                >
                  Anterior
                </Link>
              ) : null}
              <span className="text-xs text-tinta-suave">
                Página {page} de {data.pagination.total_pages}
              </span>
              {page < data.pagination.total_pages ? (
                <Link
                  href={pageHref(page + 1)}
                  className="inline-flex min-h-10 items-center rounded-lg border border-borde bg-papel px-3 text-sm font-bold text-bosque hover:bg-arena"
                >
                  Siguiente
                </Link>
              ) : null}
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
