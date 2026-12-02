import type { Metadata } from "next";
import { AlertTriangle, Tags } from "lucide-react";
import { CategoryEdit } from "@/components/admin/category-edit";
import { CategoryForm } from "@/components/admin/category-form";
import { ButtonLink } from "@/components/ui/button";
import { adminServerFetch } from "@/lib/admin-server";
import type { AdminCategory } from "@/types/admin";

export const metadata: Metadata = {
  title: "Categorías",
};

export default async function AdminCategoriesPage() {
  let categories: AdminCategory[] = [];
  let failed = false;
  try {
    const response = await adminServerFetch<{ data: AdminCategory[] }>(
      "/api/v1/admin/categories",
    );
    categories = response.data ?? [];
  } catch {
    failed = true;
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
          Catálogo
        </p>
        <h1 className="mt-1 font-display text-4xl leading-tight text-bosque">
          Categorías
        </h1>
        <p className="mt-2 text-sm text-tinta-suave">
          Ordena el catálogo y el menú de la tienda.
        </p>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          {failed ? (
            <div className="rounded-card border border-error/30 bg-papel p-8 text-center">
              <AlertTriangle className="mx-auto size-7 text-error" />
              <h2 className="mt-3 font-display text-2xl text-bosque">
                No pudimos cargar las categorías.
              </h2>
              <ButtonLink href="/admin/categorias" className="mt-4">
                Reintentar
              </ButtonLink>
            </div>
          ) : categories.length === 0 ? (
            <p className="rounded-card border border-dashed border-borde bg-papel/60 px-5 py-10 text-center text-sm text-tinta-suave">
              Todavía no hay categorías. Crea la primera.
            </p>
          ) : (
            <div className="overflow-hidden rounded-card border border-borde bg-papel">
              <table className="w-full text-left text-sm">
                <thead className="bg-arena/40 text-[10px] uppercase tracking-[0.1em] text-tinta-suave">
                  <tr>
                    <th className="px-4 py-3 font-bold">Categoría</th>
                    <th className="px-4 py-3 font-bold">Slug</th>
                    <th className="px-4 py-3 font-bold">Productos</th>
                    <th className="px-4 py-3 font-bold">Orden</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-borde">
                  {categories.map((category) => (
                    <tr key={category.id} className="hover:bg-arena/20">
                      <td className="px-4 py-3">
                        <p className="flex items-center gap-2 font-semibold text-bosque">
                          <Tags className="size-3.5 text-ladrillo" />
                          {category.name}
                        </p>
                        {category.description ? (
                          <p className="mt-0.5 text-[11px] text-tinta-suave">
                            {category.description}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-xs text-tinta-suave">
                        {category.slug}
                      </td>
                      <td className="px-4 py-3 font-semibold text-bosque">
                        {category.product_count ?? 0}
                      </td>
                      <td className="px-4 py-3 text-tinta-suave">
                        {category.sort_order}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <CategoryEdit category={category} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <CategoryForm />
      </div>
    </div>
  );
}
