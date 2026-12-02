"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import {
  adminArchiveDeliveryZone,
  adminCreateDeliveryZone,
  adminUpdateDeliveryZone,
} from "@/lib/admin-api";
import { formatCOP } from "@/lib/money";
import type { DeliveryZone } from "@/types/api";

const emptyForm = {
  department: "Quindío",
  city: "",
  zoneName: "",
  baseFee: "",
  oversizeFee: "",
  freeFrom: "",
  etaText: "",
  active: true,
  sortOrder: "10",
};

export function ZonesEditor({ zones }: { zones: DeliveryZone[] }) {
  const router = useRouter();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<DeliveryZone | null>(null);
  const [archiving, setArchiving] = useState(false);

  function update<K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
    setSuccess(null);
  }

  function beginEdit(zone: DeliveryZone) {
    setEditingId(zone.id);
    setForm({
      department: zone.department,
      city: zone.city,
      zoneName: zone.zone_name ?? "",
      baseFee: String(zone.base_fee_cop),
      oversizeFee: String(zone.oversize_fee_cop),
      freeFrom: zone.free_shipping_from_cop
        ? String(zone.free_shipping_from_cop)
        : "",
      etaText: zone.eta_text ?? "",
      active: zone.active,
      sortOrder: String(zone.sort_order),
    });
    setError(null);
    setSuccess(null);
  }

  function reset() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = {
        department: form.department.trim(),
        city: form.city.trim(),
        zone_name: form.zoneName.trim(),
        base_fee_cop: Number(form.baseFee || 0),
        oversize_fee_cop: Number(form.oversizeFee || 0),
        free_shipping_from_cop: form.freeFrom.trim()
          ? Number(form.freeFrom)
          : null,
        eta_text: form.etaText.trim(),
        active: form.active,
        sort_order: Number(form.sortOrder || 0),
      };
      if (editingId) {
        await adminUpdateDeliveryZone(editingId, payload);
        setSuccess("Zona actualizada.");
      } else {
        await adminCreateDeliveryZone(payload);
        setSuccess("Zona creada.");
      }
      setEditingId(null);
      setForm(emptyForm);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "No pudimos guardar la zona.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleArchive() {
    if (!archiveTarget) return;
    setArchiving(true);
    setError(null);
    try {
      await adminArchiveDeliveryZone(archiveTarget.id);
      setArchiveTarget(null);
      if (editingId === archiveTarget.id) reset();
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "No pudimos desactivar la zona.",
      );
      setArchiveTarget(null);
    } finally {
      setArchiving(false);
    }
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-3">
        {success ? (
          <p className="rounded-lg bg-exito/10 p-3 text-sm font-semibold text-exito">
            {success}
          </p>
        ) : null}
        {zones.length === 0 ? (
          <p className="rounded-card border border-dashed border-borde bg-papel/60 px-5 py-10 text-center text-sm text-tinta-suave">
            Todavía no hay zonas de entrega.
          </p>
        ) : (
          <div className="overflow-hidden rounded-card border border-borde bg-papel">
            <div className="hidden grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr_auto] gap-3 bg-arena/40 px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.1em] text-tinta-suave md:grid">
              <span>Municipio</span>
              <span>Tarifa base</span>
              <span>Voluminoso</span>
              <span>Envío gratis desde</span>
              <span />
            </div>
            {zones.map((zone) => (
              <div
                key={zone.id}
                className="grid gap-2 border-t border-borde px-4 py-3 text-sm md:grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr_auto] md:items-center md:gap-3"
              >
                <div>
                  <p className="flex items-center gap-2 font-semibold text-bosque">
                    <MapPin className="size-3.5 text-ladrillo" />
                    {zone.city}
                    {!zone.active ? (
                      <Badge variant="sand">Inactiva</Badge>
                    ) : null}
                  </p>
                  <p className="text-[11px] text-tinta-suave">
                    {zone.department}
                    {zone.eta_text ? ` · ${zone.eta_text}` : ""}
                  </p>
                </div>
                <span className="price-tabular font-semibold text-bosque">
                  {formatCOP(zone.base_fee_cop)}
                </span>
                <span className="price-tabular text-tinta-suave">
                  {formatCOP(zone.oversize_fee_cop)}
                </span>
                <span className="price-tabular text-tinta-suave">
                  {zone.free_shipping_from_cop
                    ? formatCOP(zone.free_shipping_from_cop)
                    : "—"}
                </span>
                <div className="flex gap-1 md:justify-self-end">
                  <button
                    type="button"
                    onClick={() => beginEdit(zone)}
                    aria-label={`Editar ${zone.city}`}
                    className="inline-flex size-9 items-center justify-center rounded-lg text-bosque hover:bg-arena"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setArchiveTarget(zone)}
                    aria-label={`Desactivar ${zone.city}`}
                    className="inline-flex size-9 items-center justify-center rounded-lg text-tinta-suave hover:bg-arena hover:text-error"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-card border border-borde bg-papel p-5 shadow-sm"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl text-bosque">
            {editingId ? "Editar zona" : "Nueva zona"}
          </h2>
          {editingId ? (
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 text-xs font-bold text-tinta-suave underline"
            >
              <X className="size-3.5" />
              Cancelar
            </button>
          ) : null}
        </div>
        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="zone-department" className="mb-1 block text-[11px] font-bold text-bosque">
              Departamento *
            </label>
            <input
              id="zone-department"
              value={form.department}
              onChange={(event) => update("department", event.target.value)}
              required
              className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
            />
          </div>
          <div>
            <label htmlFor="zone-city" className="mb-1 block text-[11px] font-bold text-bosque">
              Municipio *
            </label>
            <input
              id="zone-city"
              value={form.city}
              onChange={(event) => update("city", event.target.value)}
              required
              className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="zone-base" className="mb-1 block text-[11px] font-bold text-bosque">
                Tarifa base *
              </label>
              <input
                id="zone-base"
                type="number"
                min={0}
                value={form.baseFee}
                onChange={(event) => update("baseFee", event.target.value)}
                required
                className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
              />
            </div>
            <div>
              <label htmlFor="zone-oversize" className="mb-1 block text-[11px] font-bold text-bosque">
                Voluminoso
              </label>
              <input
                id="zone-oversize"
                type="number"
                min={0}
                value={form.oversizeFee}
                onChange={(event) => update("oversizeFee", event.target.value)}
                className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
              />
            </div>
          </div>
          <div>
            <label htmlFor="zone-free" className="mb-1 block text-[11px] font-bold text-bosque">
              Envío gratis desde (COP)
            </label>
            <input
              id="zone-free"
              type="number"
              min={0}
              value={form.freeFrom}
              onChange={(event) => update("freeFrom", event.target.value)}
              className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
              placeholder="2000000"
            />
          </div>
          <div>
            <label htmlFor="zone-eta" className="mb-1 block text-[11px] font-bold text-bosque">
              Tiempo estimado
            </label>
            <input
              id="zone-eta"
              value={form.etaText}
              onChange={(event) => update("etaText", event.target.value)}
              className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
              placeholder="24–72 horas"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="zone-order" className="mb-1 block text-[11px] font-bold text-bosque">
                Orden
              </label>
              <input
                id="zone-order"
                type="number"
                value={form.sortOrder}
                onChange={(event) => update("sortOrder", event.target.value)}
                className="h-10 w-full rounded-lg border border-borde bg-crema px-3 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
              />
            </div>
            <label className="flex items-end gap-2 pb-2 text-xs font-semibold text-bosque">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => update("active", event.target.checked)}
                className="size-4 accent-ladrillo"
              />
              Activa
            </label>
          </div>
        </div>

        {error ? (
          <p role="alert" className="mt-3 rounded-lg bg-error/5 p-2.5 text-xs font-semibold text-error">
            {error}
          </p>
        ) : null}

        <Button type="submit" size="sm" disabled={loading} className="mt-4 w-full">
          {loading ? (
            <>
              <LoaderCircle className="size-4 animate-spin" />
              Guardando…
            </>
          ) : editingId ? (
            "Guardar zona"
          ) : (
            <>
              <Plus className="size-4" />
              Crear zona
            </>
          )}
        </Button>
      </form>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Desactivar zona"
        description="La zona dejará de aparecer en el checkout. Los pedidos históricos no cambian."
        confirmLabel="Desactivar"
        danger
        pending={archiving}
        onConfirm={handleArchive}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
