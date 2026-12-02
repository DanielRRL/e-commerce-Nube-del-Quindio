"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { adminCreateCategory } from "@/lib/admin-api";

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function CategoryForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("10");
  const [slugTouched, setSlugTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await adminCreateCategory({
        parent_id: null,
        name: name.trim(),
        slug: (slug || slugify(name)).trim(),
        description: description.trim(),
        sort_order: Number(sortOrder || 0),
        active: true,
      });
      setName("");
      setSlug("");
      setDescription("");
      setSortOrder("10");
      setSlugTouched(false);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "No pudimos crear la categoría.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-card border border-borde bg-papel p-5 shadow-sm"
    >
      <h2 className="font-display text-2xl text-bosque">Nueva categoría</h2>
      <p className="mt-1 text-xs text-tinta-suave">
        Las categorías agrupan productos en el catálogo y el menú.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="category-name" className="mb-1 block text-[11px] font-bold text-bosque">
            Nombre *
          </label>
          <input
            id="category-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (!slugTouched) setSlug(slugify(event.target.value));
            }}
            required
            className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
            placeholder="Colchones"
          />
        </div>
        <div>
          <label htmlFor="category-slug" className="mb-1 block text-[11px] font-bold text-bosque">
            Slug *
          </label>
          <input
            id="category-slug"
            value={slug}
            onChange={(event) => {
              setSlugTouched(true);
              setSlug(event.target.value);
            }}
            required
            className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
            placeholder="colchones"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="category-description" className="mb-1 block text-[11px] font-bold text-bosque">
            Descripción
          </label>
          <input
            id="category-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
            placeholder="Colchones para cada medida y firmeza."
          />
        </div>
        <div>
          <label htmlFor="category-order" className="mb-1 block text-[11px] font-bold text-bosque">
            Orden
          </label>
          <input
            id="category-order"
            type="number"
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
          />
        </div>
      </div>

      {error ? (
        <p role="alert" className="mt-3 rounded-lg bg-error/5 p-2.5 text-xs font-semibold text-error">
          {error}
        </p>
      ) : null}

      <Button type="submit" size="sm" disabled={loading} className="mt-4">
        {loading ? (
          <>
            <LoaderCircle className="size-4 animate-spin" />
            Creando…
          </>
        ) : (
          <>
            <Plus className="size-4" />
            Crear categoría
          </>
        )}
      </Button>
    </form>
  );
}
