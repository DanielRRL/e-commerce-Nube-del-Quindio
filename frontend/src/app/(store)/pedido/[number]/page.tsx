import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  MapPin,
  MessageCircle,
  PackageCheck,
  Truck,
} from "lucide-react";
import { Breadcrumbs, BreadcrumbsJsonLd } from "@/components/store/breadcrumbs";
import { EmptyState } from "@/components/store/empty-state";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ApiError, getOrder } from "@/lib/api";
import {
  FULFILLMENT_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  formatPhoneCO,
} from "@/lib/checkout";
import { formatCOP } from "@/lib/money";
import { loadStoreSettings } from "@/lib/store-settings";
import { whatsappLink } from "@/lib/whatsapp";
import type { Order } from "@/types/api";

const statusVariant: Record<
  string,
  "mustard" | "forest" | "sand" | "success" | "brick"
> = {
  pending_confirmation: "mustard",
  confirmed: "forest",
  preparing: "forest",
  ready: "forest",
  in_transit: "forest",
  delivered: "success",
  cancelled: "brick",
};

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("es-CO", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "America/Bogota",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ number: string }>;
}): Promise<Metadata> {
  const { number } = await params;
  return {
    title: `Pedido #${number}`,
    robots: { index: false, follow: false },
  };
}

function OrderHero({ order }: { order: Order }) {
  const cancelled = order.status === "cancelled";
  const delivered = order.status === "delivered";

  return (
    <div className="texture-paper rounded-[2rem] border border-borde bg-arena px-6 py-8 shadow-warm sm:px-8">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="forest">Pedido #{order.order_number}</Badge>
        <Badge variant={statusVariant[order.status] ?? "sand"}>
          {ORDER_STATUS_LABELS[order.status] ?? order.status}
        </Badge>
        <span className="text-xs font-semibold text-tinta-suave">
          {formatDate(order.created_at)}
        </span>
      </div>
      <div className="mt-5 flex items-start gap-4">
        <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-papel text-bosque shadow-sm">
          {cancelled ? (
            <AlertTriangle className="size-6 text-error" />
          ) : delivered ? (
            <CheckCircle2 className="size-6 text-exito" />
          ) : (
            <PackageCheck className="size-6 text-ladrillo" />
          )}
        </span>
        <div>
          <h1 className="font-display text-3xl leading-tight text-bosque sm:text-4xl">
            {cancelled
              ? "Este pedido fue cancelado."
              : delivered
                ? "Tu pedido fue entregado."
                : "Recibimos tu pedido."}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-tinta-suave">
            {cancelled
              ? "Si tienes dudas o quieres volver a pedir, escríbenos por WhatsApp y lo revisamos contigo."
              : delivered
                ? "Gracias por comprar en Nube Quindío. Si necesitas algo, escríbenos por WhatsApp."
                : "Queda pendiente de confirmación. Te escribimos por WhatsApp para validar disponibilidad, pago y entrega."}
          </p>
        </div>
      </div>
    </div>
  );
}

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ number: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const [{ number }, query] = await Promise.all([params, searchParams]);
  const token = Array.isArray(query.token) ? query.token[0] : query.token;

  if (!token || !/^\d+$/.test(number)) notFound();

  let order: Order;
  try {
    order = await getOrder(number, token);
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 404 || error.status === 400)
    ) {
      notFound();
    }
    return (
      <Container className="py-16">
        <EmptyState
          icon={<AlertTriangle className="size-7" />}
          title="No pudimos cargar tu pedido."
          description="Puede ser un problema momentáneo de conexión. Intenta de nuevo o escríbenos por WhatsApp con tu número de pedido."
          action={{
            href: `/pedido/${number}?token=${encodeURIComponent(token)}`,
            label: "Intentar de nuevo",
          }}
          secondary={
            <Link
              href="/contacto"
              className="text-sm font-bold text-ladrillo underline"
            >
              Hablar con un asesor
            </Link>
          }
        />
      </Container>
    );
  }

  const settings = await loadStoreSettings();
  const cancelled = order.status === "cancelled";
  const whatsappUrl =
    order.whatsapp_url ||
    whatsappLink(
      `Hola, quiero revisar mi pedido #${order.order_number} en Nube Quindío.`,
      settings.whatsapp_number,
    );
  const crumbs = [
    { href: `/pedido/${order.order_number}`, label: `Pedido #${order.order_number}` },
  ];
  const paymentLabel =
    PAYMENT_METHOD_LABELS[order.payment_method] ?? order.payment_method;
  const paymentStatus =
    PAYMENT_STATUS_LABELS[order.payment_status] ?? order.payment_status;

  return (
    <>
      <BreadcrumbsJsonLd items={crumbs} />
      <Container className="py-6">
        <Breadcrumbs items={crumbs} />
      </Container>

      <Container className="pb-14">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">
            <OrderHero order={order} />

            <section className="rounded-card border border-borde bg-papel p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-3 border-b border-borde pb-3">
                <h2 className="font-display text-2xl text-bosque">
                  Tu pedido
                </h2>
                <span className="text-xs font-semibold text-tinta-suave">
                  {order.items.reduce((total, item) => total + item.quantity, 0)}{" "}
                  {order.items.reduce(
                    (total, item) => total + item.quantity,
                    0,
                  ) === 1
                    ? "producto"
                    : "productos"}
                </span>
              </div>

              <ul className="divide-y divide-borde">
                {order.items.map((item) => (
                  <li key={item.id} className="py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-display text-lg leading-tight text-bosque">
                          {item.product_name}
                        </p>
                        <p className="mt-1 text-xs text-tinta-suave">
                          {item.variant_name} · {item.sku} · ×{item.quantity}
                        </p>
                        {item.components && item.components.length > 0 ? (
                          <ul className="mt-2 space-y-1 rounded-lg bg-arena/40 p-3 text-[11px] text-tinta-suave">
                            {item.components.map((component, index) => (
                              <li key={`${component.component_sku}-${index}`}>
                                {component.quantity} × {component.component_name}{" "}
                                <span className="text-tinta-suave/70">
                                  ({component.component_sku})
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                      <p className="price-tabular shrink-0 text-sm font-bold text-ladrillo">
                        {formatCOP(item.line_total_cop)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>

              <dl className="mt-2 space-y-2 border-t border-borde pt-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-tinta-suave">Subtotal</dt>
                  <dd className="price-tabular font-bold text-bosque">
                    {formatCOP(order.subtotal_cop)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-tinta-suave">Envío</dt>
                  <dd className="price-tabular font-bold text-bosque">
                    {order.shipping_cop === 0
                      ? "Gratis"
                      : formatCOP(order.shipping_cop)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-t border-borde pt-3">
                  <dt className="font-display text-xl text-bosque">Total</dt>
                  <dd className="price-tabular text-2xl font-extrabold tracking-[-0.02em] text-ladrillo">
                    {formatCOP(order.total_cop)}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-card border border-borde bg-papel p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ladrillo">
                  {FULFILLMENT_LABELS[order.fulfillment_type] ??
                    order.fulfillment_type}
                </p>
                <div className="mt-3 flex items-start gap-2.5 text-sm text-tinta-suave">
                  {order.fulfillment_type === "pickup" ? (
                    <PackageCheck className="mt-0.5 size-4 shrink-0 text-ladrillo" />
                  ) : (
                    <Truck className="mt-0.5 size-4 shrink-0 text-ladrillo" />
                  )}
                  <div>
                    {order.fulfillment_type === "delivery" ? (
                      <>
                        <p className="font-bold text-bosque">
                          {order.shipping_address}
                        </p>
                        <p className="mt-0.5 text-xs">
                          {[
                            order.shipping_neighborhood,
                            order.shipping_city,
                            order.shipping_department,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                        {order.shipping_notes ? (
                          <p className="mt-1 text-xs italic">
                            “{order.shipping_notes}”
                          </p>
                        ) : null}
                      </>
                    ) : (
                      <>
                        <p className="font-bold text-bosque">
                          {settings.address || settings.city}
                        </p>
                        <p className="mt-0.5 text-xs">
                          Te avisamos cuando esté listo para recoger.
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-card border border-borde bg-papel p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ladrillo">
                  Cliente y pago
                </p>
                <p className="mt-3 text-sm font-bold text-bosque">
                  {order.customer_name}
                </p>
                <p className="mt-0.5 text-xs text-tinta-suave">
                  {formatPhoneCO(order.customer_phone)}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-arena/60 px-2.5 py-1 text-[11px] font-semibold text-bosque">
                    {paymentLabel}
                  </span>
                  <span className="rounded-full bg-arena/60 px-2.5 py-1 text-[11px] font-semibold text-bosque">
                    {paymentStatus}
                  </span>
                </div>
              </div>
            </section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-32">
            <div className="rounded-card border border-borde bg-papel p-5 shadow-warm">
              <h2 className="font-display text-2xl text-bosque">¿Qué sigue?</h2>
              {cancelled ? (
                <p className="mt-3 text-sm leading-relaxed text-tinta-suave">
                  Este pedido no continuará. Si quieres retomarlo, escríbenos y
                  revisamos disponibilidad y opciones.
                </p>
              ) : (
                <ol className="mt-4 space-y-3 text-sm text-tinta-suave">
                  <li className="flex gap-3">
                    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-bosque text-[11px] font-bold text-crema">
                      1
                    </span>
                    Revisamos stock y disponibilidad de cada pieza.
                  </li>
                  <li className="flex gap-3">
                    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-bosque text-[11px] font-bold text-crema">
                      2
                    </span>
                    Te escribimos por WhatsApp para confirmar el pago.
                  </li>
                  <li className="flex gap-3">
                    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-bosque text-[11px] font-bold text-crema">
                      3
                    </span>
                    Coordinamos la entrega o la recogida.
                  </li>
                </ol>
              )}

              <ButtonLink
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-5 w-full"
              >
                <MessageCircle className="size-4" />
                Hablar por WhatsApp
              </ButtonLink>
              <p className="mt-2 text-center text-[11px] text-tinta-suave">
                No abrimos WhatsApp automáticamente. Tú decides cuándo escribir.
              </p>
            </div>

            <div className="rounded-card border border-borde bg-arena/45 p-5 text-sm text-tinta-suave">
              <p className="flex items-center gap-2 font-bold text-bosque">
                <MapPin className="size-4 text-ladrillo" />
                Guarda este enlace
              </p>
              <p className="mt-2 text-xs leading-relaxed">
                Lo vas a necesitar para consultar el estado de tu pedido. No lo
                compartas con otras personas.
              </p>
              <Link
                href="/productos"
                className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-ladrillo hover:underline"
              >
                Seguir mirando productos
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </aside>
        </div>
      </Container>
    </>
  );
}
