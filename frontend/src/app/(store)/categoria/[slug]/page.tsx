import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView } from "@/components/store/catalog-view";
import { EmptyState } from "@/components/store/empty-state";
import { Container } from "@/components/ui/container";
import { loadCategories, type CatalogSearchParams } from "@/lib/catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await loadCategories();
  const category =
    result.status === "ok"
      ? result.data.find((item) => item.slug === slug)
      : undefined;

  if (!category) {
    return { title: "Categoría" };
  }

  return {
    title: category.name,
    description:
      category.description ||
      `${category.name} con entrega local en Armenia, Quindío y municipios cercanos.`,
    alternates: { canonical: `/categoria/${category.slug}` },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<CatalogSearchParams>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const result = await loadCategories();

  if (result.status !== "ok") {
    return (
      <Container className="py-16">
        <EmptyState
          icon={<span className="font-display text-2xl">!</span>}
          title="No pudimos cargar esta categoría."
          description="Estamos teniendo un problema momentáneo para consultar el catálogo. Intenta de nuevo en unos segundos."
          action={{
            href: `/categoria/${slug}`,
            label: "Intentar de nuevo",
          }}
        />
      </Container>
    );
  }

  const category = result.data.find((item) => item.slug === slug);
  if (!category) notFound();

  return (
    <CatalogView
      basePath={`/categoria/${category.slug}`}
      params={query}
      eyebrow="Categoría"
      title={
        <>
          {category.name}
          <span className="block text-ladrillo">para tu descanso.</span>
        </>
      }
      description={
        category.description ||
        "Productos seleccionados para dormir rico, con entrega local en Armenia y municipios cercanos."
      }
      lockedCategory={category}
    />
  );
}
