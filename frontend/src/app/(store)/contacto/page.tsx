import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PageHeader } from "@/components/store/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { formatPhoneCO } from "@/lib/checkout";
import { SITE } from "@/lib/site";
import { loadStoreSettings } from "@/lib/store-settings";
import { whatsappLink } from "@/lib/whatsapp";

export default async function ContactPage() {
  const store = await loadStoreSettings();

  return (
    <>
      <PageHeader
        eyebrow="Hablemos"
        title="Estamos cerca, como debe ser."
        description="Escríbenos por WhatsApp o visítanos. Te ayudamos con medidas, disponibilidad, pagos y entregas."
      />
      <Container className="grid gap-8 py-12 lg:grid-cols-[1fr_0.9fr]">
        <div className="space-y-4">
          <a
            href={whatsappLink(
              "Hola, quiero asesoría de Nube Quindío.",
              store.whatsapp_number,
            )}
            target="_blank"
            rel="noreferrer"
            className="block rounded-card border border-borde bg-bosque p-6 text-crema shadow-warm transition-transform hover:-translate-y-0.5"
          >
            <MessageCircle className="size-6 text-mostaza" />
            <h2 className="mt-4 font-display text-3xl">WhatsApp</h2>
            <p className="mt-2 text-sm text-crema/75">
              La forma más rápida de resolver una duda.
            </p>
            <p className="mt-4 text-sm font-bold">{formatPhoneCO(store.phone || SITE.phone)}</p>
          </a>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-card border border-borde bg-papel p-5">
              <Phone className="size-5 text-ladrillo" />
              <h3 className="mt-3 font-display text-xl text-bosque">Teléfono</h3>
              <p className="mt-1 text-sm text-tinta-suave">
                {formatPhoneCO(store.phone || SITE.phone)}
              </p>
            </div>
            <div className="rounded-card border border-borde bg-papel p-5">
              <Mail className="size-5 text-ladrillo" />
              <h3 className="mt-3 font-display text-xl text-bosque">Correo</h3>
              <p className="mt-1 break-all text-sm text-tinta-suave">
                {store.email || SITE.email}
              </p>
            </div>
            <div className="rounded-card border border-borde bg-papel p-5">
              <MapPin className="size-5 text-ladrillo" />
              <h3 className="mt-3 font-display text-xl text-bosque">Ubicación</h3>
              <p className="mt-1 text-sm text-tinta-suave">
                {store.address || SITE.address}
              </p>
            </div>
            <div className="rounded-card border border-borde bg-papel p-5">
              <Clock className="size-5 text-ladrillo" />
              <h3 className="mt-3 font-display text-xl text-bosque">Horario</h3>
              <p className="mt-1 text-sm text-tinta-suave">
                {store.opening_hours || "Lun–Sáb · 9:00 a.m. – 6:00 p.m."}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-card border border-borde bg-arena p-6">
          <h2 className="font-display text-2xl text-bosque">
            ¿Prefieres que te llamemos?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-tinta-suave">
            Déjanos tu nombre, teléfono y qué necesitas. Te contactamos en
            horario comercial.
          </p>
          <ButtonLink
            href={whatsappLink(
              "Hola, quiero que me contacten. Mi nombre es: ",
              store.whatsapp_number,
            )}
            target="_blank"
            rel="noreferrer"
            className="mt-5 w-full"
          >
            <MessageCircle className="size-4" />
            Escribir por WhatsApp
          </ButtonLink>
          <div className="mt-6 aspect-[4/3] rounded-xl border border-borde bg-crema p-5 text-sm leading-relaxed text-tinta-suave">
            <p className="font-semibold text-bosque">Visítanos</p>
            <p className="mt-2">
              Estamos en Armenia, Quindío. Confirma disponibilidad de showroom
              por WhatsApp antes de venir.
            </p>
          </div>
        </div>
      </Container>
    </>
  );
}
