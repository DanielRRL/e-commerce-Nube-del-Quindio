"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ImagePlus,
  Layers3,
  LoaderCircle,
  Package,
  Plus,
  Save,
  Settings2,
  Trash2,
} from "lucide-react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { VariantForm, type ComponentOption } from "@/components/admin/variant-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import {
  adminAddImage,
  adminArchiveProduct,
  adminCreateProduct,
  adminDeleteImage,
  adminUpdateProduct,
} from "@/lib/admin-api";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import type { AdminCategory } from "@/types/admin";
import type { Product, Spec } from "@/types/api";

const inputClass =
  "h-11 w-full rounded-lg border border-borde bg-papel px-3.5 text-sm text-cafe placeholder:text-tinta-suave/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo";
const labelClass = "mb-1.5 block text-xs font-bold text-bosque";

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

type Tab = "general" | "variants" | "images";

export function ProductEditor({
  initialProduct,
  categories,
  componentOptions = [],
}: {
  initialProduct?: Product;
  categories: AdminCategory[];
  componentOptions?: ComponentOption[];
}) {
  const router = useRouter();
  const isEdit = Boolean(initialProduct);
  const [tab, setTab] = useState<Tab>("general");
  const [form, setForm] = useState({
    categoryId:
      initialProduct?.category_id ?? categories[0]?.id ?? "",
    name: initialProduct?.name ?? "",
    slug: initialProduct?.slug ?? "",
    shortDescription: initialProduct?.short_description ?? "",
    description: initialProduct?.description ?? "",
    brand: initialProduct?.brand ?? "Nube",
    firmness: initialProduct?.firmness?.toString() ?? "",
    coreType: initialProduct?.core_type ?? "",
    tags: (initialProduct?.tags ?? []).join(", "),
    specs:
      initialProduct?.specs && initialProduct.specs.length > 0
        ? initialProduct.specs
        : ([{ label: "", value: "" }] as Spec[]),
    isBundle: initialProduct?.is_bundle ?? false,
    status: initialProduct?.status || (isEdit ? "active" : "draft"),
    featured: initialProduct?.featured ?? false,
    metaTitle: initialProduct?.meta_title ?? "",
    metaDescription: initialProduct?.meta_description ?? "",
  });
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const [variantEditor, setVariantEditor] = useState<string | "new" | null>(
    null,
  );
  const [imageUrl, setImageUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [deleteImageId, setDeleteImageId] = useState<string | null>(null);
  const [deletingImage, setDeletingImage] = useState(false);

  function update<K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateName(value: string) {
    setForm((current) => ({
      ...current,
      name: value,
      slug: slugTouched ? current.slug : slugify(value),
    }));
  }

  function updateSpec(index: number, key: keyof Spec, value: string) {
    setForm((current) => ({
      ...current,
      specs: current.specs.map((spec, itemIndex) =>
        itemIndex === index ? { ...spec, [key]: value } : spec,
      ),
    }));
  }

  function removeSpec(index: number) {
    setForm((current) => ({
      ...current,
      specs: current.specs.filter((_, itemIndex) => itemIndex !== index),
    }));
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = {
        category_id: form.categoryId,
        name: form.name.trim(),
        slug: (form.slug || slugify(form.name)).trim(),
        short_description: form.shortDescription.trim(),
        description: form.description.trim(),
        brand: form.brand.trim(),
        firmness: form.firmness ? Number(form.firmness) : null,
        core_type: form.coreType,
        tags: form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        specs: form.specs.filter(
          (spec) => spec.label.trim() && spec.value.trim(),
        ),
        is_bundle: form.isBundle,
        status: form.status,
        featured: form.featured,
        meta_title: form.metaTitle.trim(),
        meta_description: form.metaDescription.trim(),
      };

      if (initialProduct) {
        await adminUpdateProduct(initialProduct.id, payload);
        setSuccess("Producto actualizado.");
        router.refresh();
      } else {
        const created = await adminCreateProduct(payload);
        router.push(`/admin/productos/${created.id}`);
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "No pudimos guardar el producto.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleArchive() {
    if (!initialProduct) return;
    setLoading(true);
    setError(null);
    try {
      await adminArchiveProduct(initialProduct.id);
      setArchiveOpen(false);
      router.push("/admin/productos");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "No pudimos archivar el producto.",
      );
      setArchiveOpen(false);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddImage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!initialProduct) return;
    setImageLoading(true);
    setImageError(null);
    try {
      await adminAddImage(initialProduct.id, {
        source_type: "drive",
        source_url: imageUrl.trim(),
        alt: imageAlt.trim() || initialProduct.name,
        sort_order: initialProduct.images?.length ?? 0,
      });
      setImageUrl("");
      setImageAlt("");
      router.refresh();
    } catch (err) {
      setImageError(
        err instanceof ApiError
          ? err.message
          : "No pudimos agregar la imagen.",
      );
    } finally {
      setImageLoading(false);
    }
  }

  async function handleDeleteImage() {
    if (!initialProduct || !deleteImageId) return;
    setDeletingImage(true);
    setImageError(null);
    try {
      await adminDeleteImage(initialProduct.id, deleteImageId);
      setDeleteImageId(null);
      router.refresh();
    } catch (err) {
      setImageError(
        err instanceof ApiError
          ? err.message
          : "No pudimos eliminar la imagen.",
      );
      setDeleteImageId(null);
    } finally {
      setDeletingImage(false);
    }
  }

  const variants = initialProduct?.variants ?? [];
  const images = initialProduct?.images ?? [];
  const tabs: { id: Tab; label: string; count?: number; disabled?: boolean }[] = [
    { id: "general", label: "General" },
    {
      id: "variants",
      label: "Variantes",
      count: variants.length,
      disabled: !initialProduct,
    },
    {
      id: "images",
      label: "Imágenes",
      count: images.length,
      disabled: !initialProduct,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/admin/productos"
            className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo hover:underline"
          >
            ← Productos
          </Link>
          <h1 className="mt-1 font-display text-4xl leading-tight text-bosque">
            {isEdit ? initialProduct?.name : "Nuevo producto"}
          </h1>
          <p className="mt-1 text-sm text-tinta-suave">
            {isEdit
              ? "Edita la información, variantes e imágenes del producto."
              : "Primero crea el producto. Después agrega variantes e imágenes."}
          </p>
        </div>
        {isEdit ? (
          <Badge
            variant={
              form.status === "active"
                ? "success"
                : form.status === "draft"
                  ? "mustard"
                  : "sand"
            }
          >
            {form.status === "active"
              ? "Activo"
              : form.status === "draft"
                ? "Borrador"
                : "Archivado"}
          </Badge>
        ) : null}
      </div>

      {initialProduct ? (
        <div className="flex flex-wrap gap-2 border-b border-borde pb-2">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={item.disabled}
              onClick={() => setTab(item.id)}
              className={cn(
                "inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-bold transition-colors",
                tab === item.id
                  ? "bg-bosque text-crema"
                  : "text-tinta-suave hover:bg-arena",
                item.disabled && "cursor-not-allowed opacity-40",
              )}
            >
              {item.id === "general" ? (
                <Settings2 className="size-4" />
              ) : item.id === "variants" ? (
                <Layers3 className="size-4" />
              ) : (
                <ImagePlus className="size-4" />
              )}
              {item.label}
              {typeof item.count === "number" ? (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px]",
                    tab === item.id
                      ? "bg-crema/20 text-crema"
                      : "bg-arena text-bosque",
                  )}
                >
                  {item.count}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}

      {tab === "general" ? (
        <form
          onSubmit={handleSave}
          className="rounded-card border border-borde bg-papel p-5 shadow-sm sm:p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="product-name" className={labelClass}>
                Nombre *
              </label>
              <input
                id="product-name"
                value={form.name}
                onChange={(event) => updateName(event.target.value)}
                required
                className={inputClass}
                placeholder="Colchón Ortopédico Comfort"
              />
            </div>
            <div>
              <label htmlFor="product-slug" className={labelClass}>
                Slug *
              </label>
              <input
                id="product-slug"
                value={form.slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  update("slug", event.target.value);
                }}
                required
                className={inputClass}
                placeholder="colchon-ortopedico-comfort"
              />
            </div>
            <div>
              <label htmlFor="product-category" className={labelClass}>
                Categoría *
              </label>
              <select
                id="product-category"
                value={form.categoryId}
                onChange={(event) => update("categoryId", event.target.value)}
                required
                className={inputClass}
              >
                <option value="">Elige una categoría</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              {categories.length === 0 ? (
                <p className="mt-1 text-[11px] text-error">
                  Crea una categoría primero en{" "}
                  <Link href="/admin/categorias" className="underline">
                    Categorías
                  </Link>
                  .
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="product-brand" className={labelClass}>
                Marca
              </label>
              <input
                id="product-brand"
                value={form.brand}
                onChange={(event) => update("brand", event.target.value)}
                className={inputClass}
                placeholder="Nube"
              />
            </div>
            <div>
              <label htmlFor="product-status" className={labelClass}>
                Estado
              </label>
              <select
                id="product-status"
                value={form.status}
                onChange={(event) => update("status", event.target.value)}
                className={inputClass}
              >
                <option value="active">Activo (visible)</option>
                <option value="draft">Borrador</option>
                <option value="archived">Archivado</option>
              </select>
            </div>
            <div>
              <label htmlFor="product-core" className={labelClass}>
                Tipo de núcleo
              </label>
              <select
                id="product-core"
                value={form.coreType}
                onChange={(event) => update("coreType", event.target.value)}
                className={inputClass}
              >
                <option value="">No aplica</option>
                <option value="espuma">Espuma</option>
                <option value="resortes">Resortes</option>
                <option value="resortes_pocket">Resortes pocket</option>
                <option value="hibrido">Híbrido</option>
              </select>
            </div>
            <div>
              <label htmlFor="product-firmness" className={labelClass}>
                Firmeza (1 a 10)
              </label>
              <input
                id="product-firmness"
                type="number"
                min={1}
                max={10}
                value={form.firmness}
                onChange={(event) => update("firmness", event.target.value)}
                className={inputClass}
                placeholder="8"
              />
            </div>
            <div>
              <label htmlFor="product-tags" className={labelClass}>
                Etiquetas (separadas por coma)
              </label>
              <input
                id="product-tags"
                value={form.tags}
                onChange={(event) => update("tags", event.target.value)}
                className={inputClass}
                placeholder="ortopedico, resortes, firme"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="product-short" className={labelClass}>
                Descripción corta
              </label>
              <textarea
                id="product-short"
                value={form.shortDescription}
                onChange={(event) =>
                  update("shortDescription", event.target.value)
                }
                rows={2}
                maxLength={300}
                className="w-full rounded-lg border border-borde bg-papel px-3.5 py-2.5 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
                placeholder="Soporte firme con resortes pocket."
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="product-description" className={labelClass}>
                Descripción completa
              </label>
              <textarea
                id="product-description"
                value={form.description}
                onChange={(event) =>
                  update("description", event.target.value)
                }
                rows={5}
                className="w-full rounded-lg border border-borde bg-papel px-3.5 py-2.5 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
                placeholder="Materiales, cuidados, recomendaciones…"
              />
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between gap-3">
              <p className={labelClass}>Especificaciones</p>
              <button
                type="button"
                onClick={() =>
                  update("specs", [...form.specs, { label: "", value: "" }])
                }
                className="inline-flex items-center gap-1 text-[11px] font-bold text-ladrillo"
              >
                <Plus className="size-3.5" />
                Agregar
              </button>
            </div>
            <div className="space-y-2">
              {form.specs.map((spec, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    value={spec.label}
                    onChange={(event) =>
                      updateSpec(index, "label", event.target.value)
                    }
                    placeholder="Altura"
                    className={inputClass}
                    aria-label={`Etiqueta de especificación ${index + 1}`}
                  />
                  <input
                    value={spec.value}
                    onChange={(event) =>
                      updateSpec(index, "value", event.target.value)
                    }
                    placeholder="28 cm"
                    className={inputClass}
                    aria-label={`Valor de especificación ${index + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => removeSpec(index)}
                    aria-label="Eliminar especificación"
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-tinta-suave hover:bg-arena hover:text-error"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-4 text-xs font-semibold text-bosque">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(event) => update("featured", event.target.checked)}
                className="size-4 accent-ladrillo"
              />
              Destacado en la tienda
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isBundle}
                onChange={(event) => update("isBundle", event.target.checked)}
                className="size-4 accent-ladrillo"
              />
              Es un combo
            </label>
          </div>

          <details className="mt-5 rounded-lg border border-borde bg-crema p-3">
            <summary className="cursor-pointer text-xs font-bold text-bosque">
              SEO y metadatos
            </summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="product-meta-title" className={labelClass}>
                  Título SEO
                </label>
                <input
                  id="product-meta-title"
                  value={form.metaTitle}
                  onChange={(event) => update("metaTitle", event.target.value)}
                  className={inputClass}
                  placeholder="Colchón ortopédico en Armenia"
                />
              </div>
              <div>
                <label htmlFor="product-meta-description" className={labelClass}>
                  Descripción SEO
                </label>
                <input
                  id="product-meta-description"
                  value={form.metaDescription}
                  onChange={(event) =>
                    update("metaDescription", event.target.value)
                  }
                  className={inputClass}
                  placeholder="Soporte firme con entrega local."
                />
              </div>
            </div>
          </details>

          {error ? (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-error/5 p-3 text-sm font-semibold text-error"
            >
              {error}
            </p>
          ) : null}
          {success ? (
            <p className="mt-4 rounded-lg bg-exito/10 p-3 text-sm font-semibold text-exito">
              {success}
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-borde pt-4">
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" />
                  Guardando…
                </>
              ) : (
                <>
                  <Save className="size-4" />
                  {isEdit ? "Guardar cambios" : "Crear producto"}
                </>
              )}
            </Button>
            <Link
              href="/admin/productos"
              className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-bold text-tinta-suave hover:bg-arena"
            >
              Cancelar
            </Link>
            {initialProduct ? (
              <button
                type="button"
                onClick={() => setArchiveOpen(true)}
                className="ml-auto inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-bold text-error hover:bg-error/5"
              >
                <Trash2 className="size-4" />
                Archivar producto
              </button>
            ) : null}
          </div>
        </form>
      ) : null}

      {tab === "variants" && initialProduct ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl text-bosque">Variantes</h2>
              <p className="text-xs text-tinta-suave">
                Cada medida o configuración con su propio precio y stock.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => setVariantEditor("new")}
            >
              <Plus className="size-4" />
              Nueva variante
            </Button>
          </div>

          {variantEditor === "new" ? (
            <VariantForm
              productId={initialProduct.id}
              isBundle={initialProduct.is_bundle}
              componentOptions={componentOptions}
              onClose={() => setVariantEditor(null)}
            />
          ) : null}

          {variantEditor && variantEditor !== "new"
            ? (() => {
                const variant = variants.find(
                  (item) => item.id === variantEditor,
                );
                if (!variant) return null;
                return (
                  <VariantForm
                    productId={initialProduct.id}
                    variant={variant}
                    isBundle={initialProduct.is_bundle}
                    initialComponents={(initialProduct.bundle_components ?? [])
                      .filter(
                        (component) =>
                          component.bundle_variant_id === variant.id,
                      )
                      .map((component) => ({
                        component_variant_id: component.component_variant_id,
                        quantity: component.quantity,
                      }))}
                    componentOptions={componentOptions}
                    onClose={() => setVariantEditor(null)}
                  />
                );
              })()
            : null}

          {variants.length === 0 ? (
            <div className="rounded-card border border-dashed border-borde bg-papel/60 px-5 py-10 text-center">
              <Package className="mx-auto size-7 text-ladrillo" />
              <p className="mt-2 font-display text-xl text-bosque">
                Este producto no tiene variantes.
              </p>
              <p className="mt-1 text-sm text-tinta-suave">
                Agrega al menos una para que pueda venderse.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-card border border-borde bg-papel">
              <div className="hidden grid-cols-[1.4fr_1fr_1fr_0.7fr_0.7fr_auto] gap-3 bg-arena/40 px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.1em] text-tinta-suave sm:grid">
                <span>Variante</span>
                <span>SKU</span>
                <span>Precio</span>
                <span>Stock</span>
                <span>Estado</span>
                <span />
              </div>
              {variants.map((variant) => (
                <div
                  key={variant.id}
                  className="grid gap-2 border-t border-borde px-4 py-3 text-sm sm:grid-cols-[1.4fr_1fr_1fr_0.7fr_0.7fr_auto] sm:items-center sm:gap-3"
                >
                  <div>
                    <p className="font-semibold text-bosque">{variant.name}</p>
                    <p className="text-[11px] text-tinta-suave">
                      {variant.size_label || "Sin medida"} ·{" "}
                      {variant.shipping_class}
                    </p>
                  </div>
                  <span className="text-xs text-tinta-suave">{variant.sku}</span>
                  <span className="price-tabular font-bold text-ladrillo">
                    {formatCOP(variant.price_cop)}
                  </span>
                  <span
                    className={
                      variant.stock_quantity === 0
                        ? "font-bold text-error"
                        : "font-semibold text-bosque"
                    }
                  >
                    {variant.stock_quantity}
                  </span>
                  <Badge
                    variant={variant.active ? "success" : "sand"}
                    className="justify-self-start"
                  >
                    {variant.active ? "Activa" : "Archivada"}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => setVariantEditor(variant.id)}
                    className="justify-self-start rounded-lg px-2.5 py-1.5 text-xs font-bold text-bosque hover:bg-arena sm:justify-self-end"
                  >
                    Editar
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {tab === "images" && initialProduct ? (
        <div className="space-y-4">
          <div>
            <h2 className="font-display text-2xl text-bosque">Imágenes</h2>
            <p className="text-xs text-tinta-suave">
              Pega el enlace público de Google Drive. El backend valida y cachea
              la imagen.
            </p>
          </div>

          <form
            onSubmit={handleAddImage}
            className="rounded-card border border-borde bg-papel p-4 shadow-sm"
          >
            <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr_auto] sm:items-end">
              <div>
                <label htmlFor="image-url" className={labelClass}>
                  Enlace de Drive *
                </label>
                <input
                  id="image-url"
                  value={imageUrl}
                  onChange={(event) => setImageUrl(event.target.value)}
                  required
                  className={inputClass}
                  placeholder="https://drive.google.com/file/d/…/view"
                />
              </div>
              <div>
                <label htmlFor="image-alt" className={labelClass}>
                  Texto alternativo
                </label>
                <input
                  id="image-alt"
                  value={imageAlt}
                  onChange={(event) => setImageAlt(event.target.value)}
                  className={inputClass}
                  placeholder="Colchón de frente"
                />
              </div>
              <Button type="submit" disabled={imageLoading}>
                {imageLoading ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" />
                    Agregando…
                  </>
                ) : (
                  <>
                    <ImagePlus className="size-4" />
                    Agregar
                  </>
                )}
              </Button>
            </div>
            {imageError ? (
              <p role="alert" className="mt-3 rounded-lg bg-error/5 p-2.5 text-xs font-semibold text-error">
                {imageError}
              </p>
            ) : null}
          </form>

          {images.length === 0 ? (
            <p className="rounded-card border border-dashed border-borde bg-papel/60 px-5 py-8 text-center text-sm text-tinta-suave">
              Este producto todavía no tiene imágenes.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {images.map((image) => (
                <div
                  key={image.id}
                  className="overflow-hidden rounded-card border border-borde bg-papel"
                >
                  <div className="aspect-[4/5] bg-arena">
                    <img
                      src={image.url_600}
                      alt={image.alt}
                      className="size-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 p-2.5">
                    <p className="truncate text-[11px] text-tinta-suave">
                      {image.alt}
                    </p>
                    <button
                      type="button"
                      onClick={() => setDeleteImageId(image.id)}
                      aria-label={`Eliminar ${image.alt}`}
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-tinta-suave hover:bg-arena hover:text-error"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <ConfirmDialog
            open={Boolean(deleteImageId)}
            title="Eliminar imagen"
            description="La imagen dejará de mostrarse en la tienda. Puedes volver a agregarla con el mismo enlace de Drive."
            confirmLabel="Eliminar"
            danger
            pending={deletingImage}
            onConfirm={handleDeleteImage}
            onCancel={() => setDeleteImageId(null)}
          />
        </div>
      ) : null}

      <ConfirmDialog
        open={archiveOpen}
        title="Archivar producto"
        description="El producto dejará de mostrarse en la tienda. No se borra si tiene pedidos históricos."
        confirmLabel="Archivar"
        danger
        pending={loading}
        onConfirm={handleArchive}
        onCancel={() => setArchiveOpen(false)}
      />
    </div>
  );
}
