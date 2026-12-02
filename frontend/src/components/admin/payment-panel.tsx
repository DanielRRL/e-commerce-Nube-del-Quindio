"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { adminUpdateOrderPayment } from "@/lib/admin-api";
import { PAYMENT_STATUS_LABELS } from "@/lib/checkout";

export function PaymentPanel({
  orderId,
  status,
  reference,
  method,
}: {
  orderId: string;
  status: string;
  reference?: string;
  method: string;
}) {
  const router = useRouter();
  const [paymentStatus, setPaymentStatus] = useState(status);
  const [paymentReference, setPaymentReference] = useState(reference ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const dirty =
    paymentStatus !== status || paymentReference.trim() !== (reference ?? "").trim();

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await adminUpdateOrderPayment(
        orderId,
        paymentStatus,
        paymentReference.trim() || undefined,
      );
      setSuccess("Pago actualizado.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "No pudimos actualizar el pago.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-card border border-borde bg-papel p-5 shadow-sm">
      <h2 className="font-display text-2xl text-bosque">Pago</h2>
      <p className="mt-1 text-xs text-tinta-suave">
        Método del pedido: <span className="font-semibold">{method}</span>
      </p>

      <form onSubmit={handleSave} className="mt-4 space-y-3">
        <div>
          <label
            htmlFor="payment-status"
            className="mb-1 block text-[11px] font-bold text-bosque"
          >
            Estado del pago
          </label>
          <select
            id="payment-status"
            value={paymentStatus}
            onChange={(event) => setPaymentStatus(event.target.value)}
            className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-bosque focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
          >
            {Object.entries(PAYMENT_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="payment-reference"
            className="mb-1 block text-[11px] font-bold text-bosque"
          >
            Referencia (opcional)
          </label>
          <input
            id="payment-reference"
            value={paymentReference}
            onChange={(event) => setPaymentReference(event.target.value)}
            placeholder="TRX-123456"
            className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
          />
        </div>
        <Button
          type="submit"
          size="sm"
          disabled={loading || !dirty}
          className="w-full"
        >
          {loading ? (
            <>
              <LoaderCircle className="size-4 animate-spin" />
              Guardando…
            </>
          ) : (
            <>
              <Save className="size-4" />
              Guardar pago
            </>
          )}
        </Button>
      </form>

      {error ? (
        <p role="alert" className="mt-3 rounded-lg bg-error/5 p-2.5 text-xs font-semibold text-error">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="mt-3 rounded-lg bg-exito/10 p-2.5 text-xs font-semibold text-exito">
          {success}
        </p>
      ) : null}
    </section>
  );
}
