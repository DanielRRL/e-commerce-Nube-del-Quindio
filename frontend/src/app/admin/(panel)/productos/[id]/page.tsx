import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { ProductEditor } from "@/components/admin/product-editor";
import type { ComponentOption } from "@/components/admin/variant-form";
import { ButtonLink } from "@/components/ui/button";
import { adminServerFetch } from "@/lib/admin-server";
import { ApiError } from "@/lib/api";
import type { AdminCategory, AdminProductPage } from "@/types/admin";
import type { Product } from "@/types/api";

export const metadata: Metadata = {
  title: "Editar producto",
};

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let product: Product | null = null;
  let categories: AdminCategory[] = [];
  let componentOptions: ComponentOption[] = [];
  let missing = false;

  try {
    [product, categories] = await Promise.all([
      adminServerFetch<Product>(`/api/v1/admin/products/${id}`),
      adminServerFetch<{ data: AdminCategory[] }>(
        "/api/v1/admin/categories",
      ).then((response) => response.data ?? []),
    ]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) missing = true;
  }

  if (missing) notFound();

  if (product?.is_bundle) {
    try {
      const page = await adminServerFetch<AdminProductPage>(
        "/api/v1/admin/products?limit=100",
      );
      const details = await Promise.all(
        page.data
          .filter((item) => item.id !== product?.id)
          .map((item) =>
            adminServerFetch<Product>(`/api/v1/admin/products/${item.id}`),
          ),
      );
      componentOptions = details.flatMap((item) =>
        (item.variants ?? [])
          .filter((variant) => variant.active)
          .map((variant) => ({
            id: variant.id,
            label: `${item.name} · ${variant.name}`,
            sku: variant.sku,
            stock: variant.stock_quantity,
          })),
      );
    } catch {
      componentOptions = [];
    }
  }

  if (!product) {
    return (
      <div className="rounded-card border border-error/30 bg-papel p-8 text-center shadow-sm">
        <AlertTriangle className="mx-auto size-7 text-error" />
        <h1 className="mt-3 font-display text-3xl text-bosque">
          No pudimos cargar el producto.
        </h1>
        <ButtonLink href="/admin/productos" className="mt-4">
          Volver a productos
        </ButtonLink>
      </div>
    );
  }

  return (
    <ProductEditor
      key={product.id}
      initialProduct={product}
      categories={categories}
      componentOptions={componentOptions}
    />
  );
}
