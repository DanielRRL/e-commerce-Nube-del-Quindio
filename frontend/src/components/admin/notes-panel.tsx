"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { adminUpdateOrderNotes } from "@/lib/admin-api";

export function NotesPanel({
  orderId,
  notes,
}: {
  orderId: string;
  notes: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(notes);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await adminUpdateOrderNotes(orderId, value.trim());
      setSuccess("Nota guardada.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "No pudimos guardar la nota.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-card border border-borde bg-papel p-5 shadow-sm">
      <h2 className="font-display text-2xl text-bosque">Nota interna</h2>
      <p className="mt-1 text-xs text-tinta-suave">
        Solo la ve el administrador. No se muestra al cliente.
      </p>
      <form onSubmit={handleSubmit} className="mt-3 space-y-2">
        <label htmlFor="internal-notes" className="sr-only">
          Nota interna
        </label>
        <textarea
          id="internal-notes"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          rows={3}
          placeholder="Llamar antes de entregar, coordinar con portería…"
          className="w-full rounded-lg border border-borde bg-crema px-3 py-2 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
        />
        <Button
          type="submit"
          size="sm"
          disabled={loading || value.trim() === notes.trim()}
          className="w-full"
        >
          {loading ? (
            <>
              <LoaderCircle className="size-4 animate-spin" />
              Guardando…
            </>
          ) : (
            <>
              <Save className="size-4" />
              Guardar nota
            </>
          )}
        </Button>
      </form>
      {error ? (
        <p role="alert" className="mt-3 rounded-lg bg-error/5 p-2.5 text-xs font-semibold text-error">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="mt-3 rounded-lg bg-exito/10 p-2.5 text-xs font-semibold text-exito">
          {success}
        </p>
      ) : null}
    </section>
  );
}
