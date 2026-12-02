import Link from "next/link";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export function EmptyState({
  icon,
  title,
  description,
  action,
  secondary,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: { href: string; label: string };
  secondary?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[2rem] border border-borde bg-papel px-6 py-12 text-center shadow-warm",
        className,
      )}
    >
      {icon ? (
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-arena text-bosque">
          {icon}
        </div>
      ) : null}
      <h2 className="mx-auto mt-5 max-w-md font-display text-3xl leading-tight text-bosque">
        {title}
      </h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-tinta-suave">
        {description}
      </p>
      {action ? (
        <ButtonLink href={action.href} className="mt-6">
          {action.label}
        </ButtonLink>
      ) : null}
      {secondary ? <div className="mt-4">{secondary}</div> : null}
      <p className="mt-5 text-xs text-tinta-suave">
        También puedes{" "}
        <Link href="/contacto" className="font-semibold text-ladrillo underline">
          hablar con un asesor
        </Link>
        .
      </p>
    </div>
  );
}
