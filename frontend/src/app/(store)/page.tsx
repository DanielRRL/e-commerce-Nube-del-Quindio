import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  Coffee,
  Layers3,
  MapPin,
  MessageCircle,
  Moon,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import { ProductGrid } from "@/components/store/product-grid";
import { StoreJsonLd } from "@/components/store/store-json-ld";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { loadFeaturedProducts } from "@/lib/catalog";
import { formatPhoneCO } from "@/lib/checkout";
import { loadStoreSettings } from "@/lib/store-settings";
import { SITE } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";

const categories = [
  {
    href: "/categoria/colchones",
    title: "Colchones",
    description: "Resortes, espuma y firmezas para cada cuerpo.",
    icon: BedDouble,
    tone: "bg-bosque text-crema",
  },
  {
    href: "/categoria/bases-cama",
    title: "Bases cama",
    description: "Enteras, divididas, baúl y tapizadas.",
    icon: Layers3,
    tone: "bg-arena text-cafe",
  },
  {
    href: "/combos",
    title: "Combos",
    description: "Colchón + base + almohadas en un solo pedido.",
    icon: Sparkles,
    tone: "bg-mostaza text-cafe",
  },
  {
    href: "/categoria/almohadas",
    title: "Almohadas",
    description: "El remate que tu descanso estaba esperando.",
    icon: Moon,
    tone: "bg-ladrillo text-crema",
  },
];

const benefits = [
  {
    icon: Truck,
    title: "Entrega local",
    text: "Coordinamos en Armenia y municipios cercanos.",
  },
  {
    icon: ShieldCheck,
    title: "Compra con respaldo",
    text: "Garantía y asesoría antes y después de tu compra.",
  },
  {
    icon: MessageCircle,
    title: "Atención de verdad",
    text: "Un asesor te ayuda a elegir medida y firmeza.",
  },
  {
    icon: PackageCheck,
    title: "Combos bien armados",
    text: "Piezas reales, disponibilidad real y entrega coordinada.",
  },
];

const sizes = [
  ["Sencillo", "100 × 190 cm"],
  ["Semidoble", "120 × 190 cm"],
  ["Doble", "140 × 190 cm"],
  ["Queen", "160 × 190 cm"],
  ["King", "200 × 200 cm"],
];

const faqs = [
  {
    question: "¿Cómo sé qué medida necesito?",
    answer:
      "Mide el espacio disponible y revisa nuestra guía de medidas. Si tienes dudas, escríbenos por WhatsApp y te ayudamos a elegir.",
  },
  {
    question: "¿La entrega es en Armenia?",
    answer:
      "Sí. Entregamos en Armenia y municipios cercanos del Quindío. En el checkout puedes ver la tarifa de tu municipio.",
  },
  {
    question: "¿Puedo comprar un combo?",
    answer:
      "Sí. Los combos incluyen colchón, base y otros componentes. El sistema valida la disponibilidad de cada pieza antes de confirmar.",
  },
  {
    question: "¿Cómo pago?",
    answer:
      "Puedes coordinar por WhatsApp, transferencia o contraentrega según disponibilidad. Un asesor confirma el pago y la entrega.",
  },
];

