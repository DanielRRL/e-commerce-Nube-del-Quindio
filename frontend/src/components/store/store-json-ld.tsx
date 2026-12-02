import { SITE } from "@/lib/site";
import type { StoreSettings } from "@/types/api";

export function StoreJsonLd({ settings }: { settings: StoreSettings }) {
  const telephone = settings.whatsapp_number
    ? `+${settings.whatsapp_number.replace(/\D/g, "")}`
    : undefined;

  const store = {
    "@type": "FurnitureStore",
    "@id": `${SITE.url}/#store`,
    name: settings.business_name,
    description: SITE.description,
    url: SITE.url,
    telephone,
    email: settings.email || undefined,
    image: `${SITE.url}/images/brand/og-default.jpg`,
    logo: `${SITE.url}/images/brand/logo.svg`,
    priceRange: "$$",
    currenciesAccepted: "COP",
    paymentAccepted: [
      settings.transfer_enabled ? "Transferencia bancaria" : "",
      settings.cash_on_delivery_enabled ? "Pago contraentrega" : "",
      "Coordinación por WhatsApp",
    ]
      .filter(Boolean)
      .join(", "),
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.address || undefined,
      addressLocality: settings.city || "Armenia",
      addressRegion: settings.department || "Quindío",
      addressCountry: "CO",
    },
    areaServed: [
      { "@type": "City", name: "Armenia" },
      { "@type": "AdministrativeArea", name: "Quindío" },
    ],
    openingHours: settings.opening_hours || undefined,
    sameAs: [
      settings.instagram_url,
      settings.facebook_url,
      settings.tiktok_url,
    ].filter(Boolean),
  };

  const website = {
    "@type": "WebSite",
    "@id": `${SITE.url}/#website`,
    url: SITE.url,
    name: settings.business_name,
    inLanguage: "es-CO",
    publisher: { "@id": `${SITE.url}/#store` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE.url}/productos?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [store, website],
        }),
      }}
    />
  );
}
