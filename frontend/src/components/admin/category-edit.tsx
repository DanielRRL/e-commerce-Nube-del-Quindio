"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle, Pencil, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { adminUpdateCategory } from "@/lib/admin-api";
import type { AdminCategory } from "@/types/admin";

const inputClass =
  "h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo";
const labelClass = "mb-1 block text-[11px] font-bold text-bosque";

export function CategoryEdit({ category }: { category: AdminCategory }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: category.name,
    slug: category.slug,
    description: category.description ?? "",
    sortOrder: String(category.sort_order),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await adminUpdateCategory(category.id, {
        parent_id: category.parent_id ?? null,
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim(),
        sort_order: Number(form.sortOrder || 0),
        active: true,
      });
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "No pudimos actualizar la categoría.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Editar ${category.name}`}
        className="inline-flex size-8 items-center justify-center rounded-lg text-bosque hover:bg-arena"
      >
        <Pencil className="size-3.5" />
      </button>

      {open ? (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-cafe/50 p-4 backdrop-blur-sm sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-edit-title"
            className="w-full max-w-md rounded-[1.5rem] border border-borde bg-papel p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <h2
                id="category-edit-title"
                className="font-display text-2xl text-bosque"
              >
                Editar categoría
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar"
                className="inline-flex size-9 items-center justify-center rounded-lg text-tinta-suave hover:bg-arena"
              >
                <X className="size-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div>
                <label htmlFor="edit-category-name" className={labelClass}>
                  Nombre *
                </label>
                <input
                  id="edit-category-name"
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  required
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="edit-category-slug" className={labelClass}>
                  Slug *
                </label>
                <input
                  id="edit-category-slug"
                  value={form.slug}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      slug: event.target.value,
                    }))
                  }
                  required
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="edit-category-description" className={labelClass}>
                  Descripción
                </label>
                <input
                  id="edit-category-description"
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="edit-category-order" className={labelClass}>
                  Orden
                </label>
                <input
                  id="edit-category-order"
                  type="number"
                  value={form.sortOrder}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      sortOrder: event.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
              {error ? (
                <p role="alert" className="rounded-lg bg-error/5 p-2.5 text-xs font-semibold text-error">
                  {error}
                </p>
              ) : null}
              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  disabled={loading}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <>
                      <LoaderCircle className="size-4 animate-spin" />
                      Guardando…
                    </>
                  ) : (
                    <>
                      <Save className="size-4" />
                      Guardar
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
