"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  LoaderCircle,
  PackageCheck,
  Truck,
  XCircle,
} from "lucide-react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { ApiError } from "@/lib/api";
import { adminUpdateOrderStatus } from "@/lib/admin-api";

type Action = {
  status: string;
  label: string;
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  icon: typeof Check;
};

const nextActions: Record<string, Action[]> = {
  pending_confirmation: [
    {
      status: "confirmed",
      label: "Confirmar pedido",
      title: "Confirmar pedido y descontar stock",
      description:
        "Se validará y descontará el stock de cada variante en una sola transacción. Si alguna pieza no alcanza, el pedido no se confirma y verás el detalle.",
      confirmLabel: "Confirmar y descontar",
      icon: Check,
    },
    {
      status: "cancelled",
      label: "Cancelar pedido",
      title: "Cancelar este pedido",
      description:
        "El pedido quedará cancelado. Si ya estaba confirmado, el stock se devuelve una sola vez.",
      confirmLabel: "Cancelar pedido",
      danger: true,
      icon: XCircle,
    },
  ],
  confirmed: [
    {
      status: "preparing",
      label: "Marcar en preparación",
      title: "Pasar a preparación",
      description:
        "Marca el pedido como en preparación para saber que ya estás alistando las piezas.",
      confirmLabel: "Marcar en preparación",
      icon: PackageCheck,
    },
    {
      status: "cancelled",
      label: "Cancelar pedido",
      title: "Cancelar este pedido",
      description:
        "El pedido quedará cancelado y el stock se devolverá una sola vez.",
      confirmLabel: "Cancelar y devolver stock",
      danger: true,
      icon: XCircle,
    },
  ],
  preparing: [
    {
      status: "ready",
      label: "Marcar listo",
      title: "Marcar como listo",
      description:
        "El pedido está listo para entregar o para que el cliente lo recoja.",
      confirmLabel: "Marcar listo",
      icon: PackageCheck,
    },
    {
      status: "cancelled",
      label: "Cancelar pedido",
      title: "Cancelar este pedido",
      description:
        "El pedido quedará cancelado y el stock se devolverá una sola vez.",
      confirmLabel: "Cancelar y devolver stock",
      danger: true,
      icon: XCircle,
    },
  ],
  ready: [
    {
      status: "in_transit",
      label: "Marcar en camino",
      title: "Marcar en camino",
      description:
        "El pedido salió hacia el cliente. Desde aquí ya no se puede cancelar.",
      confirmLabel: "Marcar en camino",
      icon: Truck,
    },
    {
      status: "delivered",
      label: "Marcar entregado",
      title: "Marcar como entregado",
      description:
        "Confirma que el cliente recibió el pedido. Esta acción cierra el flujo principal.",
      confirmLabel: "Marcar entregado",
      icon: Check,
    },
  ],
  in_transit: [
    {
      status: "delivered",
      label: "Marcar entregado",
      title: "Marcar como entregado",
      description:
        "Confirma que el cliente recibió el pedido. Esta acción cierra el flujo principal.",
      confirmLabel: "Marcar entregado",
      icon: Check,
    },
    {
      status: "ready",
      label: "Volver a listo",
      title: "Volver a listo",
      description:
        "Usa esta opción si la entrega no se pudo completar y el pedido vuelve a estar listo.",
      confirmLabel: "Volver a listo",
      icon: PackageCheck,
    },
  ],
};

export function OrderStatusActions({
  orderId,
  status,
}: {
  orderId: string;
  status: string;
}) {
  const router = useRouter();
  const actions = nextActions[status] ?? [];
  const [pendingAction, setPendingAction] = useState<Action | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function runAction() {
    if (!pendingAction) return;
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await adminUpdateOrderStatus(orderId, pendingAction.status);
      setSuccess("Pedido actualizado.");
      setPendingAction(null);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("No pudimos actualizar el pedido. Intenta de nuevo.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-card border border-borde bg-papel p-5 shadow-sm">
      <h2 className="font-display text-2xl text-bosque">Acciones del pedido</h2>
      <p className="mt-1 text-xs text-tinta-suave">
        Confirmar descuenta stock. Cancelar lo devuelve si estaba confirmado.
      </p>

      {actions.length === 0 ? (
        <p className="mt-4 rounded-lg bg-arena/40 p-3 text-sm text-tinta-suave">
          No hay acciones pendientes para este estado.
        </p>
      ) : (
        <div className="mt-4 space-y-2">
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.status}
                type="button"
                onClick={() => {
                  setPendingAction(action);
                  setError(null);
                  setSuccess(null);
                }}
                className={
                  action.danger
                    ? "flex min-h-11 w-full items-center gap-2 rounded-lg border border-error/30 px-3.5 text-left text-sm font-bold text-error hover:bg-error/5"
                    : "flex min-h-11 w-full items-center gap-2 rounded-lg bg-bosque px-3.5 text-left text-sm font-bold text-crema hover:bg-[#1B3422]"
                }
              >
                <Icon className="size-4" />
                {action.label}
                <ArrowRight className="ml-auto size-4" />
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-tinta-suave">
          <LoaderCircle className="size-3.5 animate-spin" />
          Actualizando pedido…
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg bg-error/5 p-3 text-xs font-semibold text-error"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="mt-3 rounded-lg bg-exito/10 p-3 text-xs font-semibold text-exito">
          {success}
        </p>
      ) : null}

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={pendingAction?.title ?? ""}
        description={pendingAction?.description ?? ""}
        confirmLabel={pendingAction?.confirmLabel ?? "Confirmar"}
        danger={pendingAction?.danger}
        pending={loading}
        onConfirm={runAction}
        onCancel={() => {
          if (!loading) setPendingAction(null);
        }}
      />
    </section>
  );
}
