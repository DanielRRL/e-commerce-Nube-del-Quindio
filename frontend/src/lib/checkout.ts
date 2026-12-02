export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending_confirmation: "Pendiente de confirmación",
  confirmed: "Confirmado",
  preparing: "En preparación",
  ready: "Listo para entregar",
  in_transit: "En camino",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: "Pago pendiente",
  paid: "Pagado",
  partial: "Pago parcial",
  refunded: "Reembolsado",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  whatsapp: "Coordinar por WhatsApp",
  transfer: "Transferencia bancaria",
  cash_on_delivery: "Pago contraentrega",
};

export const FULFILLMENT_LABELS: Record<string, string> = {
  delivery: "Entrega a domicilio",
  pickup: "Recoger en tienda",
};

export const SHIPPING_CLASS_LABELS: Record<string, string> = {
  boxed: "Empaque protegido",
  standard: "Entrega estándar",
  oversized: "Producto voluminoso",
  split: "Entrega dividida",
};

export function quoteIssueMessage(issue: { code: string; message?: string }) {
  switch (issue.code) {
    case "OUT_OF_STOCK":
      return "No hay stock suficiente para esta medida.";
    case "BUNDLE_INCOMPLETE":
      return "Este combo no tiene todas sus piezas configuradas.";
    case "BUNDLE_INVALID":
      return "Este combo tiene una configuración inválida.";
    default:
      return issue.message || "Esta pieza no está disponible.";
  }
}

const CHECKOUT_KEY = "nq-checkout-idempotency";

export function normalizePhoneCO(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("57")) return digits.slice(2);
  return digits;
}

export function formatPhoneCO(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("57")) {
    return `+57 ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  if (digits.length === 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  return value;
}

export function isValidEmail(value: string) {
  if (!value.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function checkoutSignature(
  items: { variantId: string; quantity: number }[],
) {
  return items
    .map((item) => `${item.variantId}:${item.quantity}`)
    .sort()
    .join("|");
}

function createUUID() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === "x" ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function getCheckoutIdempotencyKey(signature: string) {
  if (typeof window === "undefined") return createUUID();

  try {
    const stored = window.sessionStorage.getItem(CHECKOUT_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as { key?: string; signature?: string };
      if (parsed.key && parsed.signature === signature) return parsed.key;
    }
  } catch {
    // Ignore storage failures and fall back to a fresh key.
  }

  const key = createUUID();
  try {
    window.sessionStorage.setItem(
      CHECKOUT_KEY,
      JSON.stringify({ key, signature }),
    );
  } catch {
    // The key still works for this page session.
  }
  return key;
}

export function resetCheckoutIdempotencyKey() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(CHECKOUT_KEY);
  } catch {
    // Ignore storage failures.
  }
}
