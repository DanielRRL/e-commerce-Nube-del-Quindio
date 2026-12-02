import Link from "next/link";
import { ArrowRight, BedDouble } from "lucide-react";
import { PageHeader } from "@/components/store/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

const sizes = [
  ["Sencillo", "100 × 190 cm", "Una persona o espacios pequeños."],
  ["Semidoble", "120 × 190 cm", "Una persona que quiere más espacio."],
  ["Doble", "140 × 190 cm", "Pareja o habitación estándar."],
  ["Queen", "160 × 190 cm", "Pareja que quiere más comodidad."],
  ["King", "200 × 200 cm", "Habitación amplia y máximo espacio."],
];

export default function SizeGuidePage() {
  return (
    <>
      <PageHeader
        eyebrow="Sin adivinar"
        title="Encuentra tu medida."
        description="La medida cambia el precio, el empaque y la entrega. Esta guía te ayuda a empezar; si tienes dudas, te asesoramos."
      />
      <Container className="py-12">
        <div className="overflow-hidden rounded-card border border-borde bg-papel shadow-warm">
          <div className="grid grid-cols-3 bg-bosque px-5 py-3 text-xs font-bold uppercase tracking-[0.1em] text-crema">
            <span>Medida</span>
            <span>Dimensión</span>
            <span className="text-right">Ideal para</span>
          </div>
          {sizes.map(([label, dimension, ideal], index) => (
            <div
              key={label}
              className={`grid grid-cols-3 gap-3 px-5 py-4 text-sm ${
                index % 2 === 0 ? "bg-papel" : "bg-arena/35"
              }`}
            >
              <span className="font-semibold text-bosque">{label}</span>
              <span className="price-tabular text-tinta-suave">{dimension}</span>
              <span className="text-right text-tinta-suave">{ideal}</span>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-card border border-borde bg-crema p-6">
            <BedDouble className="size-6 text-ladrillo" />
            <h2 className="mt-4 font-display text-2xl text-bosque">
              Mide tu espacio
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-tinta-suave">
              Deja espacio para la base, el cabecero y circular por la
              habitación. Las medidas pueden variar por fabricante.
            </p>
          </div>
          <div className="rounded-card border border-borde bg-crema p-6">
            <h2 className="font-display text-2xl text-bosque">
              ¿Base entera o dividida?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-tinta-suave">
              Una base dividida facilita el transporte y el armado. Si tu
              habitación tiene acceso difícil, puede ser la mejor opción.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/productos">
            Ver productos
            <ArrowRight className="size-4" />
          </ButtonLink>
          <ButtonLink href="/contacto" variant="outline">
            Hablar con un asesor
          </ButtonLink>
        </div>
        <p className="mt-6 text-xs text-tinta-suave">
          ¿Buscas una medida especial?{" "}
          <Link href="/contacto" className="font-semibold text-ladrillo underline">
            Cuéntanos
          </Link>
          .
        </p>
      </Container>
    </>
  );
}
