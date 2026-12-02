import { apiFetch } from "./api";
import type {
  AdminCategory,
  AdminOrder,
  AdminOrderPage,
  AdminProductPage,
  AdminUser,
  DashboardSummary,
} from "@/types/admin";
import type {
  DeliveryZone,
  ImageAsset,
  Product,
  StoreSettings,
  Variant,
} from "@/types/api";

type QueryParams = Record<string, string | number | undefined>;

function withQuery(path: string, params: QueryParams = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

export function adminLogin(email: string, password: string) {
  return apiFetch<{ data: AdminUser }>("/api/v1/admin/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export function adminLogout() {
  return apiFetch<void>("/api/v1/admin/auth/logout", { method: "POST" });
}

export function adminDashboard() {
  return apiFetch<DashboardSummary>("/api/v1/admin/dashboard");
}

export function adminOrders(params: QueryParams = {}) {
  return apiFetch<AdminOrderPage>(
    withQuery("/api/v1/admin/orders", params),
  );
}

export function adminOrder(id: string) {
  return apiFetch<AdminOrder>(`/api/v1/admin/orders/${id}`);
}

export function adminUpdateOrderStatus(
  id: string,
  status: string,
  note?: string,
) {
  return apiFetch<AdminOrder>(`/api/v1/admin/orders/${id}/status`, {
    method: "PATCH",
    body: { status, note },
  });
}

export function adminUpdateOrderPayment(
  id: string,
  status: string,
  reference?: string,
) {
  return apiFetch<AdminOrder>(`/api/v1/admin/orders/${id}/payment`, {
    method: "PATCH",
    body: { status, reference },
  });
}

export function adminUpdateOrderNotes(id: string, internalNotes: string) {
  return apiFetch<AdminOrder>(`/api/v1/admin/orders/${id}/notes`, {
    method: "PATCH",
    body: { internal_notes: internalNotes },
  });
}

export function adminUpdateOrderDelivery(
  id: string,
  body: Record<string, string | undefined>,
) {
  return apiFetch<AdminOrder>(`/api/v1/admin/orders/${id}/delivery`, {
    method: "PATCH",
    body,
  });
}

export function adminProducts(params: QueryParams = {}) {
  return apiFetch<AdminProductPage>(
    withQuery("/api/v1/admin/products", params),
  );
}

export function adminProduct(id: string) {
  return apiFetch<Product>(`/api/v1/admin/products/${id}`);
}

export function adminCategories() {
  return apiFetch<{ data: AdminCategory[] }>("/api/v1/admin/categories");
}

export function adminCreateProduct(body: unknown) {
  return apiFetch<Product>("/api/v1/admin/products", {
    method: "POST",
    body,
  });
}

export function adminUpdateProduct(id: string, body: unknown) {
  return apiFetch<Product>(`/api/v1/admin/products/${id}`, {
    method: "PUT",
    body,
  });
}

export function adminArchiveProduct(id: string) {
  return apiFetch<void>(`/api/v1/admin/products/${id}`, { method: "DELETE" });
}

export function adminCreateVariant(productId: string, body: unknown) {
  return apiFetch<Variant>(`/api/v1/admin/products/${productId}/variants`, {
    method: "POST",
    body,
  });
}

export function adminUpdateVariant(variantId: string, body: unknown) {
  return apiFetch<Variant>(`/api/v1/admin/variants/${variantId}`, {
    method: "PUT",
    body,
  });
}

export function adminArchiveVariant(variantId: string) {
  return apiFetch<void>(`/api/v1/admin/variants/${variantId}`, {
    method: "DELETE",
  });
}

export function adminValidateImage(url: string) {
  return apiFetch<{
    drive_file_id: string;
    source_url: string;
    preview_url: string;
    content_type: string;
    size_bytes: number;
  }>("/api/v1/admin/media/drive/validate", {
    method: "POST",
    body: { url },
  });
}

export function adminAddImage(
  productId: string,
  body: { source_type: string; source_url: string; alt: string; sort_order: number },
) {
  return apiFetch<ImageAsset>(`/api/v1/admin/products/${productId}/images`, {
    method: "POST",
    body,
  });
}

export function adminDeleteImage(productId: string, imageId: string) {
  return apiFetch<void>(
    `/api/v1/admin/products/${productId}/images/${imageId}`,
    { method: "DELETE" },
  );
}

export function adminAdjustStock(
  variantId: string,
  body: { mode: "delta" | "set"; quantity: number; reason: string; note?: string },
) {
  return apiFetch<unknown>(`/api/v1/admin/variants/${variantId}/stock`, {
    method: "POST",
    body,
  });
}

export function adminSettings() {
  return apiFetch<StoreSettings>("/api/v1/admin/settings");
}

export function adminUpdateSettings(body: StoreSettings) {
  return apiFetch<StoreSettings>("/api/v1/admin/settings", {
    method: "PUT",
    body,
  });
}

export function adminDeliveryZones() {
  return apiFetch<{ data: DeliveryZone[] }>("/api/v1/admin/delivery-zones");
}

export function adminCreateCategory(body: unknown) {
  return apiFetch<AdminCategory>("/api/v1/admin/categories", {
    method: "POST",
    body,
  });
}

export function adminUpdateCategory(id: string, body: unknown) {
  return apiFetch<AdminCategory>(`/api/v1/admin/categories/${id}`, {
    method: "PUT",
    body,
  });
}

export function adminArchiveCategory(id: string) {
  return apiFetch<void>(`/api/v1/admin/categories/${id}`, {
    method: "DELETE",
  });
}

export function adminCreateDeliveryZone(body: unknown) {
  return apiFetch<DeliveryZone>("/api/v1/admin/delivery-zones", {
    method: "POST",
    body,
  });
}

export function adminUpdateDeliveryZone(id: string, body: unknown) {
  return apiFetch<DeliveryZone>(`/api/v1/admin/delivery-zones/${id}`, {
    method: "PUT",
    body,
  });
}

export function adminArchiveDeliveryZone(id: string) {
  return apiFetch<void>(`/api/v1/admin/delivery-zones/${id}`, {
    method: "DELETE",
  });
}

export function adminSetBundleComponents(
  variantId: string,
  components: { component_variant_id: string; quantity: number }[],
) {
  return apiFetch<void>(`/api/v1/admin/variants/${variantId}/components`, {
    method: "PUT",
    body: { components },
  });
}
