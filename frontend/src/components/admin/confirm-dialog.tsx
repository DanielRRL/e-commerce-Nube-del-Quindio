"use client";

import { useEffect } from "react";
import { LoaderCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  pending,
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  pending?: boolean;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    document.getElementById("confirm-action")?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-cafe/50 p-4 backdrop-blur-sm sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-description"
        className="w-full max-w-md rounded-[1.5rem] border border-borde bg-papel p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            id="confirm-title"
            className="font-display text-2xl leading-tight text-bosque"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar"
            className="inline-flex size-9 items-center justify-center rounded-lg text-tinta-suave hover:bg-arena"
          >
            <X className="size-4" />
          </button>
        </div>
        <p
          id="confirm-description"
          className="mt-3 text-sm leading-relaxed text-tinta-suave"
        >
          {description}
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={pending}
          >
            Volver
          </Button>
          <Button
            id="confirm-action"
            type="button"
            variant={danger ? "primary" : "secondary"}
            onClick={onConfirm}
            disabled={pending}
            className={danger ? "bg-error hover:bg-[#822323]" : undefined}
          >
            {pending ? (
              <>
                <LoaderCircle className="size-4 animate-spin" />
                Procesando…
              </>
            ) : (
              confirmLabel
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
