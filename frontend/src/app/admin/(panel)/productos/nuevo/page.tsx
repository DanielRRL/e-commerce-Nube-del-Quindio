import type { Metadata } from "next";
import { ProductEditor } from "@/components/admin/product-editor";
import { adminServerFetch } from "@/lib/admin-server";
import type { AdminCategory } from "@/types/admin";

export const metadata: Metadata = {
  title: "Nuevo producto",
};

export default async function NewProductPage() {
  const categories = await adminServerFetch<{ data: AdminCategory[] }>(
    "/api/v1/admin/categories",
  ).then((response) => response.data ?? []);

  return <ProductEditor categories={categories} />;
}
