import type { Metadata } from "next";
import { AlertTriangle } from "lucide-react";
import { SettingsForm } from "@/components/admin/settings-form";
import { ButtonLink } from "@/components/ui/button";
import { adminServerFetch } from "@/lib/admin-server";
import type { StoreSettings } from "@/types/api";

export const metadata: Metadata = {
  title: "Configuración",
};

export default async function AdminSettingsPage() {
  let settings: StoreSettings | null = null;
  try {
    settings = await adminServerFetch<StoreSettings>(
      "/api/v1/admin/settings",
    );
  } catch {
    settings = null;
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
          Tienda
        </p>
        <h1 className="mt-1 font-display text-4xl leading-tight text-bosque">
          Configuración
        </h1>
        <p className="mt-2 text-sm text-tinta-suave">
          Datos de contacto, anuncios, pagos y estado de la tienda.
        </p>
      </div>

      {settings ? (
        <SettingsForm initial={settings} />
      ) : (
        <div className="rounded-card border border-error/30 bg-papel p-8 text-center">
          <AlertTriangle className="mx-auto size-7 text-error" />
          <h2 className="mt-3 font-display text-2xl text-bosque">
            No pudimos cargar la configuración.
          </h2>
          <ButtonLink href="/admin/configuracion" className="mt-4">
            Reintentar
          </ButtonLink>
        </div>
      )}
    </div>
  );
}
