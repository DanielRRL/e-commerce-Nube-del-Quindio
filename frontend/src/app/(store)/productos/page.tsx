import type { Metadata } from "next";
import { CatalogView } from "@/components/store/catalog-view";
import type { CatalogSearchParams } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Colchones, bases cama y combos",
  description:
    "Explora colchones, bases cama, combos y almohadas con entrega local en Armenia, Quindío y municipios cercanos.",
  alternates: { canonical: "/productos" },
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const params = await searchParams;

  return (
    <CatalogView
      basePath="/productos"
      params={params}
      eyebrow="Catálogo"
      title="Encuentra tu descanso."
      description="Colchones, bases cama, combos y almohadas con disponibilidad real. Filtra por medida, firmeza o precio y arma tu pedido."
    />
  );
}
