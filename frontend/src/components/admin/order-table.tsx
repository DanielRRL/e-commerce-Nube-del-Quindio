import Link from "next/link";
import { ChevronRight } from "lucide-react";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/admin/status-badge";
import { formatAdminDate } from "@/lib/admin-format";
import { formatPhoneCO } from "@/lib/checkout";
import { formatCOP } from "@/lib/money";
import type { AdminOrderSummary } from "@/types/admin";

export function AdminOrderTable({
  orders,
  emptyMessage = "Todavía no hay pedidos.",
}: {
  orders: AdminOrderSummary[];
  emptyMessage?: string;
}) {
  if (orders.length === 0) {
    return (
      <div className="rounded-card border border-dashed border-borde bg-papel/60 px-5 py-10 text-center text-sm text-tinta-suave">
        {emptyMessage}
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-hidden rounded-card border border-borde bg-papel md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-arena/40 text-[10px] uppercase tracking-[0.1em] text-tinta-suave">
            <tr>
              <th className="px-4 py-3 font-bold">Pedido</th>
              <th className="px-4 py-3 font-bold">Cliente</th>
              <th className="px-4 py-3 font-bold">Ciudad</th>
              <th className="px-4 py-3 text-right font-bold">Total</th>
              <th className="px-4 py-3 font-bold">Estado</th>
              <th className="px-4 py-3 font-bold">Pago</th>
              <th className="px-4 py-3 font-bold">Fecha</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-borde">
            {orders.map((order) => (
              <tr key={order.id} className="hover:bg-arena/20">
                <td className="px-4 py-3 font-bold text-bosque">
                  <Link href={`/admin/pedidos/${order.id}`}>
                    #{order.order_number}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-bosque">
                    {order.customer_name}
                  </p>
                  <p className="text-xs text-tinta-suave">
                    {formatPhoneCO(order.customer_phone)}
                  </p>
                </td>
                <td className="px-4 py-3 text-tinta-suave">
                  {order.shipping_city || "—"}
                </td>
                <td className="price-tabular px-4 py-3 text-right font-bold text-ladrillo">
                  {formatCOP(order.total_cop)}
                </td>
                <td className="px-4 py-3">
                  <OrderStatusBadge status={order.status} />
                </td>
                <td className="px-4 py-3">
                  <PaymentStatusBadge status={order.payment_status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-tinta-suave">
                  {formatAdminDate(order.created_at)}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/admin/pedidos/${order.id}`}
                    aria-label={`Abrir pedido ${order.order_number}`}
                    className="inline-flex size-8 items-center justify-center rounded-lg text-bosque hover:bg-arena"
                  >
                    <ChevronRight className="size-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-2.5 md:hidden">
        {orders.map((order) => (
          <Link
            key={order.id}
            href={`/admin/pedidos/${order.id}`}
            className="block rounded-card border border-borde bg-papel p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-xl text-bosque">
                  #{order.order_number}
                </p>
                <p className="mt-0.5 text-xs text-tinta-suave">
                  {formatAdminDate(order.created_at)}
                </p>
              </div>
              <OrderStatusBadge status={order.status} />
            </div>
            <div className="mt-3 flex items-end justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-bosque">
                  {order.customer_name}
                </p>
                <p className="text-xs text-tinta-suave">
                  {order.shipping_city || "Sin ciudad"} ·{" "}
                  {formatPhoneCO(order.customer_phone)}
                </p>
              </div>
              <p className="price-tabular text-sm font-bold text-ladrillo">
                {formatCOP(order.total_cop)}
              </p>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <PaymentStatusBadge status={order.payment_status} />
              <span className="text-xs font-bold text-ladrillo">
                Ver pedido →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
