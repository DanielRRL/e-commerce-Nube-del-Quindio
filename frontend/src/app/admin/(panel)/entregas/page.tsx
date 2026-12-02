import type { Metadata } from "next";
import { AlertTriangle, MapPin, Truck } from "lucide-react";
import { ZonesEditor } from "@/components/admin/zones-editor";
import { ButtonLink } from "@/components/ui/button";
import { adminServerFetch } from "@/lib/admin-server";
import type { DeliveryZone } from "@/types/api";

export const metadata: Metadata = {
  title: "Entregas",
};

export default async function AdminDeliveryPage() {
  let zones: DeliveryZone[] = [];
  let failed = false;
  try {
    const response = await adminServerFetch<{ data: DeliveryZone[] }>(
      "/api/v1/admin/delivery-zones",
    );
    zones = response.data ?? [];
  } catch {
    failed = true;
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
          Logística
        </p>
        <h1 className="mt-1 font-display text-4xl leading-tight text-bosque">
          Entregas
        </h1>
        <p className="mt-2 text-sm text-tinta-suave">
          Municipios, tarifas base, recargo voluminoso y envío gratis.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-card border border-borde bg-papel p-4 shadow-sm">
          <MapPin className="size-5 text-ladrillo" />
          <p className="mt-3 font-display text-3xl leading-none text-bosque">
            {zones.filter((zone) => zone.active).length}
          </p>
          <p className="mt-1 text-xs font-semibold text-tinta-suave">
            Zonas activas
          </p>
        </div>
        <div className="rounded-card border border-borde bg-papel p-4 shadow-sm">
          <Truck className="size-5 text-ladrillo" />
          <p className="mt-3 font-display text-3xl leading-none text-bosque">
            {zones.length}
          </p>
          <p className="mt-1 text-xs font-semibold text-tinta-suave">
            Zonas configuradas
          </p>
        </div>
      </div>

      {failed ? (
        <div className="rounded-card border border-error/30 bg-papel p-8 text-center">
          <AlertTriangle className="mx-auto size-7 text-error" />
          <h2 className="mt-3 font-display text-2xl text-bosque">
            No pudimos cargar las zonas.
          </h2>
          <ButtonLink href="/admin/entregas" className="mt-4">
            Reintentar
          </ButtonLink>
        </div>
      ) : (
        <ZonesEditor zones={zones} />
      )}
    </div>
  );
}
