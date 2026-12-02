"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F1E5] p-6">
      <div className="w-full max-w-md rounded-card border border-borde bg-papel p-8 text-center shadow-sm">
        <AlertTriangle className="mx-auto size-8 text-error" />
        <h1 className="mt-4 font-display text-3xl text-bosque">
          Algo falló en el panel.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-tinta-suave">
          Vuelve a intentar. Si el problema sigue, revisa que la API esté
          disponible.
        </p>
        <Button onClick={reset} className="mt-5">
          Intentar de nuevo
        </Button>
      </div>
    </main>
  );
}
