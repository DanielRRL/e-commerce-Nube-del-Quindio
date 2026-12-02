import { MapPin, MessageCircle, Truck } from "lucide-react";
import { PageHeader } from "@/components/store/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { loadStoreSettings } from "@/lib/store-settings";
import { whatsappLink } from "@/lib/whatsapp";

const coverage = [
  "Armenia",
  "Calarcá",
  "Circasia",
  "Montenegro",
  "La Tebaida",
  "Quimbaya",
  "Filandia",
];

export default async function ShippingPage() {
  const store = await loadStoreSettings();

  return (
    <>
      <PageHeader
        eyebrow="Entrega local"
        title="Llegamos a tu casa, no a una bodega lejana."
        description="Entregamos en Armenia y municipios cercanos del Quindío. La tarifa se calcula en el checkout según tu municipio y el tipo de producto."
      />
      <Container className="grid gap-8 py-12 lg:grid-cols-[1fr_0.8fr]">
        <div className="rounded-card border border-borde bg-papel p-6 shadow-warm">
          <h2 className="font-display text-3xl text-bosque">Cobertura inicial</h2>
          <p className="mt-3 text-sm leading-relaxed text-tinta-suave">
            Si tu municipio no aparece, escríbenos y cotizamos la entrega.
          </p>
          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {coverage.map((city) => (
              <li
                key={city}
                className="flex items-center gap-2 rounded-lg bg-arena/35 px-3 py-2.5 text-sm font-semibold text-bosque"
              >
                <MapPin className="size-4 text-ladrillo" />
                {city}
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4">
          <div className="rounded-card border border-borde bg-crema p-6">
            <Truck className="size-6 text-ladrillo" />
            <h3 className="mt-4 font-display text-2xl text-bosque">
              Entrega coordinada
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-tinta-suave">
              Confirmamos disponibilidad, fecha y condiciones por WhatsApp antes
              de despachar.
            </p>
          </div>
          <div className="rounded-card border border-borde bg-crema p-6">
            <h3 className="font-display text-2xl text-bosque">
              Productos voluminosos
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-tinta-suave">
              Bases enteras, divididas o productos que requieren armado pueden
              tener recargo y coordinación especial.
            </p>
          </div>
          <ButtonLink
            href={whatsappLink(
              "Hola, quiero cotizar la entrega en mi municipio.",
              store.whatsapp_number,
            )}
            target="_blank"
            rel="noreferrer"
            className="w-full"
          >
            <MessageCircle className="size-4" />
            Cotizar mi entrega
          </ButtonLink>
        </div>
      </Container>
    </>
  );
}
