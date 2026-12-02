"use client";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Container className="flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-ladrillo">
        Algo se derramó
      </p>
      <h1 className="mt-3 font-display text-4xl text-bosque sm:text-5xl">
        No pudimos cargar esta página.
      </h1>
      <p className="mt-4 max-w-md text-base leading-relaxed text-tinta-suave">
        Intenta de nuevo. Si el problema sigue, escríbenos por WhatsApp y lo
        revisamos con calma.
      </p>
      <Button onClick={reset} className="mt-7">
        Intentar de nuevo
      </Button>
    </Container>
  );
}
