"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Check,
  CreditCard,
  LoaderCircle,
  MapPin,
  MessageCircle,
  PackageCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { EmptyState } from "@/components/store/empty-state";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ApiError, createOrder, quoteCheckout } from "@/lib/api";
import {
  FULFILLMENT_LABELS,
  checkoutSignature,
  getCheckoutIdempotencyKey,
  isValidEmail,
  normalizePhoneCO,
  quoteIssueMessage,
  resetCheckoutIdempotencyKey,
} from "@/lib/checkout";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import { readStoredUtm } from "@/lib/utm";
import { useCartStore } from "@/stores/cart";
import type {
  CheckoutQuote,
  DeliveryZone,
  QuoteIssue,
  StoreSettings,
} from "@/types/api";
import { z } from "zod";

type Fulfillment = "delivery" | "pickup";
type PaymentMethod = "whatsapp" | "transfer" | "cash_on_delivery";

type CheckoutForm = {
  name: string;
  phone: string;
  email: string;
  fulfillment: Fulfillment;
  zoneId: string;
  neighborhood: string;
  address: string;
  notes: string;
  paymentMethod: PaymentMethod;
  privacy: boolean;
};

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Escribe tu nombre completo.")
    .max(150, "El nombre es demasiado largo."),
  phone: z
    .string()
    .trim()
    .refine(
      (value) => /^3\d{9}$/.test(normalizePhoneCO(value)),
      "Escribe un celular de 10 dígitos que empiece por 3.",
    ),
  email: z
    .string()
    .trim()
    .refine(isValidEmail, "Revisa el correo electrónico."),
  privacy: z
    .boolean()
    .refine((value) => value, "Debes aceptar la política de privacidad."),
});

const fieldClass =
  "h-11 w-full rounded-lg border border-borde bg-papel px-3.5 text-sm text-cafe placeholder:text-tinta-suave/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo";
const labelClass = "mb-1.5 block text-xs font-bold text-bosque";

function PaymentOption({
  value,
  title,
  description,
  icon,
  checked,
  onChange,
}: {
  value: PaymentMethod;
  title: string;
  description: string;
  icon: React.ReactNode;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors focus-within:ring-2 focus-within:ring-ladrillo",
        checked
          ? "border-bosque bg-bosque/5"
          : "border-borde bg-papel hover:border-salvia",
      )}
    >
      <input
        type="radio"
        name="payment_method"
        value={value}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      <span
        className={cn(
          "mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg",
          checked ? "bg-bosque text-crema" : "bg-arena text-bosque",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-bold text-bosque">{title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-tinta-suave">
          {description}
        </span>
      </span>
      <span
        className={cn(
          "ml-auto mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border",
          checked
            ? "border-bosque bg-bosque text-crema"
            : "border-borde bg-papel",
        )}
      >
        {checked ? <Check className="size-3" /> : null}
      </span>
    </label>
  );
}

