import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito_Sans } from "next/font/google";
import { SITE } from "@/lib/site";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-fraunces",
});

const nunito = Nunito_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-nunito",
  weight: ["400", "600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} | Colchones y descanso en Armenia`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: [
    "colchones Armenia",
    "colchones Quindío",
    "base cama Armenia",
    "combos colchón",
    "almohadas Armenia",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: SITE.name,
    title: `${SITE.name} | Descanso cafetero`,
    description: SITE.description,
    images: [
      {
        url: "/images/brand/og-default.jpg",
        width: 1200,
        height: 630,
        alt: "Nube Quindío, descanso cafetero",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} | Descanso cafetero`,
    description: SITE.description,
    images: ["/images/brand/og-default.jpg"],
  },
  icons: {
    icon: "/images/brand/favicon.svg",
    shortcut: "/images/brand/favicon.svg",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#FFF8EC",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es-CO"
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${nunito.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
