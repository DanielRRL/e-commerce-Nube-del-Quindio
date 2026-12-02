import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Clock3,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  User,
} from "lucide-react";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/admin/status-badge";
import { NotesPanel } from "@/components/admin/notes-panel";
import { OrderStatusActions } from "@/components/admin/order-status-actions";
import { PaymentPanel } from "@/components/admin/payment-panel";
import { ButtonLink } from "@/components/ui/button";
import { adminServerFetch } from "@/lib/admin-server";
import { formatAdminDate } from "@/lib/admin-format";
import { ApiError } from "@/lib/api";
import {
  FULFILLMENT_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  formatPhoneCO,
} from "@/lib/checkout";
import { formatCOP } from "@/lib/money";
import { whatsappLink } from "@/lib/whatsapp";
import type { AdminOrder } from "@/types/admin";

export const metadata: Metadata = {
  title: "Pedido",
};

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let order: AdminOrder | null = null;
  let notFoundError = false;
  try {
    order = await adminServerFetch<AdminOrder>(
      `/api/v1/admin/orders/${id}`,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFoundError = true;
    }
  }

  if (notFoundError) notFound();

  if (!order) {
    return (
      <div className="rounded-card border border-error/30 bg-papel p-8 text-center shadow-sm">
        <AlertTriangle className="mx-auto size-7 text-error" />
        <h1 className="mt-3 font-display text-3xl text-bosque">
          No pudimos cargar el pedido.
        </h1>
        <p className="mt-2 text-sm text-tinta-suave">
          Vuelve a la lista e intenta de nuevo.
        </p>
        <ButtonLink href="/admin/pedidos" className="mt-4">
          Volver a pedidos
        </ButtonLink>
      </div>
    );
  }

  const history = order.status_history ?? [];
  const customerWhatsApp = whatsappLink(
    `Hola ${order.customer_name}, te escribimos de Nube Quindío por tu pedido #${order.order_number}.`,
    order.customer_phone,
  );
  const itemCount = order.items.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  return (
    <div className="space-y-5">
      <Link
        href="/admin/pedidos"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-tinta-suave hover:text-ladrillo"
      >
        <ArrowLeft className="size-4" />
        Volver a pedidos
      </Link>

      <div className="rounded-card border border-borde bg-papel p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-4xl leading-none text-bosque">
                Pedido #{order.order_number}
              </h1>
              <OrderStatusBadge status={order.status} />
              <PaymentStatusBadge status={order.payment_status} />
            </div>
            <p className="mt-2 text-xs text-tinta-suave">
              {formatAdminDate(order.created_at)} ·{" "}
              {FULFILLMENT_LABELS[order.fulfillment_type] ??
                order.fulfillment_type}
            </p>
            <p className="mt-3 text-sm text-tinta-suave">
              {order.customer_name} · {formatPhoneCO(order.customer_phone)}
              {order.shipping_city ? ` · ${order.shipping_city}` : ""}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <p className="price-tabular text-2xl font-extrabold text-ladrillo">
              {formatCOP(order.total_cop)}
            </p>
            <ButtonLink
              href={customerWhatsApp}
              target="_blank"
              rel="noreferrer"
              size="sm"
            >
              <MessageCircle className="size-4" />
              Escribir al cliente
            </ButtonLink>
          </div>
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <section className="rounded-card border border-borde bg-papel p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-borde pb-3">
              <h2 className="font-display text-2xl text-bosque">
                Productos del pedido
              </h2>
              <span className="text-xs text-tinta-suave">
                {itemCount} {itemCount === 1 ? "unidad" : "unidades"}
              </span>
            </div>
            <ul className="divide-y divide-borde">
              {order.items.map((item) => (
                <li key={item.id} className="py-3.5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-bosque">
                        {item.product_name}
                      </p>
                      <p className="mt-0.5 text-xs text-tinta-suave">
                        {item.variant_name} · {item.sku} · ×{item.quantity}
                      </p>
                      {item.components && item.components.length > 0 ? (
                        <ul className="mt-2 space-y-0.5 rounded-lg bg-arena/40 p-2.5 text-[11px] text-tinta-suave">
                          {item.components.map((component, index) => (
                            <li key={`${component.component_sku}-${index}`}>
                              {component.quantity} ×{" "}
                              {component.component_name}{" "}
                              <span className="text-tinta-suave/70">
                                ({component.component_sku})
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                    <p className="price-tabular shrink-0 text-sm font-bold text-bosque">
                      {formatCOP(item.line_total_cop)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-1.5 border-t border-borde pt-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-tinta-suave">Subtotal</dt>
                <dd className="price-tabular font-semibold text-bosque">
                  {formatCOP(order.subtotal_cop)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-tinta-suave">Envío</dt>
                <dd className="price-tabular font-semibold text-bosque">
                  {order.shipping_cop === 0
                    ? "Gratis"
                    : formatCOP(order.shipping_cop)}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-borde pt-2">
                <dt className="font-display text-lg text-bosque">Total</dt>
                <dd className="price-tabular text-lg font-extrabold text-ladrillo">
                  {formatCOP(order.total_cop)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-card border border-borde bg-papel p-5 shadow-sm">
            <h2 className="font-display text-2xl text-bosque">
              Cliente y entrega
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 text-sm">
                <p className="flex items-center gap-2 font-semibold text-bosque">
                  <User className="size-4 text-ladrillo" />
                  {order.customer_name}
                </p>
                <p className="flex items-center gap-2 text-tinta-suave">
                  <Phone className="size-4 text-ladrillo" />
                  {formatPhoneCO(order.customer_phone)}
                </p>
                {order.customer_email ? (
                  <p className="flex items-center gap-2 break-all text-tinta-suave">
                    <Mail className="size-4 shrink-0 text-ladrillo" />
                    {order.customer_email}
                  </p>
                ) : null}
              </div>
              <div className="space-y-2 text-sm">
                <p className="flex items-start gap-2 font-semibold text-bosque">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-ladrillo" />
                  {order.fulfillment_type === "pickup" ? (
                    "Recoge en tienda"
                  ) : (
                    <span>
                      {order.shipping_address}
                      <span className="mt-0.5 block text-xs font-normal text-tinta-suave">
                        {[
                          order.shipping_neighborhood,
                          order.shipping_city,
                          order.shipping_department,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </span>
                  )}
                </p>
                {order.shipping_notes ? (
                  <p className="rounded-lg bg-arena/40 p-2.5 text-xs italic text-tinta-suave">
                    “{order.shipping_notes}”
                  </p>
                ) : null}
                <p className="text-xs text-tinta-suave">
                  Pago:{" "}
                  <span className="font-semibold text-bosque">
                    {PAYMENT_METHOD_LABELS[order.payment_method] ??
                      order.payment_method}
                  </span>
                </p>
                {order.customer_notes ? (
                  <p className="text-xs text-tinta-suave">
                    Nota del cliente:{" "}
                    <span className="italic">{order.customer_notes}</span>
                  </p>
                ) : null}
              </div>
            </div>
            {order.utm?.source || order.utm?.campaign ? (
              <p className="mt-4 border-t border-borde pt-3 text-[11px] text-tinta-suave">
                Origen:{" "}
                {[order.utm.source, order.utm.medium, order.utm.campaign]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null}
          </section>

          <section className="rounded-card border border-borde bg-papel p-5 shadow-sm">
            <h2 className="font-display text-2xl text-bosque">
              Historial del pedido
            </h2>
            {history.length === 0 ? (
              <p className="mt-3 text-sm text-tinta-suave">
                Sin movimientos registrados.
              </p>
            ) : (
              <ol className="mt-4 space-y-3">
                {history.map((entry) => (
                  <li key={entry.id} className="flex gap-3">
                    <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-arena text-bosque">
                      <Clock3 className="size-3.5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-bosque">
                        {ORDER_STATUS_LABELS[entry.to_status] ??
                          entry.to_status}
                      </p>
                      <p className="text-[11px] text-tinta-suave">
                        {formatAdminDate(entry.created_at)}
                        {entry.note ? ` · ${entry.note}` : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <OrderStatusActions
            key={`${order.id}-${order.status}`}
            orderId={order.id}
            status={order.status}
          />
          <PaymentPanel
            key={`${order.id}-${order.payment_status}-${order.payment_reference ?? ""}`}
            orderId={order.id}
            status={order.payment_status}
            reference={order.payment_reference}
            method={
              PAYMENT_METHOD_LABELS[order.payment_method] ??
              order.payment_method
            }
          />
          <NotesPanel
            key={`${order.id}-notes`}
            orderId={order.id}
            notes={order.internal_notes ?? ""}
          />
        </aside>
      </div>
    </div>
  );
}
