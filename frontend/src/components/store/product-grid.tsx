import { PackageSearch } from "lucide-react";
import { ProductCard } from "@/components/store/product-card";
import type { ProductCard as ProductCardType } from "@/types/api";

export function ProductGrid({
  products,
  priorityCount = 0,
  columns = 3,
}: {
  products: ProductCardType[];
  priorityCount?: number;
  columns?: 2 | 3 | 4;
}) {
  if (products.length === 0) {
    return (
      <div className="rounded-card border border-dashed border-borde bg-papel/60 px-6 py-12 text-center">
        <PackageSearch className="mx-auto size-8 text-ladrillo" />
        <p className="mt-3 font-display text-2xl text-bosque">
          Todavía no hay productos aquí.
        </p>
        <p className="mt-2 text-sm text-tinta-suave">
          Estamos cargando el catálogo. Escríbenos y te contamos qué tenemos
          disponible.
        </p>
      </div>
    );
  }

  return (
    <div
      className={
        columns === 2
          ? "grid grid-cols-2 gap-3 sm:gap-4"
          : columns === 4
            ? "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
            : "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3"
      }
    >
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          priority={index < priorityCount}
        />
      ))}
    </div>
  );
}
