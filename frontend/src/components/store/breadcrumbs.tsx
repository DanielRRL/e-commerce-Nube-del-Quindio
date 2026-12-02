import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { SITE } from "@/lib/site";

export type Crumb = { href: string; label: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Ruta de navegación" className="text-sm">
      <ol className="flex flex-wrap items-center gap-1.5 text-tinta-suave">
        <li>
          <Link
            href="/"
            aria-label="Inicio"
            className="inline-flex items-center gap-1.5 rounded py-1 font-semibold hover:text-ladrillo"
          >
            <Home className="size-3.5" />
            Inicio
          </Link>
        </li>
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={item.href} className="flex items-center gap-1.5">
              <ChevronRight className="size-3.5 text-borde" aria-hidden />
              {last ? (
                <span aria-current="page" className="font-semibold text-bosque">
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="rounded py-1 font-semibold hover:text-ladrillo"
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function BreadcrumbsJsonLd({ items }: { items: Crumb[] }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: "Inicio", url: SITE.url },
      ...items.map((item) => ({
        name: item.label,
        url: `${SITE.url}${item.href}`,
      })),
    ].map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
