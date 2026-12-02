import { cache } from "react";
import { ApiError, getCategories, getProduct, getProducts } from "./api";
import type { Category, Product, ProductListResponse } from "@/types/api";

export type CatalogSearchParams = Record<
  string,
  string | string[] | undefined
>;

export type LoadResult<T> =
  | { status: "ok"; data: T }
  | { status: "not_found" }
  | { status: "error" };

export const loadCategories = cache(
  async (): Promise<LoadResult<Category[]>> => {
    try {
      const response = await getCategories();
      return { status: "ok", data: response.data ?? [] };
    } catch {
      return { status: "error" };
    }
  },
);

export const loadProduct = cache(
  async (slug: string): Promise<LoadResult<Product>> => {
    try {
      return { status: "ok", data: await getProduct(slug) };
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return { status: "not_found" };
      }
      return { status: "error" };
    }
  },
);

export async function loadProducts(
  params: Record<string, string | number | boolean | undefined>,
): Promise<LoadResult<ProductListResponse>> {
  try {
    return { status: "ok", data: await getProducts(params) };
  } catch {
    return { status: "error" };
  }
}

export async function loadFeaturedProducts(limit = 4) {
  const featured = await loadProducts({ featured: true, limit, sort: "featured" });
  if (featured.status !== "ok" || featured.data.data.length > 0) {
    return featured;
  }
  return loadProducts({ limit, sort: "newest" });
}

export function firstParam(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export function parsePage(value: string | string[] | undefined) {
  const parsed = Number(firstParam(value));
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

export function catalogHref(
  basePath: string,
  params: CatalogSearchParams,
  overrides: Record<string, string | number | null | undefined>,
) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      for (const item of value) search.append(key, item);
    } else if (value) {
      search.set(key, value);
    }
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined || value === null || value === "") {
      search.delete(key);
    } else {
      search.set(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}
