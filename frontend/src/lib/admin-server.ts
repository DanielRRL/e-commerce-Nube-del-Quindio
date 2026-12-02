import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { API_INTERNAL_URL, ApiError } from "./api";
import type { AdminUser } from "@/types/admin";

const SESSION_COOKIE = "nq_admin_session";

async function sessionCookie() {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value;
}

export async function getAdminSession(): Promise<AdminUser | null> {
  const token = await sessionCookie();
  if (!token) return null;

  try {
    const response = await fetch(`${API_INTERNAL_URL}/api/v1/admin/auth/me`, {
      headers: {
        Accept: "application/json",
        Cookie: `${SESSION_COOKIE}=${token}`,
      },
      cache: "no-store",
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { data?: AdminUser };
    return payload.data ?? null;
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<AdminUser> {
  const user = await getAdminSession();
  if (!user) redirect("/admin/login");
  return user;
}

export async function adminServerFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = await sessionCookie();
  if (!token) redirect("/admin/login");

  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  headers.set("Cookie", `${SESSION_COOKIE}=${token}`);

  const response = await fetch(`${API_INTERNAL_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (response.status === 401) redirect("/admin/login");

  if (!response.ok) {
    let payload: {
      error?: { code?: string; message?: string; details?: unknown };
    } = {};
    try {
      payload = await response.json();
    } catch {
      // Keep the generic message.
    }
    throw new ApiError(
      response.status,
      payload.error?.message ?? "No se pudo completar la solicitud.",
      payload.error?.code ?? "API_ERROR",
      payload.error?.details,
    );
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
