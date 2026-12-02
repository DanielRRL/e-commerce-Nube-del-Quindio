import type { MetadataRoute } from "next";
import { loadCategories, loadProducts } from "@/lib/catalog";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    { route: "", priority: 1, changeFrequency: "weekly" as const },
    { route: "/productos", priority: 0.9, changeFrequency: "daily" as const },
    { route: "/combos", priority: 0.9, changeFrequency: "daily" as const },
    { route: "/envios", priority: 0.6, changeFrequency: "monthly" as const },
    {
      route: "/guia-de-medidas",
      priority: 0.6,
      changeFrequency: "monthly" as const,
    },
    { route: "/contacto", priority: 0.5, changeFrequency: "monthly" as const },
    { route: "/privacidad", priority: 0.2, changeFrequency: "yearly" as const },
    { route: "/terminos", priority: 0.2, changeFrequency: "yearly" as const },
  ];

  const [categoriesResult, productsResult] = await Promise.all([
    loadCategories(),
    loadProducts({ limit: 100, sort: "newest" }),
  ]);

  const categoryRoutes =
    categoriesResult.status === "ok"
      ? categoriesResult.data
          .filter((category) => category.product_count > 0)
          .map((category) => ({
            url: `${SITE.url}/categoria/${category.slug}`,
            lastModified: new Date(),
            changeFrequency: "weekly" as const,
            priority: 0.8,
          }))
      : [];

  const productRoutes =
    productsResult.status === "ok"
      ? productsResult.data.data.map((product) => ({
          url: `${SITE.url}/producto/${product.slug}`,
          lastModified: new Date(),
          changeFrequency: "weekly" as const,
          priority: 0.85,
        }))
      : [];

  return [
    ...staticRoutes.map((item) => ({
      url: `${SITE.url}${item.route}`,
      lastModified: new Date(),
      changeFrequency: item.changeFrequency,
      priority: item.priority,
    })),
    ...categoryRoutes,
    ...productRoutes,
  ];
}
