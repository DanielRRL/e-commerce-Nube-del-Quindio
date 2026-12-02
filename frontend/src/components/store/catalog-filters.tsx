import Link from "next/link";
import { SlidersHorizontal, X } from "lucide-react";
import { catalogHref, firstParam, type CatalogSearchParams } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import type { Category } from "@/types/api";

const sizes = ["Sencillo", "Semidoble", "Doble", "Queen", "King"];

const firmnessOptions = [
  { label: "Suave", min: 1, max: 4 },
  { label: "Media", min: 5, max: 7 },
  { label: "Firme", min: 8, max: 10 },
];

const priceOptions = [
  { label: "Hasta $1.000.000", min: undefined, max: 1_000_000 },
  { label: "$1.000.000 – $2.000.000", min: 1_000_000, max: 2_000_000 },
  { label: "$2.000.000 – $3.000.000", min: 2_000_000, max: 3_000_000 },
  { label: "Más de $3.000.000", min: 3_000_000, max: undefined },
];

const coreTypes = [
  { label: "Espuma", value: "espuma" },
  { label: "Resortes", value: "resortes" },
  { label: "Resortes pocket", value: "resortes_pocket" },
  { label: "Híbrido", value: "hibrido" },
];

function countActive(params: CatalogSearchParams) {
  return ["q", "category", "size", "firmness_min", "firmness_max", "price_min", "price_max", "core_type"].filter(
    (key) => firstParam(params[key]) !== "",
  ).length;
}

function activeClass(active: boolean) {
  return cn(
    "inline-flex min-h-9 items-center justify-center rounded-full border px-3 py-1.5 text-xs font-bold transition-colors",
    active
      ? "border-bosque bg-bosque text-crema"
      : "border-borde bg-papel text-bosque hover:border-salvia hover:bg-arena/60",
  );
}

function FilterBody({
  basePath,
  params,
  categories,
  hideCategories,
}: {
  basePath: string;
  params: CatalogSearchParams;
  categories: Category[];
  hideCategories?: boolean;
}) {
  const size = firstParam(params.size);
  const firmnessMin = firstParam(params.firmness_min);
  const firmnessMax = firstParam(params.firmness_max);
  const priceMin = firstParam(params.price_min);
  const priceMax = firstParam(params.price_max);
  const coreType = firstParam(params.core_type);
  const category = firstParam(params.category);

  return (
    <div className="space-y-7">
      {!hideCategories && categories.length > 0 ? (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
            Categoría
          </h2>
          <ul className="mt-3 space-y-1">
            {categories.map((item) => {
              const href = catalogHref(basePath, params, {
                category: item.slug === category ? null : item.slug,
                page: null,
              });
              const active = item.slug === category;
              return (
                <li key={item.id}>
                  <Link
                    href={href}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                      active
                        ? "bg-bosque text-crema"
                        : "text-bosque hover:bg-arena/60",
                    )}
                  >
                    <span>{item.name}</span>
                    <span
                      className={cn(
                        "text-xs",
                        active ? "text-arena" : "text-tinta-suave",
                      )}
                    >
                      {item.product_count}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section>
        <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
          Medida
        </h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {sizes.map((item) => (
            <Link
              key={item}
              href={catalogHref(basePath, params, {
                size: size === item ? null : item,
                page: null,
              })}
              className={activeClass(size === item)}
            >
              {item}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
          Firmeza
        </h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {firmnessOptions.map((option) => {
            const active =
              firmnessMin === String(option.min) &&
              firmnessMax === String(option.max);
            return (
              <Link
                key={option.label}
                href={catalogHref(basePath, params, {
                  firmness_min: active ? null : option.min,
                  firmness_max: active ? null : option.max,
                  page: null,
                })}
                className={activeClass(active)}
              >
                {option.label}
              </Link>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
          Precio
        </h2>
        <div className="mt-3 space-y-1.5">
          {priceOptions.map((option) => {
            const active =
              priceMin === String(option.min ?? "") &&
              priceMax === String(option.max ?? "") &&
              (priceMin !== "" || priceMax !== "");
            return (
              <Link
                key={option.label}
                href={catalogHref(basePath, params, {
                  price_min: active ? null : option.min,
                  price_max: active ? null : option.max,
                  page: null,
                })}
                className={cn(
                  "block rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                  active
                    ? "bg-bosque text-crema"
                    : "text-bosque hover:bg-arena/60",
                )}
              >
                {option.label}
              </Link>
            );
          })}
        </div>
        {priceMin || priceMax ? (
          <p className="mt-2 px-3 text-[11px] text-tinta-suave">
            Rango actual: {priceMin ? formatCOP(Number(priceMin)) : "$0"} –{" "}
            {priceMax ? formatCOP(Number(priceMax)) : "sin límite"}
          </p>
        ) : null}
      </section>

      <section>
        <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
          Tipo de núcleo
        </h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {coreTypes.map((option) => (
            <Link
              key={option.value}
              href={catalogHref(basePath, params, {
                core_type: coreType === option.value ? null : option.value,
                page: null,
              })}
              className={activeClass(coreType === option.value)}
            >
              {option.label}
            </Link>
          ))}
        </div>
      </section>

      {countActive(params) > 0 ? (
        <Link
          href={basePath}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-ladrillo hover:underline"
        >
          <X className="size-4" />
          Limpiar filtros
        </Link>
      ) : null}
    </div>
  );
}

export function CatalogFilters({
  basePath,
  params,
  categories,
  hideCategories,
}: {
  basePath: string;
  params: CatalogSearchParams;
  categories: Category[];
  hideCategories?: boolean;
}) {
  const activeCount = countActive(params);

  return (
    <>
      <details className="group rounded-card border border-borde bg-papel px-4 py-3 shadow-sm lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-bosque marker:hidden">
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-ladrillo" />
            Filtros
            {activeCount > 0 ? (
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-ladrillo text-[10px] text-crema">
                {activeCount}
              </span>
            ) : null}
          </span>
          <span className="text-xs font-semibold text-tinta-suave group-open:hidden">
            Abrir
          </span>
          <span className="hidden text-xs font-semibold text-tinta-suave group-open:inline">
            Cerrar
          </span>
        </summary>
        <div className="mt-5 border-t border-borde pt-5">
          <FilterBody
            basePath={basePath}
            params={params}
            categories={categories}
            hideCategories={hideCategories}
          />
        </div>
      </details>

      <aside className="hidden lg:block">
        <div className="sticky top-32 rounded-card border border-borde bg-papel p-5 shadow-sm">
          <div className="flex items-center gap-2 border-b border-borde pb-4">
            <SlidersHorizontal className="size-4 text-ladrillo" />
            <h2 className="font-display text-xl text-bosque">Filtros</h2>
            {activeCount > 0 ? (
              <span className="ml-auto inline-flex size-6 items-center justify-center rounded-full bg-ladrillo text-[11px] font-bold text-crema">
                {activeCount}
              </span>
            ) : null}
          </div>
          <div className="mt-5">
            <FilterBody
              basePath={basePath}
              params={params}
              categories={categories}
              hideCategories={hideCategories}
            />
          </div>
        </div>
      </aside>
    </>
  );
}
