"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { adminUpdateSettings } from "@/lib/admin-api";
import type { StoreSettings } from "@/types/api";

const inputClass =
  "h-11 w-full rounded-lg border border-borde bg-crema px-3.5 text-sm text-cafe placeholder:text-tinta-suave/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo";
const labelClass = "mb-1.5 block text-xs font-bold text-bosque";

export function SettingsForm({ initial }: { initial: StoreSettings }) {
  const router = useRouter();
  const [form, setForm] = useState<StoreSettings>(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function update<K extends keyof StoreSettings>(
    key: K,
    value: StoreSettings[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
    setSuccess(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await adminUpdateSettings(form);
      setSuccess("Configuración guardada.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "No pudimos guardar la configuración.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <section className="rounded-card border border-borde bg-papel p-5 shadow-sm sm:p-6">
        <h2 className="font-display text-2xl text-bosque">Negocio</h2>
        <p className="mt-1 text-xs text-tinta-suave">
          Datos visibles en la tienda, el footer y los mensajes de WhatsApp.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="business-name" className={labelClass}>
              Nombre del negocio *
            </label>
            <input
              id="business-name"
              value={form.business_name}
              onChange={(event) => update("business_name", event.target.value)}
              required
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="whatsapp" className={labelClass}>
              WhatsApp (con indicativo) *
            </label>
            <input
              id="whatsapp"
              value={form.whatsapp_number}
              onChange={(event) => update("whatsapp_number", event.target.value)}
              required
              className={inputClass}
              placeholder="573001234567"
            />
          </div>
          <div>
            <label htmlFor="phone" className={labelClass}>
              Teléfono visible
            </label>
            <input
              id="phone"
              value={form.phone ?? ""}
              onChange={(event) => update("phone", event.target.value)}
              className={inputClass}
              placeholder="+57 300 123 4567"
            />
          </div>
          <div>
            <label htmlFor="email" className={labelClass}>
              Correo
            </label>
            <input
              id="email"
              type="email"
              value={form.email ?? ""}
              onChange={(event) => update("email", event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="city" className={labelClass}>
              Ciudad *
            </label>
            <input
              id="city"
              value={form.city}
              onChange={(event) => update("city", event.target.value)}
              required
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="department" className={labelClass}>
              Departamento *
            </label>
            <input
              id="department"
              value={form.department}
              onChange={(event) => update("department", event.target.value)}
              required
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="address" className={labelClass}>
              Dirección
            </label>
            <input
              id="address"
              value={form.address ?? ""}
              onChange={(event) => update("address", event.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="hours" className={labelClass}>
              Horario
            </label>
            <input
              id="hours"
              value={form.opening_hours ?? ""}
              onChange={(event) => update("opening_hours", event.target.value)}
              className={inputClass}
              placeholder="Lun–Sáb · 9:00 a.m. – 6:00 p.m."
            />
          </div>
        </div>
      </section>

      <section className="rounded-card border border-borde bg-papel p-5 shadow-sm sm:p-6">
        <h2 className="font-display text-2xl text-bosque">Redes y ubicación</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {(
            [
              ["instagram_url", "Instagram"],
              ["facebook_url", "Facebook"],
              ["tiktok_url", "TikTok"],
              ["maps_url", "Google Maps"],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label htmlFor={key} className={labelClass}>
                {label}
              </label>
              <input
                id={key}
                value={form[key] ?? ""}
                onChange={(event) => update(key, event.target.value)}
                className={inputClass}
                placeholder="https://…"
              />
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-card border border-borde bg-papel p-5 shadow-sm sm:p-6">
        <h2 className="font-display text-2xl text-bosque">Inicio y anuncio</h2>
        <div className="mt-4 grid gap-4">
          <div>
            <label htmlFor="announcement" className={labelClass}>
              Anuncio superior
            </label>
            <input
              id="announcement"
              value={form.announcement ?? ""}
              onChange={(event) => update("announcement", event.target.value)}
              className={inputClass}
              placeholder="Envío local en Armenia y municipios cercanos"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="hero-title" className={labelClass}>
                Título del hero
              </label>
              <input
                id="hero-title"
                value={form.hero_title ?? ""}
                onChange={(event) => update("hero_title", event.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="hero-subtitle" className={labelClass}>
                Subtítulo del hero
              </label>
              <input
                id="hero-subtitle"
                value={form.hero_subtitle ?? ""}
                onChange={(event) => update("hero_subtitle", event.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="hero-cta-label" className={labelClass}>
                Texto del botón
              </label>
              <input
                id="hero-cta-label"
                value={form.hero_cta_label ?? ""}
                onChange={(event) =>
                  update("hero_cta_label", event.target.value)
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="hero-cta-url" className={labelClass}>
                Enlace del botón
              </label>
              <input
                id="hero-cta-url"
                value={form.hero_cta_url ?? ""}
                onChange={(event) => update("hero_cta_url", event.target.value)}
                className={inputClass}
                placeholder="/categoria/colchones"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-card border border-borde bg-papel p-5 shadow-sm sm:p-6">
        <h2 className="font-display text-2xl text-bosque">Pagos y estado</h2>
        <div className="mt-4 space-y-4">
          <label className="flex items-start gap-3 rounded-lg border border-borde bg-crema p-3.5">
            <input
              type="checkbox"
              checked={form.accept_orders}
              onChange={(event) => update("accept_orders", event.target.checked)}
              className="mt-0.5 size-5 accent-ladrillo"
            />
            <span>
              <span className="block text-sm font-bold text-bosque">
                Recibir pedidos
              </span>
              <span className="mt-0.5 block text-xs text-tinta-suave">
                Si lo desactivas, el checkout no permite crear pedidos.
              </span>
            </span>
          </label>
          <div>
            <label htmlFor="closed-message" className={labelClass}>
              Mensaje cuando la tienda está cerrada
            </label>
            <input
              id="closed-message"
              value={form.closed_message ?? ""}
              onChange={(event) => update("closed_message", event.target.value)}
              className={inputClass}
              placeholder="Volvemos el lunes con pedidos nuevos."
            />
          </div>
          <label className="flex items-center gap-3 text-sm text-tinta-suave">
            <input
              type="checkbox"
              checked={form.transfer_enabled}
              onChange={(event) =>
                update("transfer_enabled", event.target.checked)
              }
              className="size-5 accent-ladrillo"
            />
            Habilitar transferencia bancaria
          </label>
          <label className="flex items-center gap-3 text-sm text-tinta-suave">
            <input
              type="checkbox"
              checked={form.cash_on_delivery_enabled}
              onChange={(event) =>
                update("cash_on_delivery_enabled", event.target.checked)
              }
              className="size-5 accent-ladrillo"
            />
            Habilitar pago contraentrega
          </label>
        </div>
      </section>

      {error ? (
        <p role="alert" className="rounded-lg border border-error/30 bg-error/5 p-3 text-sm font-semibold text-error">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="rounded-lg bg-exito/10 p-3 text-sm font-semibold text-exito">
          {success}
        </p>
      ) : null}

      <div className="sticky bottom-3 z-10 flex items-center justify-end gap-2 rounded-card border border-borde bg-papel/95 p-3 shadow-warm backdrop-blur">
        <Button type="submit" disabled={loading}>
          {loading ? (
            <>
              <LoaderCircle className="size-4 animate-spin" />
              Guardando…
            </>
          ) : (
            <>
              <Save className="size-4" />
              Guardar configuración
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
