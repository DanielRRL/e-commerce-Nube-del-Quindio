import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, PackageSearch, Search, X } from "lucide-react";
import { CatalogFilters } from "@/components/store/catalog-filters";
import { EmptyState } from "@/components/store/empty-state";
import { PageHeader } from "@/components/store/page-header";
import { Pagination } from "@/components/store/pagination";
import { ProductGrid } from "@/components/store/product-grid";
import { SortSelect } from "@/components/store/sort-select";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import {
  firstParam,
  loadCategories,
  loadProducts,
  parsePage,
  type CatalogSearchParams,
} from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { loadStoreSettings } from "@/lib/store-settings";
import { whatsappLink } from "@/lib/whatsapp";
import type { Category } from "@/types/api";

const PAGE_SIZE = 12;

export async function CatalogView({
  basePath,
  params,
  eyebrow,
  title,
  description,
  lockedCategory,
  bundleOnly = false,
  showFilters = true,
  showSearch = true,
}: {
  basePath: string;
  params: CatalogSearchParams;
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  lockedCategory?: Category;
  bundleOnly?: boolean;
  showFilters?: boolean;
  showSearch?: boolean;
}) {
  const query = firstParam(params.q);
  const sort = firstParam(params.sort) || "featured";
  const page = parsePage(params.page);
  const category = lockedCategory?.slug ?? firstParam(params.category);

  const filters = {
    q: query || undefined,
    category: category || undefined,
    size: firstParam(params.size) || undefined,
    firmness_min: firstParam(params.firmness_min) || undefined,
    firmness_max: firstParam(params.firmness_max) || undefined,
    price_min: firstParam(params.price_min) || undefined,
    price_max: firstParam(params.price_max) || undefined,
    core_type: firstParam(params.core_type) || undefined,
    is_bundle: bundleOnly ? true : undefined,
    sort,
    page,
    limit: PAGE_SIZE,
  };

  const [productsResult, categoriesResult, store] = await Promise.all([
    loadProducts(filters),
    lockedCategory
      ? Promise.resolve({ status: "ok" as const, data: [] as Category[] })
      : loadCategories(),
    loadStoreSettings(),
  ]);

  const categories =
    categoriesResult.status === "ok" ? categoriesResult.data : [];
  const products =
    productsResult.status === "ok" ? productsResult.data : null;

  const activeFilterCount = [
    query,
    !lockedCategory && !bundleOnly ? category : "",
    firstParam(params.size),
    firstParam(params.firmness_min),
    firstParam(params.firmness_max),
    firstParam(params.price_min),
    firstParam(params.price_max),
    firstParam(params.core_type),
  ].filter(Boolean).length;

  const hasProducts = Boolean(products && products.data.length > 0);

  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} description={description}>
        {showSearch ? (
          <form
            action={basePath}
            method="get"
            role="search"
            className="flex max-w-xl flex-col gap-2 sm:flex-row"
          >
            {sort !== "featured" ? (
              <input type="hidden" name="sort" value={sort} />
            ) : null}
            <label htmlFor="catalog-search" className="sr-only">
              Buscar productos
            </label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-tinta-suave" />
              <input
                id="catalog-search"
                type="search"
                name="q"
                defaultValue={query}
                placeholder="Buscar colchón, base, medida…"
                className="h-12 w-full rounded-lg border border-borde bg-papel pl-10 pr-4 text-sm text-cafe placeholder:text-tinta-suave/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-12 items-center justify-center rounded-lg bg-bosque px-5 text-sm font-bold text-crema transition-colors hover:bg-[#1B3422] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo focus-visible:ring-offset-2 focus-visible:ring-offset-crema"
            >
              Buscar
            </button>
          </form>
        ) : null}
      </PageHeader>

      <Container className="py-10 sm:py-12">
        <div
          className={cn(
            "grid gap-8",
            showFilters && "lg:grid-cols-[240px_minmax(0,1fr)]",
          )}
        >
          {showFilters ? (
            <CatalogFilters
              basePath={basePath}
              params={params}
              categories={categories}
              hideCategories={Boolean(lockedCategory) || bundleOnly}
            />
          ) : null}

          <div className="min-w-0">
            {productsResult.status === "error" || !products ? (
              <EmptyState
                icon={<AlertTriangle className="size-7" />}
                title="No pudimos cargar el catálogo."
                description="Puede ser un problema momentáneo de conexión. Intenta de nuevo o escríbenos y te contamos qué hay disponible."
                action={{ href: basePath, label: "Intentar de nuevo" }}
                secondary={
                  <Link
                    href={whatsappLink(
                      "Hola, quiero saber qué productos tienen disponibles.",
                      store.whatsapp_number,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-bold text-ladrillo underline"
                  >
                    Preguntar por WhatsApp
                  </Link>
                }
              />
            ) : (
              <>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-tinta-suave">
                    {hasProducts ? (
                      <>
                        <span className="font-bold text-bosque">
                          {products.pagination.total}
                        </span>{" "}
                        {products.pagination.total === 1
                          ? "producto"
                          : "productos"}
                        {query ? (
                          <>
                            {" "}
                            para <span className="font-semibold">“{query}”</span>
                          </>
                        ) : null}
                      </>
                    ) : (
                      "Catálogo"
                    )}
                  </p>
                  <SortSelect value={sort} />
                </div>

                {activeFilterCount > 0 ? (
                  <div className="mb-5 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-tinta-suave">
                      Filtros activos
                    </span>
                    <Link
                      href={basePath}
                      className="inline-flex items-center gap-1 rounded-full border border-borde bg-papel px-2.5 py-1 text-[11px] font-bold text-ladrillo hover:bg-arena"
                    >
                      <X className="size-3" />
                      Limpiar
                    </Link>
                  </div>
                ) : null}

                {hasProducts ? (
                  <>
                    <ProductGrid
                      products={products.data}
                      columns={3}
                      priorityCount={2}
                    />
                    <Pagination
                      basePath={basePath}
                      params={params}
                      page={products.pagination.page}
                      totalPages={products.pagination.total_pages}
                    />
                  </>
                ) : activeFilterCount > 0 || query ? (
                  <EmptyState
                    icon={<PackageSearch className="size-7" />}
                    title="No encontramos esa combinación."
                    description="Prueba con otra medida, un rango de precio más amplio o cuéntanos qué buscas y lo revisamos contigo."
                    action={{ href: basePath, label: "Ver todo el catálogo" }}
                    secondary={
                      <Link
                        href={whatsappLink(
                          `Hola, estoy buscando ${query || "un producto para mi descanso"}. ¿Me ayudan?`,
                          store.whatsapp_number,
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-bold text-ladrillo underline"
                      >
                        Preguntar por WhatsApp
                      </Link>
                    }
                  />
                ) : (
                  <EmptyState
                    icon={<PackageSearch className="size-7" />}
                    title="Estamos cargando el catálogo."
                    description="Todavía no hay productos publicados en esta sección. Escríbenos y te contamos qué tenemos disponible para entrega local."
                    action={{ href: "/contacto", label: "Hablar con un asesor" }}
                    secondary={
                      <ButtonLink
                        href={whatsappLink(
                          "Hola, quiero saber qué productos tienen disponibles.",
                          store.whatsapp_number,
                        )}
                        target="_blank"
                        rel="noreferrer"
                        variant="outline"
                      >
                        Preguntar por WhatsApp
                      </ButtonLink>
                    }
                  />
                )}
              </>
            )}
          </div>
        </div>
      </Container>
    </>
  );
}