export default async function HomePage() {
  const [featured, store] = await Promise.all([
    loadFeaturedProducts(4),
    loadStoreSettings(),
  ]);
  const featuredProducts =
    featured.status === "ok" ? featured.data.data : [];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <>
      <StoreJsonLd settings={store} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <section className="texture-paper overflow-hidden border-b border-borde/70">
        <Container className="grid items-center gap-10 py-14 md:grid-cols-[1.05fr_0.95fr] md:py-20">
          <div>
            <Badge variant="mustard" className="mb-5">
              Hecho para el Quindío
            </Badge>
            <h1 className="max-w-2xl font-display text-5xl leading-[0.98] tracking-[-0.035em] text-bosque sm:text-6xl lg:text-7xl">
              {store.hero_title || "Un descanso bien cafetero."}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-tinta-suave">
              {store.hero_subtitle ||
                "Colchones, bases cama y combos para dormir rico, como en casa. Atención cercana y entrega local en Armenia y municipios cercanos."}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink
                href={store.hero_cta_url || "/categoria/colchones"}
                size="lg"
              >
                {store.hero_cta_label || "Ver colchones"}
                <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="/combos" variant="outline" size="lg">
                Armar mi combo
              </ButtonLink>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-semibold text-bosque">
              <span className="inline-flex items-center gap-2">
                <Star className="size-4 fill-mostaza text-mostaza" />
                Asesoría personalizada
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="size-4 text-ladrillo" />
                Entrega local
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div className="overflow-hidden rounded-[2rem] border border-borde bg-arena shadow-warm">
              <Image
                src="/images/home/hero-cafetero.svg"
                alt="Ilustración de una cama frente a las montañas del Quindío"
                width={800}
                height={900}
                unoptimized
                priority
                className="h-auto w-full"
              />
            </div>
            <div className="absolute -bottom-5 -left-3 rounded-2xl border border-borde bg-papel px-4 py-3 shadow-warm sm:left-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ladrillo">
                Descanso local
              </p>
              <p className="mt-1 font-display text-lg text-bosque">
                Armenia y alrededores
              </p>
            </div>
            <div className="absolute -right-2 top-6 rotate-3 rounded-full border-2 border-bosque/20 bg-crema px-4 py-2 text-xs font-bold uppercase tracking-[0.1em] text-bosque shadow-warm">
              Duerme rico
            </div>
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="Elige tu rincón"
            title="Todo para armar tu descanso."
            description="Empieza por lo que necesitas. Si te falta una pieza, armamos el combo contigo."
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => {
              const Icon = category.icon;
              return (
                <Link
                  key={category.href}
                  href={category.href}
                  className="group rounded-card border border-borde bg-papel p-5 shadow-warm transition-transform duration-200 hover:-translate-y-1"
                >
                  <div
                    className={`flex size-12 items-center justify-center rounded-xl ${category.tone}`}
                  >
                    <Icon className="size-6" strokeWidth={1.7} />
                  </div>
                  <h3 className="mt-5 font-display text-2xl text-bosque">
                    {category.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-tinta-suave">
                    {category.description}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-ladrillo">
                    Explorar
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              );
            })}
          </div>
        </Container>
      </section>

      {featuredProducts.length > 0 ? (
        <section className="border-t border-borde/70 py-16 sm:py-20">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeading
                eyebrow="De la casa"
                title="Recomendados para empezar."
                description="Una selección de productos y combos con disponibilidad real para entrega local."
              />
              <ButtonLink href="/productos" variant="outline">
                Ver todo el catálogo
                <ArrowRight className="size-4" />
              </ButtonLink>
            </div>
            <div className="mt-8">
              <ProductGrid
                products={featuredProducts}
                columns={4}
                priorityCount={2}
              />
            </div>
          </Container>
        </section>
      ) : null}

      <section className="border-y border-borde/70 bg-arena/55 py-16 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div className="rounded-[2rem] border border-borde bg-papel p-7 shadow-warm sm:p-9">
            <Badge variant="brick">Combo estrella</Badge>
            <h2 className="mt-5 font-display text-4xl leading-[1.02] text-bosque">
              Combo Doble
              <span className="block text-ladrillo">para dormir mejor.</span>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-tinta-suave">
              Colchón doble, base cama y almohadas. Una sola compra, una sola
              entrega y un descanso completo.
            </p>
            <ul className="mt-6 space-y-3 text-sm font-semibold text-bosque">
              <li className="flex items-center gap-3">
                <Coffee className="size-4 text-mostaza" />
                Colchón doble 140 × 190 cm
              </li>
              <li className="flex items-center gap-3">
                <Layers3 className="size-4 text-mostaza" />
                Base cama tapizada
              </li>
              <li className="flex items-center gap-3">
                <Moon className="size-4 text-mostaza" />
                Dos almohadas Nube
              </li>
            </ul>
            <ButtonLink href="/combos" className="mt-7">
              Ver combos
              <ArrowRight className="size-4" />
            </ButtonLink>
          </div>

          <div>
            <SectionHeading
              eyebrow="Compra tranquila"
              title="Lo bonito de comprar cerca."
              description="No estás comprando a una bodega invisible. Estás comprando en tu región."
            />
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {benefits.map((benefit) => {
                const Icon = benefit.icon;
                return (
                  <div
                    key={benefit.title}
                    className="rounded-card border border-borde bg-crema p-5"
                  >
                    <Icon className="size-6 text-ladrillo" strokeWidth={1.7} />
                    <h3 className="mt-4 font-display text-xl text-bosque">
                      {benefit.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-tinta-suave">
                      {benefit.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <SectionHeading
              eyebrow="Sin adivinar"
              title="Encuentra tu medida."
              description="Las medidas cambian el precio, el empaque y la entrega. Empecemos por la tuya."
            />
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-tinta-suave">
              Si tu espacio es justo, si duermes en pareja o si quieres una base
              dividida, te ayudamos a elegir sin enredos.
            </p>
            <ButtonLink href="/guia-de-medidas" variant="outline" className="mt-6">
              Ver guía de medidas
            </ButtonLink>
          </div>

          <div className="overflow-hidden rounded-card border border-borde bg-papel shadow-warm">
            <div className="grid grid-cols-2 bg-bosque px-5 py-3 text-xs font-bold uppercase tracking-[0.1em] text-crema">
              <span>Medida</span>
              <span className="text-right">Dimensión</span>
            </div>
            {sizes.map(([label, dimension], index) => (
              <div
                key={label}
                className={`grid grid-cols-2 px-5 py-3.5 text-sm ${
                  index % 2 === 0 ? "bg-papel" : "bg-arena/35"
                }`}
              >
                <span className="font-semibold text-bosque">{label}</span>
                <span className="price-tabular text-right text-tinta-suave">
                  {dimension}
                </span>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-y border-borde/70 bg-bosque py-16 text-crema sm:py-20">
        <Container className="grid gap-8 md:grid-cols-[1fr_0.8fr] md:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-mostaza">
              Cobertura local
            </p>
            <h2 className="mt-3 font-display text-4xl leading-tight text-crema sm:text-5xl">
              Llegamos a tu casa,
              <span className="block text-arena">no a una bodega lejana.</span>
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-crema/75">
              Entregamos en Armenia y municipios cercanos. En el checkout ves la
              tarifa de tu municipio y coordinamos la entrega contigo.
            </p>
          </div>
          <div className="rounded-card border border-crema/20 bg-crema/10 p-5">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 size-5 text-mostaza" />
              <div>
                <p className="font-display text-xl text-crema">
                  Armenia, Quindío
                </p>
                <p className="mt-1 text-sm text-crema/70">
                  Calarcá · Circasia · Montenegro · La Tebaida · Quimbaya ·
                  Filandia
                </p>
              </div>
            </div>
            <ButtonLink
              href="/envios"
              variant="mustard"
              className="mt-5 w-full"
            >
              Ver envíos y tarifas
            </ButtonLink>
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeading
            eyebrow="Antes de comprar"
            title="Preguntas de casa."
            description="Lo que suele preguntar la gente antes de elegir su colchón."
          />
          <div className="space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-card border border-borde bg-papel px-5 py-4"
              >
                <summary className="cursor-pointer list-none pr-6 font-semibold text-bosque marker:hidden">
                  <span className="flex items-center justify-between gap-4">
                    {faq.question}
                    <span className="text-ladrillo transition-transform group-open:rotate-45">
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-tinta-suave">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      <section className="pb-20">
        <Container>
          <div className="texture-paper overflow-hidden rounded-[2rem] border border-borde bg-arena px-6 py-12 text-center shadow-warm sm:px-10">
            <Badge variant="mustard">Hablemos</Badge>
            <h2 className="mx-auto mt-4 max-w-2xl font-display text-4xl leading-tight text-bosque sm:text-5xl">
              ¿Te ayudamos a elegir tu descanso?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-tinta-suave">
              Cuéntanos tu medida, tu espacio y cómo duermes. Te respondemos con
              opciones reales.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <ButtonLink
                href={whatsappLink(
                  "Hola, quiero asesoría para elegir mi colchón en Nube Quindío.",
                  store.whatsapp_number,
                )}
                target="_blank"
                rel="noreferrer"
                size="lg"
              >
                <MessageCircle className="size-4" />
                Hablar por WhatsApp
              </ButtonLink>
              <ButtonLink href="/productos" variant="outline" size="lg">
                Ver productos
              </ButtonLink>
            </div>
            <p className="mt-5 text-xs text-tinta-suave">
              {store.address || SITE.address} · {formatPhoneCO(store.phone || SITE.phone)}
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
