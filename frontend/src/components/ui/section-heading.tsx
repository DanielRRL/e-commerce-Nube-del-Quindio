import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      {eyebrow ? (
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="font-display text-3xl leading-[1.08] text-bosque sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-3 text-base leading-relaxed text-tinta-suave">
          {description}
        </p>
      ) : null}
    </div>
  );
}
