import Link from "next/link";
import { SearchX } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

export default function AdminNotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="w-full max-w-md rounded-card border border-borde bg-papel p-8 text-center shadow-sm">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-arena text-bosque">
          <SearchX className="size-6" />
        </div>
        <h1 className="mt-4 font-display text-3xl text-bosque">
          No encontramos eso.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-tinta-suave">
          El pedido o recurso puede haber cambiado. Vuelve al panel para seguir
          trabajando.
        </p>
        <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
          <ButtonLink href="/admin">Ir al panel</ButtonLink>
          <Link
            href="/admin/pedidos"
            className="inline-flex min-h-10 items-center justify-center text-sm font-bold text-ladrillo underline"
          >
            Ver pedidos
          </Link>
        </div>
      </div>
    </div>
  );
}
