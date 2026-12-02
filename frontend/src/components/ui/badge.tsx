import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type BadgeVariant = "forest" | "mustard" | "brick" | "sand" | "success";

const variants: Record<BadgeVariant, string> = {
  forest: "bg-bosque text-crema",
  mustard: "bg-mostaza text-cafe",
  brick: "bg-ladrillo text-crema",
  sand: "bg-arena text-cafe",
  success: "bg-exito text-crema",
};

export function Badge({
  children,
  variant = "sand",
  className,
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em]",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
