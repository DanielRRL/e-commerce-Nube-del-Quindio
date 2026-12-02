import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import type { ProductCard as ProductCardType } from "@/types/api";

export function ProductCard({
  product,
  priority = false,
  className,
}: {
  product: ProductCardType;
  priority?: boolean;
  className?: string;
}) {
  const image = product.image;
  const priceFrom = product.price_from_cop;
  const priceTo = product.price_to_cop;
  const hasRange = priceFrom && priceTo && priceFrom !== priceTo;
  const discount =
    product.compare_at_from_cop && priceFrom
      ? Math.round(
          ((product.compare_at_from_cop - priceFrom) /
            product.compare_at_from_cop) *
            100,
        )
      : 0;

  return (
    <Link
      href={`/producto/${product.slug}`}
      className={cn(
        "group flex flex-col overflow-hidden rounded-card border border-borde bg-papel shadow-warm transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[0_22px_50px_rgba(42,33,24,0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo focus-visible:ring-offset-2 focus-visible:ring-offset-crema",
        className,
      )}
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-arena/70">
        {image ? (
          <img
            src={image.url_600}
            srcSet={`${image.url_600} 600w, ${image.url_1200} 1200w, ${image.url_1600} 1600w`}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 50vw"
            alt={image.alt || product.name}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.035]"
          />
        ) : (
          <img
            src="/images/placeholders/product-placeholder.svg"
            alt={product.name}
            loading={priority ? "eager" : "lazy"}
            className="size-full object-cover"
          />
        )}

        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.is_bundle ? (
            <Badge variant="forest">
              <Sparkles className="mr-1 size-3" />
              Combo
            </Badge>
          ) : null}
          {product.featured && !product.is_bundle ? (
            <Badge variant="mustard">Destacado</Badge>
          ) : null}
          {discount >= 5 ? (
            <Badge variant="brick">-{discount}%</Badge>
          ) : null}
        </div>

        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
          <span className="rounded-full bg-papel/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-bosque shadow-sm backdrop-blur">
            {product.category?.name ?? "Descanso"}
          </span>
          <span className="inline-flex size-8 items-center justify-center rounded-full bg-bosque text-crema opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <ArrowUpRight className="size-4" />
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <h3 className="font-display text-[1.15rem] leading-[1.12] tracking-[-0.015em] text-bosque sm:text-[1.35rem]">
          {product.name}
        </h3>
        {product.short_description ? (
          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-tinta-suave">
            {product.short_description}
          </p>
        ) : null}

        <div className="mt-auto pt-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between sm:gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-tinta-suave">
                {hasRange ? "Desde" : "Precio"}
              </p>
              <p className="price-tabular text-lg font-extrabold tracking-[-0.02em] text-ladrillo sm:text-xl">
                {formatCOP(priceFrom)}
              </p>
              {product.compare_at_from_cop &&
              priceFrom &&
              product.compare_at_from_cop > priceFrom ? (
                <p className="price-tabular text-xs text-tinta-suave line-through">
                  {formatCOP(product.compare_at_from_cop)}
                </p>
              ) : null}
            </div>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 whitespace-nowrap text-[10px] font-bold sm:mb-1 sm:text-[11px]",
                product.available ? "text-exito" : "text-error",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  product.available ? "bg-exito" : "bg-error",
                )}
              />
              {product.availability_label}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
