import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, PackageCheck, Sparkles } from "lucide-react";
import { Breadcrumbs, BreadcrumbsJsonLd } from "@/components/store/breadcrumbs";
import { EmptyState } from "@/components/store/empty-state";
import { ProductGallery } from "@/components/store/product-gallery";
import { ProductGrid } from "@/components/store/product-grid";
import { ProductPurchase } from "@/components/store/product-purchase";
import { Container } from "@/components/ui/container";
import { loadProduct } from "@/lib/catalog";
import { formatCOP } from "@/lib/money";
import { SITE } from "@/lib/site";
import type { Product } from "@/types/api";

function absoluteUrl(path: string) {
  return path.startsWith("http") ? path : `${SITE.url}${path}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await loadProduct(slug);

  if (result.status !== "ok") {
    return { title: "Producto" };
  }

  const product = result.data;
  const title = product.meta_title
    ? { absolute: product.meta_title }
    : product.name;
  const description =
    product.meta_description ||
    product.short_description ||
    `${product.name} con entrega local en Armenia, Quindío y municipios cercanos.`;
  const image = product.images?.[0]?.url_1200;

  return {
    title,
    description,
    alternates: { canonical: `/producto/${product.slug}` },
    openGraph: {
      type: "website",
      title: `${product.name} | ${SITE.name}`,
      description,
      url: `/producto/${product.slug}`,
      images: image
        ? [{ url: image, alt: product.images[0]?.alt || product.name }]
        : undefined,
    },
  };
}

function ProductJsonLd({ product }: { product: Product }) {
  const variants = (product.variants ?? []).filter((variant) => variant.active);
  const prices = variants.map((variant) => variant.price_cop);
  const available = variants.some((variant) => variant.available);

  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description:
      product.meta_description ||
      product.short_description ||
      product.description,
    sku: variants[0]?.sku,
    brand: {
      "@type": "Brand",
      name: product.brand || SITE.name,
    },
    category: product.category?.name,
    url: `${SITE.url}/producto/${product.slug}`,
    image: (product.images ?? []).map((image) => absoluteUrl(image.url_1600)),
    ...(prices.length > 0
      ? {
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "COP",
            lowPrice: Math.min(...prices),
            highPrice: Math.max(...prices),
            offerCount: prices.length,
            availability: available
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
            url: `${SITE.url}/producto/${product.slug}`,
          },
        }
      : {}),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await loadProduct(slug);

  if (result.status === "not_found") notFound();

  if (result.status === "error") {
    return (
      <Container className="py-16">
        <EmptyState
          icon={<span className="font-display text-2xl">!</span>}
          title="No pudimos cargar este producto."
          description="Puede ser un problema momentáneo de conexión. Intenta de nuevo o escríbenos y te ayudamos con la información y la disponibilidad."
          action={{ href: `/producto/${slug}`, label: "Intentar de nuevo" }}
          secondary={
            <Link
              href="/productos"
              className="text-sm font-bold text-ladrillo underline"
            >
              Volver al catálogo
            </Link>
          }
        />
      </Container>
    );
  }

  const product = result.data;
  const crumbs = [
    { href: `/categoria/${product.category.slug}`, label: product.category.name },
    { href: `/producto/${product.slug}`, label: product.name },
  ];
  const bundleComponents = product.bundle_components ?? [];
  const specs = [
    ...(product.brand
      ? [{ label: "Marca", value: product.brand }]
      : []),
    ...(product.firmness
      ? [{ label: "Firmeza", value: `${product.firmness} / 10` }]
      : []),
    ...(product.core_type
      ? [{ label: "Núcleo", value: product.core_type.replaceAll("_", " ") }]
      : []),
    ...(product.specs ?? []),
  ];
  const related = product.related ?? [];

  return (
    <>
      <BreadcrumbsJsonLd items={crumbs} />
      <ProductJsonLd product={product} />

      <Container className="py-6">
        <Breadcrumbs items={crumbs} />
      </Container>

      <Container className="grid items-start gap-10 pb-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
        <ProductGallery
          key={product.id}
          images={product.images ?? []}
          name={product.name}
        />
        <ProductPurchase
          key={product.id}
          product={product}
          siteUrl={SITE.url}
        />
      </Container>

      <section className="border-y border-borde/70 bg-papel/60 py-14">
        <Container className="grid items-start gap-6 lg:grid-cols-2">
          <div className="rounded-card border border-borde bg-papel p-6 sm:p-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
              La historia
            </p>
            <h2 className="mt-2 font-display text-3xl text-bosque">
              Sobre este producto
            </h2>
            <div className="prose-warm mt-4 text-sm">
              {product.description ? (
                <p className="whitespace-pre-line">{product.description}</p>
              ) : (
                <p>
                  {product.short_description ||
                    "Escríbenos y te contamos todo sobre materiales, medidas y cuidado."}
                </p>
              )}
            </div>
            {(product.tags ?? []).length > 0 ? (
              <div className="mt-5 flex flex-wrap gap-1.5">
                {product.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-arena/70 px-2.5 py-1 text-[11px] font-semibold text-bosque"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          <div className="rounded-card border border-borde bg-papel p-6 sm:p-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
              Ficha técnica
            </p>
            <h2 className="mt-2 font-display text-3xl text-bosque">
              Lo que debes saber
            </h2>
            {specs.length > 0 ? (
              <dl className="mt-5 divide-y divide-borde">
                {specs.map((spec) => (
                  <div
                    key={`${spec.label}-${spec.value}`}
                    className="flex items-baseline justify-between gap-4 py-2.5 text-sm"
                  >
                    <dt className="text-tinta-suave">{spec.label}</dt>
                    <dd className="text-right font-semibold text-bosque">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-tinta-suave">
                Las especificaciones detalladas se confirman con un asesor según
                la medida elegida.
              </p>
            )}
          </div>
        </Container>

        {bundleComponents.length > 0 ? (
          <Container className="mt-6">
            <div className="rounded-card border border-borde bg-arena/45 p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex size-11 items-center justify-center rounded-xl bg-bosque text-crema">
                  <Sparkles className="size-5" />
                </span>
                <div>
                  <h2 className="font-display text-2xl text-bosque">
                    Este combo incluye
                  </h2>
                  <p className="text-sm text-tinta-suave">
                    Cada pieza descuenta su propio inventario.
                  </p>
                </div>
                {product.savings_cop ? (
                  <span className="ml-auto rounded-full bg-mostaza px-3 py-1.5 text-xs font-bold text-cafe">
                    Ahorras {formatCOP(product.savings_cop)}
                  </span>
                ) : null}
              </div>
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                {bundleComponents.map((component) => (
                  <li
                    key={`${component.bundle_variant_id}-${component.component_variant_id}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-borde bg-papel px-4 py-3 text-sm"
                  >
                    <span className="flex items-center gap-2 font-semibold text-bosque">
                      <PackageCheck className="size-4 text-ladrillo" />
                      {component.quantity} × {component.component_name}
                    </span>
                    <span className="text-xs text-tinta-suave">
                      {component.component_sku}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Container>
        ) : null}
      </section>

      {related.length > 0 ? (
        <section className="py-14">
          <Container>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
                  Sigue mirando
                </p>
                <h2 className="mt-2 font-display text-3xl text-bosque sm:text-4xl">
                  También te puede gustar.
                </h2>
              </div>
              <Link
                href={`/categoria/${product.category.slug}`}
                className="inline-flex items-center gap-1 text-sm font-bold text-ladrillo hover:underline"
              >
                Ver {product.category.name.toLowerCase()}
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <ProductGrid products={related} columns={4} />
          </Container>
        </section>
      ) : null}
    </>
  );
}
