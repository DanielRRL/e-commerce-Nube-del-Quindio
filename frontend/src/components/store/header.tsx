import Image from "next/image";
import Link from "next/link";
import { MessageCircle, Search } from "lucide-react";
import { CartButton } from "@/components/store/cart-button";
import { MobileMenu } from "@/components/store/mobile-menu";
import { Container } from "@/components/ui/container";
import { STORE_LINKS } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";
import type { StoreSettings } from "@/types/api";

export function Header({ settings }: { settings: StoreSettings }) {
  return (
    <header className="sticky top-0 z-40 border-b border-borde/70 bg-crema/95 backdrop-blur">
      <div className="bg-bosque text-crema">
        <Container className="flex min-h-9 items-center justify-center py-1 text-center text-[11px] font-semibold tracking-[0.04em] sm:text-xs">
          {settings.announcement ||
            "Envío local en Armenia y municipios cercanos · Asesoría por WhatsApp"}
        </Container>
      </div>

      <Container className="flex min-h-[72px] items-center gap-3">
        <Link
          href="/"
          aria-label={settings.business_name}
          className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo focus-visible:ring-offset-2 focus-visible:ring-offset-crema"
        >
          <Image
            src="/images/brand/logo.svg"
            alt={settings.business_name}
            width={220}
            height={50}
            unoptimized
            priority
            className="h-11 w-auto sm:h-12"
          />
        </Link>

        <nav className="ml-auto hidden items-center gap-1 lg:flex">
          {STORE_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-bold text-bosque transition-colors hover:bg-arena"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 lg:ml-3">
          <Link
            href="/productos"
            aria-label="Buscar productos"
            className="hidden size-11 items-center justify-center rounded-full text-bosque hover:bg-arena sm:inline-flex"
          >
            <Search className="size-5" strokeWidth={1.8} />
          </Link>
          <Link
            href={whatsappLink(
              "Hola, quiero asesoría para elegir mi colchón.",
              settings.whatsapp_number,
            )}
            target="_blank"
            rel="noreferrer"
            aria-label="Escribir por WhatsApp"
            className="hidden size-11 items-center justify-center rounded-full text-bosque hover:bg-arena sm:inline-flex"
          >
            <MessageCircle className="size-5" strokeWidth={1.8} />
          </Link>
          <CartButton />
          <MobileMenu />
        </div>
      </Container>
    </header>
  );
}
