import Link from "next/link";
import { ArrowLeft, Coffee } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <Container className="flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-arena text-bosque">
        <Coffee className="size-8" />
      </div>
      <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.16em] text-ladrillo">
        Se nos enfrió el café
      </p>
      <h1 className="mt-3 font-display text-4xl text-bosque sm:text-5xl">
        Esta página no existe.
      </h1>
      <p className="mt-4 max-w-md text-base leading-relaxed text-tinta-suave">
        Puede que el enlace haya cambiado o que todavía estemos preparando esta
        parte de la tienda.
      </p>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <ButtonLink href="/">
          <ArrowLeft className="size-4" />
          Volver al inicio
        </ButtonLink>
        <Link
          href="/contacto"
          className="inline-flex min-h-11 items-center justify-center rounded-lg px-5 text-sm font-bold text-bosque underline decoration-ladrillo decoration-2 underline-offset-4"
        >
          Hablar con un asesor
        </Link>
      </div>
    </Container>
  );
}
