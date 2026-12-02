import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { catalogHref, type CatalogSearchParams } from "@/lib/catalog";
import { cn } from "@/lib/cn";

export function Pagination({
  basePath,
  params,
  page,
  totalPages,
}: {
  basePath: string;
  params: CatalogSearchParams;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (item) =>
      item === 1 ||
      item === totalPages ||
      Math.abs(item - page) <= 1,
  );

  return (
    <nav
      aria-label="Paginación del catálogo"
      className="mt-10 flex flex-wrap items-center justify-center gap-1.5"
    >
      {page > 1 ? (
        <Link
          href={catalogHref(basePath, params, { page: page - 1 })}
          aria-label="Página anterior"
          className="inline-flex size-10 items-center justify-center rounded-lg border border-borde bg-papel text-bosque hover:bg-arena"
        >
          <ChevronLeft className="size-4" />
        </Link>
      ) : null}

      {pages.map((item, index) => {
        const previous = pages[index - 1];
        return (
          <span key={item} className="flex items-center gap-1.5">
            {previous && item - previous > 1 ? (
              <span className="px-1 text-sm text-tinta-suave">…</span>
            ) : null}
            <Link
              href={catalogHref(basePath, params, { page: item })}
              aria-current={item === page ? "page" : undefined}
              className={cn(
                "inline-flex size-10 items-center justify-center rounded-lg border text-sm font-bold transition-colors",
                item === page
                  ? "border-bosque bg-bosque text-crema"
                  : "border-borde bg-papel text-bosque hover:bg-arena",
              )}
            >
              {item}
            </Link>
          </span>
        );
      })}

      {page < totalPages ? (
        <Link
          href={catalogHref(basePath, params, { page: page + 1 })}
          aria-label="Página siguiente"
          className="inline-flex size-10 items-center justify-center rounded-lg border border-borde bg-papel text-bosque hover:bg-arena"
        >
          <ChevronRight className="size-4" />
        </Link>
      ) : null}
    </nav>
  );
}