export function CheckoutView({
  zones,
  zonesError,
  settings,
  utm,
}: {
  zones: DeliveryZone[];
  zonesError: boolean;
  settings: StoreSettings;
  utm: { source?: string; medium?: string; campaign?: string };
}) {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const isHydrated = useCartStore((state) => state.isHydrated);
  const clear = useCartStore((state) => state.clear);

  const [form, setForm] = useState<CheckoutForm>({
    name: "",
    phone: "",
    email: "",
    fulfillment: "delivery",
    zoneId: "",
    neighborhood: "",
    address: "",
    notes: "",
    paymentMethod: "whatsapp",
    privacy: false,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [quoteResult, setQuoteResult] = useState<{
    data: CheckoutQuote;
    context: string;
  } | null>(null);
  const [quoteErrorContext, setQuoteErrorContext] = useState<string | null>(
    null,
  );
  const [quoteVersion, setQuoteVersion] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [stockIssues, setStockIssues] = useState<QuoteIssue[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  const isStoreClosed = !settings.accept_orders;
  const selectedZone = zones.find((zone) => zone.id === form.zoneId);
  const quoteItems = useMemo(
    () =>
      items.map((item) => ({
        variant_id: item.variantId,
        quantity: item.quantity,
      })),
    [items],
  );
  const signature = checkoutSignature(items);
  const quoteContext = `${signature}|${form.fulfillment}|${form.zoneId}|${quoteVersion}`;
  const needsQuote =
    isHydrated &&
    items.length > 0 &&
    (form.fulfillment === "pickup" || Boolean(form.zoneId));
  const quoteData =
    quoteResult && quoteResult.context === quoteContext
      ? quoteResult.data
      : null;
  const quoteStatus: "idle" | "loading" | "ready" | "error" = !needsQuote
    ? "idle"
    : quoteData
      ? "ready"
      : quoteErrorContext === quoteContext
        ? "error"
        : "loading";
  const quoteIssues = quoteData?.issues ?? [];
  const itemsLabel = items.reduce((total, item) => total + item.quantity, 0);

  useEffect(() => {
    if (!isHydrated || items.length === 0) return;

    if (form.fulfillment === "delivery" && !form.zoneId) {
      return;
    }

    let cancelled = false;

    quoteCheckout({
      items: quoteItems,
      fulfillment_type: form.fulfillment,
      delivery_zone_id:
        form.fulfillment === "delivery" ? form.zoneId : undefined,
    })
      .then((data) => {
        if (cancelled) return;
        setQuoteResult({ data, context: quoteContext });
        setQuoteErrorContext(null);
      })
      .catch(() => {
        if (cancelled) return;
        setQuoteErrorContext(quoteContext);
      });

    return () => {
      cancelled = true;
    };
  }, [
    isHydrated,
    items.length,
    quoteItems,
    quoteContext,
    form.fulfillment,
    form.zoneId,
    quoteVersion,
  ]);

  function update<K extends keyof CheckoutForm>(
    key: K,
    value: CheckoutForm[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: "" }));
    setSubmitError(null);
  }

  function changeFulfillment(fulfillment: Fulfillment) {
    setForm((current) => ({
      ...current,
      fulfillment,
      paymentMethod:
        fulfillment === "pickup" &&
        current.paymentMethod === "cash_on_delivery"
          ? "whatsapp"
          : current.paymentMethod,
    }));
    setFieldErrors((current) => ({ ...current, zoneId: "", address: "" }));
    setSubmitError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setStockIssues([]);

    if (isStoreClosed) {
      setSubmitError(settings.closed_message || "La tienda no está recibiendo pedidos en este momento.");
      return;
    }
    if (honeypot) {
      setSubmitError("No pudimos procesar el formulario.");
      return;
    }

    const errors: Record<string, string> = {};
    const parsed = contactSchema.safeParse({
      name: form.name,
      phone: form.phone,
      email: form.email,
      privacy: form.privacy,
    });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      for (const [key, messages] of Object.entries(flattened)) {
        if (messages?.[0]) errors[key] = messages[0];
      }
    }
    if (form.fulfillment === "delivery") {
      if (!selectedZone) errors.zoneId = "Elige el municipio de entrega.";
      if (form.address.trim().length < 8) {
        errors.address = "Escribe la dirección completa (mínimo 8 caracteres).";
      }
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      window.setTimeout(() => {
        const firstInvalid = document.querySelector<HTMLElement>(
          '[aria-invalid="true"]',
        );
        firstInvalid?.focus();
        firstInvalid?.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 0);
      return;
    }
    if (!quoteData || quoteStatus !== "ready") {
      setSubmitError(
        form.fulfillment === "delivery" && !form.zoneId
          ? "Elige tu municipio para calcular el envío."
          : "Espera a que terminemos de calcular el total.",
      );
      return;
    }
    if (quoteIssues.length > 0) {
      setSubmitError("Revisa la disponibilidad de las piezas antes de continuar.");
      return;
    }

    setSubmitting(true);
    try {
      const storedUtm = readStoredUtm();
      const attribution = {
        source: utm.source || storedUtm.source,
        medium: utm.medium || storedUtm.medium,
        campaign: utm.campaign || storedUtm.campaign,
      };
      const order = await createOrder({
        idempotency_key: getCheckoutIdempotencyKey(signature),
        items: quoteItems,
        fulfillment_type: form.fulfillment,
        delivery_zone_id:
          form.fulfillment === "delivery" ? form.zoneId : undefined,
        customer: {
          name: form.name.trim(),
          phone: normalizePhoneCO(form.phone),
          email: form.email.trim() || undefined,
        },
        shipping:
          form.fulfillment === "delivery"
            ? {
                department: selectedZone?.department ?? "",
                city: selectedZone?.city ?? "",
                neighborhood: form.neighborhood.trim(),
                address: form.address.trim(),
                notes: form.notes.trim(),
              }
            : {
                department: "",
                city: "",
                neighborhood: "",
                address: "",
                notes: "",
              },
        payment_method: form.paymentMethod,
        customer_notes: form.notes.trim(),
        expected_total_cop: quoteData.total_cop,
        privacy_accepted: true,
        utm:
          attribution.source ||
          attribution.medium ||
          attribution.campaign
            ? attribution
            : undefined,
        website: honeypot,
      });

      clear();
      resetCheckoutIdempotencyKey();
      const token = order.public_token ? `?token=${encodeURIComponent(order.public_token)}` : "";
      router.push(`/pedido/${order.order_number}${token}`);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === "QUOTE_CHANGED") {
          const changed = (
            error.details as { quote?: CheckoutQuote } | undefined
          )?.quote;
          if (changed) setQuoteResult({ data: changed, context: quoteContext });
          setSubmitError(
            "El total cambió porque el envío o los precios se actualizaron. Revisa el resumen y vuelve a intentar.",
          );
        } else if (error.code === "OUT_OF_STOCK") {
          const issues = (
            error.details as { issues?: QuoteIssue[] } | undefined
          )?.issues;
          setStockIssues(issues ?? []);
          setSubmitError(
            "Una de las piezas ya no tiene stock suficiente. Ajusta tu carrito y vuelve a intentar.",
          );
        } else if (error.code === "STORE_CLOSED") {
          setSubmitError(
            settings.closed_message ||
              "La tienda no está recibiendo pedidos en este momento.",
          );
        } else if (error.code === "ZONE_NOT_AVAILABLE") {
          setSubmitError(
            "No tenemos entrega configurada para ese municipio. Escríbenos y lo revisamos.",
          );
        } else if (error.code === "PAYMENT_METHOD_UNAVAILABLE") {
          setSubmitError(
            "Ese método de pago no está disponible ahora. Elige otro o escríbenos.",
          );
        } else {
          setSubmitError(error.message);
        }
      } else {
        setSubmitError(
          "No pudimos crear el pedido. Revisa tu conexión e intenta de nuevo.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (!isHydrated) {
    return (
      <Container className="py-10">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-40 animate-pulse rounded-card bg-arena/60"
              />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-card bg-arena/60" />
        </div>
      </Container>
    );
  }

  if (items.length === 0) {
    return (
      <Container className="py-14">
        <EmptyState
          icon={<ShoppingBag className="size-7" />}
          title="Tu carrito está vacío."
          description="Agrega un colchón, una base o un combo para empezar. Si tienes dudas, te ayudamos a elegir."
          action={{ href: "/productos", label: "Ver productos" }}
          secondary={
            <Link
              href="/carrito"
              className="text-sm font-bold text-ladrillo underline"
            >
              Volver al carrito
            </Link>
          }
        />
      </Container>
    );
  }

  const cashAvailable =
    settings.cash_on_delivery_enabled && form.fulfillment === "delivery";
  const submitDisabled =
    submitting ||
    isStoreClosed ||
    quoteStatus === "loading" ||
    quoteStatus === "error" ||
    !quoteData ||
    quoteIssues.length > 0 ||
    (zonesError && form.fulfillment === "delivery");

  return (
    <Container className="py-10 sm:py-12">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]"
      >
        <div className="space-y-5">
          {isStoreClosed ? (
            <div
              role="alert"
              className="rounded-card border border-alerta/40 bg-mostaza/20 p-4 text-sm text-cafe"
            >
              <p className="font-bold">La tienda está cerrada por ahora.</p>
              <p className="mt-1">
                {settings.closed_message ||
                  "Escríbenos por WhatsApp y te avisamos cuando volvamos a recibir pedidos."}
              </p>
            </div>
          ) : null}

          <section className="rounded-card border border-borde bg-papel p-5 shadow-sm sm:p-6">
            <div className="flex items-start gap-3">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-arena text-xs font-bold text-bosque">
                1
              </span>
              <div>
                <h2 className="font-display text-2xl text-bosque">Tus datos</h2>
                <p className="mt-1 text-xs leading-relaxed text-tinta-suave">
                  Solo lo necesario para confirmar y entregar tu pedido. No
                  creas cuenta.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className={labelClass}>
                  Nombre completo *
                </label>
                <input
                  id="name"
                  name="name"
                  autoComplete="name"
                  value={form.name}
                  onChange={(event) => update("name", event.target.value)}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? "name-error" : undefined}
                  className={cn(fieldClass, fieldErrors.name && "border-error")}
                  placeholder="Laura Gómez"
                />
                {fieldErrors.name ? (
                  <p id="name-error" className="mt-1 text-xs font-semibold text-error">
                    {fieldErrors.name}
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="phone" className={labelClass}>
                  Celular *
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(event) => update("phone", event.target.value)}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby={fieldErrors.phone ? "phone-error" : undefined}
                  className={cn(fieldClass, fieldErrors.phone && "border-error")}
                  placeholder="300 123 4567"
                />
                {fieldErrors.phone ? (
                  <p id="phone-error" className="mt-1 text-xs font-semibold text-error">
                    {fieldErrors.phone}
                  </p>
                ) : null}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="email" className={labelClass}>
                  Correo electrónico (opcional)
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? "email-error" : undefined}
                  className={cn(fieldClass, fieldErrors.email && "border-error")}
                  placeholder="laura@example.com"
                />
                {fieldErrors.email ? (
                  <p id="email-error" className="mt-1 text-xs font-semibold text-error">
                    {fieldErrors.email}
                  </p>
                ) : null}
              </div>
            </div>
          </section>

          <section className="rounded-card border border-borde bg-papel p-5 shadow-sm sm:p-6">
            <div className="flex items-start gap-3">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-arena text-xs font-bold text-bosque">
                2
              </span>
              <div>
                <h2 className="font-display text-2xl text-bosque">
                  Entrega o recogida
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-tinta-suave">
                  Entregamos en Armenia y municipios cercanos del Quindío.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors focus-within:ring-2 focus-within:ring-ladrillo",
                  form.fulfillment === "delivery"
                    ? "border-bosque bg-bosque/5"
                    : "border-borde bg-papel hover:border-salvia",
                )}
              >
                <input
                  type="radio"
                  name="fulfillment"
                  value="delivery"
                  checked={form.fulfillment === "delivery"}
                  onChange={() => changeFulfillment("delivery")}
                  className="sr-only"
                />
                <Truck className="mt-0.5 size-5 shrink-0 text-ladrillo" />
                <span>
                  <span className="block text-sm font-bold text-bosque">
                    Entrega a domicilio
                  </span>
                  <span className="mt-0.5 block text-xs text-tinta-suave">
                    Calculamos la tarifa según tu municipio.
                  </span>
                </span>
              </label>

              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors focus-within:ring-2 focus-within:ring-ladrillo",
                  form.fulfillment === "pickup"
                    ? "border-bosque bg-bosque/5"
                    : "border-borde bg-papel hover:border-salvia",
                )}
              >
                <input
                  type="radio"
                  name="fulfillment"
                  value="pickup"
                  checked={form.fulfillment === "pickup"}
                  onChange={() => changeFulfillment("pickup")}
                  className="sr-only"
                />
                <PackageCheck className="mt-0.5 size-5 shrink-0 text-ladrillo" />
                <span>
                  <span className="block text-sm font-bold text-bosque">
                    Recoger en tienda
                  </span>
                  <span className="mt-0.5 block text-xs text-tinta-suave">
                    Sin costo de envío. Coordinamos la entrega.
                  </span>
                </span>
              </label>
            </div>

            {form.fulfillment === "delivery" ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="zone" className={labelClass}>
                    Municipio *
                  </label>
                  <select
                    id="zone"
                    name="zone"
                    value={form.zoneId}
                    onChange={(event) => update("zoneId", event.target.value)}
                    aria-invalid={Boolean(fieldErrors.zoneId)}
                    aria-describedby={
                      fieldErrors.zoneId ? "zone-error" : "zone-help"
                    }
                    className={cn(
                      fieldClass,
                      fieldErrors.zoneId && "border-error",
                    )}
                  >
                    <option value="">Elige tu municipio</option>
                    {zones.map((zone) => (
                      <option key={zone.id} value={zone.id}>
                        {zone.city} · {zone.department}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.zoneId ? (
                    <p id="zone-error" className="mt-1 text-xs font-semibold text-error">
                      {fieldErrors.zoneId}
                    </p>
                  ) : (
                    <p id="zone-help" className="mt-1 text-[11px] text-tinta-suave">
                      {selectedZone?.eta_text
                        ? `Entrega estimada: ${selectedZone.eta_text}`
                        : zonesError
                          ? "No pudimos cargar los municipios. Recarga la página."
                          : "La tarifa se calcula con tu municipio y el tipo de producto."}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="neighborhood" className={labelClass}>
                    Barrio o sector
                  </label>
                  <input
                    id="neighborhood"
                    name="neighborhood"
                    autoComplete="address-line2"
                    value={form.neighborhood}
                    onChange={(event) =>
                      update("neighborhood", event.target.value)
                    }
                    className={fieldClass}
                    placeholder="El Nogal"
                  />
                </div>

                <div>
                  <label htmlFor="address" className={labelClass}>
                    Dirección *
                  </label>
                  <input
                    id="address"
                    name="address"
                    autoComplete="street-address"
                    value={form.address}
                    onChange={(event) => update("address", event.target.value)}
                    aria-invalid={Boolean(fieldErrors.address)}
                    aria-describedby={
                      fieldErrors.address ? "address-error" : undefined
                    }
                    className={cn(fieldClass, fieldErrors.address && "border-error")}
                    placeholder="Calle 10 # 20-30"
                  />
                  {fieldErrors.address ? (
                    <p id="address-error" className="mt-1 text-xs font-semibold text-error">
                      {fieldErrors.address}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="mt-5 rounded-lg border border-borde bg-arena/35 p-4 text-sm">
                <p className="font-bold text-bosque">
                  {settings.business_name} · {settings.city}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-tinta-suave">
                  Te contactamos por WhatsApp para coordinar la recogida cuando
                  el pedido esté listo.
                </p>
              </div>
            )}

            <div className="mt-4">
              <label htmlFor="notes" className={labelClass}>
                Notas de entrega (opcional)
              </label>
              <textarea
                id="notes"
                name="notes"
                value={form.notes}
                onChange={(event) => update("notes", event.target.value)}
                rows={3}
                className="w-full rounded-lg border border-borde bg-papel px-3.5 py-2.5 text-sm text-cafe placeholder:text-tinta-suave/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
                placeholder="Torre, apto, horario o indicaciones para la entrega."
              />
            </div>
          </section>

          <section className="rounded-card border border-borde bg-papel p-5 shadow-sm sm:p-6">
            <div className="flex items-start gap-3">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-arena text-xs font-bold text-bosque">
                3
              </span>
              <div>
                <h2 className="font-display text-2xl text-bosque">¿Cómo pagas?</h2>
                <p className="mt-1 text-xs leading-relaxed text-tinta-suave">
                  Confirmamos disponibilidad y pago contigo antes de despachar.
                </p>
              </div>
            </div>

            <fieldset className="mt-5 space-y-2.5">
              <legend className="sr-only">Método de pago</legend>
              <PaymentOption
                value="whatsapp"
                title="Coordinar por WhatsApp"
                description="Te escribimos para confirmar la disponibilidad y el pago."
                icon={<MessageCircle className="size-4" />}
                checked={form.paymentMethod === "whatsapp"}
                onChange={() => update("paymentMethod", "whatsapp")}
              />
              {settings.transfer_enabled ? (
                <PaymentOption
                  value="transfer"
                  title="Transferencia bancaria"
                  description="Te compartimos los datos al confirmar el pedido."
                  icon={<CreditCard className="size-4" />}
                  checked={form.paymentMethod === "transfer"}
                  onChange={() => update("paymentMethod", "transfer")}
                />
              ) : null}
              {cashAvailable ? (
                <PaymentOption
                  value="cash_on_delivery"
                  title="Pago contraentrega"
                  description="Pagas al recibir, según la cobertura de tu municipio."
                  icon={<Banknote className="size-4" />}
                  checked={form.paymentMethod === "cash_on_delivery"}
                  onChange={() => update("paymentMethod", "cash_on_delivery")}
                />
              ) : null}
            </fieldset>
          </section>
        </div>

        <aside className="rounded-card border border-borde bg-papel p-5 shadow-warm lg:sticky lg:top-32">
          <h2 className="font-display text-2xl text-bosque">Tu pedido</h2>
          <p className="mt-1 text-xs text-tinta-suave">
            {itemsLabel} {itemsLabel === 1 ? "producto" : "productos"}
          </p>

          <ul className="mt-4 divide-y divide-borde">
            {items.map((item) => (
              <li key={item.variantId} className="flex gap-3 py-3">
                <div className="size-14 shrink-0 overflow-hidden rounded-lg border border-borde bg-arena">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt=""
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  ) : (
                    <img
                      src="/images/placeholders/product-placeholder.svg"
                      alt=""
                      className="size-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-bosque">
                    {item.productName}
                  </p>
                  <p className="truncate text-[11px] text-tinta-suave">
                    {item.variantName} · ×{item.quantity}
                  </p>
                  <p className="price-tabular mt-1 text-xs font-bold text-ladrillo">
                    {formatCOP(item.priceCop * item.quantity)}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-2 border-t border-borde pt-4">
            {quoteStatus === "loading" ? (
              <p className="flex items-center gap-2 text-xs font-semibold text-tinta-suave">
                <LoaderCircle className="size-3.5 animate-spin" />
                Calculando envío y total…
              </p>
            ) : null}
            {quoteStatus === "error" ? (
              <div className="rounded-lg bg-error/5 p-3 text-xs text-error">
                <p className="font-bold">No pudimos calcular el envío.</p>
                <button
                  type="button"
                  onClick={() => setQuoteVersion((value) => value + 1)}
                  className="mt-1 font-bold underline"
                >
                  Intentar de nuevo
                </button>
              </div>
            ) : null}
            {form.fulfillment === "delivery" && !form.zoneId ? (
              <p className="rounded-lg bg-arena/50 p-3 text-xs text-tinta-suave">
                Elige tu municipio para ver la tarifa de envío.
              </p>
            ) : null}
            {zonesError && form.fulfillment === "delivery" ? (
              <div className="mt-2 rounded-lg bg-alerta/10 p-3 text-xs text-alerta">
                <p className="font-bold">No pudimos cargar los municipios.</p>
                <p className="mt-1">
                  Recarga la página o escríbenos por WhatsApp para cotizar tu
                  entrega.
                </p>
              </div>
            ) : null}

            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-tinta-suave">Subtotal</dt>
                <dd className="price-tabular font-bold text-bosque">
                  {formatCOP(quoteData?.subtotal_cop)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-tinta-suave">Envío</dt>
                <dd className="price-tabular text-right font-bold text-bosque">
                  {!quoteData ? (
                    <span className="text-xs font-semibold text-tinta-suave">
                      Por calcular
                    </span>
                  ) : quoteData.free_shipping_applied ? (
                    <span className="text-exito">Gratis</span>
                  ) : (
                    formatCOP(quoteData.shipping_cop)
                  )}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-borde pt-4">
              <span className="font-display text-xl text-bosque">Total</span>
              <span className="price-tabular text-2xl font-extrabold tracking-[-0.02em] text-ladrillo">
                {formatCOP(quoteData?.total_cop)}
              </span>
            </div>
            {quoteData?.zone?.eta_text ? (
              <p className="mt-1 text-[11px] text-tinta-suave">
                Entrega estimada: {quoteData.zone.eta_text}
              </p>
            ) : null}

            {quoteIssues.length > 0 ? (
              <div className="mt-4 rounded-lg border border-error/30 bg-error/5 p-3 text-xs text-error" role="alert">
                <p className="font-bold">Revisa tu carrito:</p>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  {quoteIssues.map((issue) => {
                    const item = items.find(
                      (line) => line.variantId === issue.variant_id,
                    );
                    return (
                      <li key={`${issue.code}-${issue.variant_id}`}>
                        {item
                          ? `${item.productName} · ${item.variantName}: `
                          : ""}
                        {quoteIssueMessage(issue)}
                      </li>
                    );
                  })}
                </ul>
                <Link href="/carrito" className="mt-2 inline-block font-bold underline">
                  Editar carrito
                </Link>
              </div>
            ) : null}

            <Link
              href="/carrito"
              className="mt-4 flex items-center justify-center text-xs font-bold text-bosque underline decoration-ladrillo decoration-2 underline-offset-4"
            >
              Editar carrito
            </Link>

            <div className="mt-4 rounded-lg bg-arena/45 p-3 text-[11px] leading-relaxed text-tinta-suave">
              <p className="font-bold text-bosque">Compra protegida</p>
              <p className="mt-1 flex items-center gap-1.5">
                <MapPin className="size-3.5 text-ladrillo" />
                Entrega local · {FULFILLMENT_LABELS[form.fulfillment]}
              </p>
            </div>

          <div className="mt-4 border-t border-borde pt-4">
            <label className="flex cursor-pointer items-start gap-3 text-sm text-tinta-suave">
              <input
                type="checkbox"
                checked={form.privacy}
                onChange={(event) => update("privacy", event.target.checked)}
                aria-invalid={Boolean(fieldErrors.privacy)}
                aria-describedby={
                  fieldErrors.privacy ? "privacy-error" : undefined
                }
                className="mt-0.5 size-5 rounded border-borde accent-ladrillo focus-visible:ring-2 focus-visible:ring-ladrillo"
              />
              <span>
                Acepto la{" "}
                <Link
                  href="/privacidad"
                  className="font-bold text-ladrillo underline"
                  target="_blank"
                >
                  política de privacidad
                </Link>{" "}
                y el tratamiento de mis datos para atender el pedido y la
                entrega.
              </span>
            </label>
            {fieldErrors.privacy ? (
              <p id="privacy-error" className="mt-2 text-xs font-semibold text-error">
                {fieldErrors.privacy}
              </p>
            ) : null}

            <div
              aria-hidden="true"
              className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden"
            >
              <label htmlFor="website">No completar</label>
              <input
                id="website"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(event) => setHoneypot(event.target.value)}
              />
            </div>

            {Object.values(fieldErrors).some(Boolean) ? (
              <p role="alert" className="mt-3 text-xs font-bold text-error">
                Revisa los campos marcados en rojo.
              </p>
            ) : null}

            {submitError ? (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-error/30 bg-error/5 p-4 text-sm text-error"
              >
                <p className="flex items-start gap-2 font-bold">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                  {submitError}
                </p>
                {stockIssues.length > 0 ? (
                  <>
                    <ul className="mt-2 list-disc space-y-1 pl-6 text-xs">
                      {stockIssues.map((issue) => {
                        const item = items.find(
                          (line) => line.variantId === issue.variant_id,
                        );
                        return (
                          <li key={`${issue.code}-${issue.variant_id}`}>
                            {item
                              ? `${item.productName} · ${item.variantName}: `
                              : ""}
                            {quoteIssueMessage(issue)}
                          </li>
                        );
                      })}
                    </ul>
                    <Link
                      href="/carrito"
                      className="mt-2 inline-block text-xs font-bold underline"
                    >
                      Revisar carrito
                    </Link>
                  </>
                ) : null}
              </div>
            ) : null}

            <Button
              type="submit"
              size="lg"
              disabled={submitDisabled}
              className="mt-5 w-full"
            >
              {submitting ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" />
                  Creando pedido…
                </>
              ) : (
                <>
                  Crear pedido
                  <ArrowRight className="size-4" />
                </>
              )}
            </Button>
            <p className="mt-3 text-center text-[11px] leading-relaxed text-tinta-suave">
              Al crear el pedido queda pendiente de confirmación. No se cobra
              nada en este paso.
            </p>
          </div>
          </div>
        </aside>
      </form>
    </Container>
  );
}
