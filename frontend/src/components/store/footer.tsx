import Image from "next/image";
import Link from "next/link";
import { Camera, MessageCircle } from "lucide-react";
import { Container } from "@/components/ui/container";
import { formatPhoneCO } from "@/lib/checkout";
import { SITE, STORE_LINKS } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";
import type { StoreSettings } from "@/types/api";

export function Footer({ settings }: { settings: StoreSettings }) {
  return (
    <footer className="mt-20 bg-bosque text-crema">
      <Container className="grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <Image
              src="/images/brand/logo-mark.svg"
              alt=""
              width={48}
              height={48}
              unoptimized
              className="size-12 rounded-xl"
            />
            <div>
              <p className="font-display text-2xl font-bold">
                {settings.business_name}
              </p>
              <p className="text-xs uppercase tracking-[0.16em] text-arena/80">
                Descanso cafetero
              </p>
            </div>
          </div>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-crema/75">
            Colchones, bases cama y combos para dormir rico. Atendemos en
            Armenia, Quindío y municipios cercanos.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <Link
              href={whatsappLink(
                "Hola, quiero información de Nube Quindío.",
                settings.whatsapp_number,
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-crema/25 px-4 py-2 text-sm font-semibold hover:bg-crema/10"
            >
              <MessageCircle className="size-4" />
              WhatsApp
            </Link>
            <Link
              href={settings.instagram_url || SITE.instagram}
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="inline-flex size-10 items-center justify-center rounded-full border border-crema/25 hover:bg-crema/10"
            >
              <Camera className="size-4" />
            </Link>
          </div>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-mostaza">
            Tienda
          </p>
          <ul className="mt-4 space-y-2 text-sm text-crema/80">
            {STORE_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="hover:text-crema">
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/guia-de-medidas" className="hover:text-crema">
                Guía de medidas
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-mostaza">
            Ayuda
          </p>
          <ul className="mt-4 space-y-2 text-sm text-crema/80">
            <li>{settings.address || SITE.address}</li>
            <li>{formatPhoneCO(settings.phone || SITE.phone)}</li>
            <li>{settings.email || SITE.email}</li>
            <li>
              <Link href="/envios" className="hover:text-crema">
                Envíos y entregas
              </Link>
            </li>
            <li>
              <Link href="/privacidad" className="hover:text-crema">
                Privacidad
              </Link>
            </li>
            <li>
              <Link href="/terminos" className="hover:text-crema">
                Términos y condiciones
              </Link>
            </li>
          </ul>
        </div>
      </Container>
      <div className="border-t border-crema/15">
        <Container className="flex flex-col gap-2 py-5 text-xs text-crema/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Nube Quindío. Todos los derechos reservados.</p>
          <p>Hecho con calma en el Quindío.</p>
        </Container>
      </div>
    </footer>
  );
}
