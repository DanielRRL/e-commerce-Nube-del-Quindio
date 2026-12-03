import type {
  Category,
  CheckoutQuote,
  CheckoutQuoteRequest,
  DeliveryZone,
  Order,
  OrderInput,
  PublicOrder,
  Product,
  ProductListResponse,
  StoreSettings,
} from "@/types/api";

export const API_INTERNAL_URL =
  process.env.API_INTERNAL_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, message: string, code = "API_ERROR", details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  next?: { revalidate?: number; tags?: string[] };
};

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const base = typeof window === "undefined" ? API_INTERNAL_URL : "";
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const { body, next, cache, ...rest } = options;
  const fetchOptions: RequestInit & {
    next?: { revalidate?: number; tags?: string[] };
  } = {
    ...rest,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  };
  if (next) {
    fetchOptions.next = next;
  } else {
    fetchOptions.cache = cache ?? "no-store";
  }

  const response = await fetch(`${base}${path}`, fetchOptions);

  if (!response.ok) {
    let payload: {
      error?: { code?: string; message?: string; details?: unknown };
    } = {};
    try {
      payload = await response.json();
    } catch {
      // Keep the generic message when the backend returns a non-JSON error.
    }
    throw new ApiError(
      response.status,
      payload.error?.message ?? "No se pudo completar la solicitud.",
      payload.error?.code ?? "API_ERROR",
      payload.error?.details,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export function getStore() {
  return apiFetch<StoreSettings>("/api/v1/store", {
    next: { revalidate: 60 },
  });
}

export function getCategories() {
  return apiFetch<{ data: Category[] }>("/api/v1/categories");
}

export function getProducts(
  params: Record<string, string | number | boolean | undefined> = {},
) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return apiFetch<ProductListResponse>(
    `/api/v1/products${query ? `?${query}` : ""}`,
  );
}

export function getProduct(slug: string) {
  return apiFetch<Product>(`/api/v1/products/${encodeURIComponent(slug)}`);
}

export function getDeliveryZones() {
  return apiFetch<{ data: DeliveryZone[] }>("/api/v1/delivery-zones");
}

export function quoteCheckout(body: CheckoutQuoteRequest) {
  return apiFetch<CheckoutQuote>("/api/v1/checkout/quote", {
    method: "POST",
    body,
  });
}

export function createOrder(body: OrderInput) {
  return apiFetch<Order>("/api/v1/orders", {
    method: "POST",
    body,
  });
}

export function getOrder(orderNumber: number | string, token: string) {
  return apiFetch<PublicOrder>(
    `/api/v1/orders/${encodeURIComponent(String(orderNumber))}?token=${encodeURIComponent(token)}`,
  );
}
