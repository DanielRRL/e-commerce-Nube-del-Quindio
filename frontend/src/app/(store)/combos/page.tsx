import type { Metadata } from "next";
import { CatalogView } from "@/components/store/catalog-view";
import type { CatalogSearchParams } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Combos de descanso",
  description:
    "Combos de colchón, base cama y almohadas con precio especial y entrega local en Armenia y municipios cercanos del Quindío.",
  alternates: { canonical: "/combos" },
};

export default async function CombosPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const params = await searchParams;

  return (
    <CatalogView
      basePath="/combos"
      params={params}
      eyebrow="Todo en uno"
      title="Combos para dormir mejor."
      description="Colchón, base y almohadas en un solo pedido. Validamos la disponibilidad de cada pieza antes de confirmar."
      bundleOnly
      showFilters={false}
      showSearch={false}
    />
  );
}
