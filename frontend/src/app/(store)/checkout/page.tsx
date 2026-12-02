import type { Metadata } from "next";
import { CheckoutView } from "@/components/store/checkout-view";
import { PageHeader } from "@/components/store/page-header";
import { getDeliveryZones } from "@/lib/api";
import { firstParam, type CatalogSearchParams } from "@/lib/catalog";
import { loadStoreSettings } from "@/lib/store-settings";
import type { DeliveryZone } from "@/types/api";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const params = await searchParams;
  const [settings, zonesResult] = await Promise.all([
    loadStoreSettings(),
    getDeliveryZones()
      .then((response) => ({ ok: true as const, data: response.data ?? [] }))
      .catch(() => ({ ok: false as const, data: [] as DeliveryZone[] })),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Checkout"
        title="Confirma tu pedido."
        description="Revisa tus datos, elige entrega o recogida y crea el pedido. Todavía no se cobra nada: primero confirmamos disponibilidad y pago contigo."
      />
      <CheckoutView
        zones={zonesResult.data}
        zonesError={!zonesResult.ok}
        settings={settings}
        utm={{
          source: firstParam(params.utm_source) || undefined,
          medium: firstParam(params.utm_medium) || undefined,
          campaign: firstParam(params.utm_campaign) || undefined,
        }}
      />
    </>
  );
}
