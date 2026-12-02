import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { whatsappLink } from "@/lib/whatsapp";

export function ComingSoon({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Container className="py-16 sm:py-24">
      <div className="mx-auto max-w-2xl rounded-[2rem] border border-borde bg-papel p-8 text-center shadow-warm sm:p-12">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-ladrillo">
          Estamos armando esto
        </p>
        <h1 className="mt-4 font-display text-4xl leading-tight text-bosque">
          {title}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-tinta-suave">
          {description}
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/" variant="outline">
            <ArrowLeft className="size-4" />
            Volver al inicio
          </ButtonLink>
          <ButtonLink
            href={whatsappLink("Hola, quiero información de Nube Quindío.")}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle className="size-4" />
            Preguntar por WhatsApp
          </ButtonLink>
        </div>
        <p className="mt-5 text-xs text-tinta-suave">
          También puedes seguir explorando el{" "}
          <Link href="/productos" className="font-semibold text-ladrillo underline">
            catálogo
          </Link>
          .
        </p>
      </div>
    </Container>
  );
}
