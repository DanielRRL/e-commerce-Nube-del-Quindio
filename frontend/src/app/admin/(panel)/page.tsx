import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CalendarDays,
  ClipboardList,
  Package,
  Settings,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";
import { AdminOrderTable } from "@/components/admin/order-table";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { adminServerFetch, requireAdmin } from "@/lib/admin-server";
import { formatCOP } from "@/lib/money";
import type { DashboardSummary } from "@/types/admin";
import type { StoreSettings } from "@/types/api";

export const metadata: Metadata = {
  title: "Inicio",
};

function todayLabel() {
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "full",
    timeZone: "America/Bogota",
  }).format(new Date());
}

export default async function AdminDashboardPage() {
  const user = await requireAdmin();
  let dashboard: DashboardSummary | null = null;
  let settings: StoreSettings | null = null;
  let failed = false;

  try {
    [dashboard, settings] = await Promise.all([
      adminServerFetch<DashboardSummary>("/api/v1/admin/dashboard"),
      adminServerFetch<StoreSettings>("/api/v1/admin/settings").catch(
        () => null,
      ),
    ]);
  } catch {
    failed = true;
  }

  if (failed || !dashboard) {
    return (
      <div className="rounded-card border border-error/30 bg-papel p-8 text-center shadow-sm">
        <AlertTriangle className="mx-auto size-8 text-error" />
        <h1 className="mt-4 font-display text-3xl text-bosque">
          No pudimos cargar el panel.
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-tinta-suave">
          Revisa que la API esté disponible y vuelve a intentar.
        </p>
        <ButtonLink href="/admin" className="mt-5">
          Intentar de nuevo
        </ButtonLink>
      </div>
    );
  }

  const stats = [
    {
      label: "Pedidos hoy",
      value: dashboard.orders_today,
      icon: CalendarDays,
      tone: "bg-bosque text-crema",
      href: "/admin/pedidos",
    },
    {
      label: "Pendientes de confirmar",
      value: dashboard.pending_confirmation,
      icon: ClipboardList,
      tone: "bg-mostaza text-cafe",
      href: "/admin/pedidos?status=pending_confirmation",
      highlight: dashboard.pending_confirmation > 0,
    },
    {
      label: "En preparación",
      value: dashboard.preparing,
      icon: Package,
      tone: "bg-arena text-cafe",
      href: "/admin/pedidos?status=preparing",
    },
    {
      label: "Listos o en ruta",
      value: dashboard.ready_or_in_transit,
      icon: ShoppingCart,
      tone: "bg-salvia text-crema",
      href: "/admin/pedidos?status=ready",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ladrillo">
            {todayLabel()}
          </p>
          <h1 className="mt-2 font-display text-4xl leading-tight text-bosque">
            Hola, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-tinta-suave">
            Esto es lo que necesita atención hoy en la tienda.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {settings ? (
            <Badge variant={settings.accept_orders ? "success" : "brick"}>
              {settings.accept_orders ? "Tienda abierta" : "Tienda cerrada"}
            </Badge>
          ) : null}
          <ButtonLink href="/admin/pedidos">
            Ver pedidos
            <ArrowRight className="size-4" />
          </ButtonLink>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className={`rounded-card border bg-papel p-4 shadow-sm transition-transform hover:-translate-y-0.5 ${
                stat.highlight ? "border-mostaza" : "border-borde"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className={`inline-flex size-10 items-center justify-center rounded-xl ${stat.tone}`}
                >
                  <Icon className="size-4" strokeWidth={1.9} />
                </span>
                {stat.highlight ? (
                  <span className="size-2 rounded-full bg-ladrillo" />
                ) : null}
              </div>
              <p className="mt-4 font-display text-4xl leading-none text-bosque">
                {stat.value}
              </p>
              <p className="mt-1.5 text-xs font-semibold text-tinta-suave">
                {stat.label}
              </p>
            </Link>
          );
        })}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_290px]">
        <section className="rounded-card border border-borde bg-papel p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl text-bosque">
                Últimos pedidos
              </h2>
              <p className="text-xs text-tinta-suave">
                Los más recientes de la tienda.
              </p>
            </div>
            <Link
              href="/admin/pedidos"
              className="inline-flex items-center gap-1 text-xs font-bold text-ladrillo hover:underline"
            >
              Ver todos
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <AdminOrderTable orders={(dashboard.recent_orders ?? []).slice(0, 5)} />
        </section>

        <div className="space-y-4">
          <div className="rounded-card border border-borde bg-bosque p-5 text-crema shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-mostaza">
              Este mes
            </p>
            <p className="price-tabular mt-2 text-3xl font-extrabold tracking-[-0.02em]">
              {formatCOP(dashboard.revenue_month_cop)}
            </p>
            <p className="mt-1 text-xs text-crema/65">
              {dashboard.orders_month} pedidos en el mes
            </p>
            <div className="mt-4 flex items-center gap-2 border-t border-crema/15 pt-3 text-xs text-crema/70">
              <TrendingUp className="size-4 text-mostaza" />
              Solo pedidos no cancelados
            </div>
          </div>

          <Link
            href="/admin/inventario"
            className="block rounded-card border border-borde bg-papel p-5 shadow-sm transition-transform hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-arena text-bosque">
                <Boxes className="size-4" />
              </span>
              <span className="text-xs font-bold text-ladrillo">Revisar</span>
            </div>
            <p className="mt-4 font-display text-4xl leading-none text-bosque">
              {dashboard.low_stock_count}
            </p>
            <p className="mt-1.5 text-xs font-semibold text-tinta-suave">
              Variantes con stock bajo
            </p>
          </Link>

          <div className="rounded-card border border-borde bg-papel p-4 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ladrillo">
              Accesos rápidos
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link
                href="/admin/pedidos?status=pending_confirmation"
                className="rounded-lg bg-arena/50 p-3 text-xs font-bold text-bosque hover:bg-arena"
              >
                <ClipboardList className="mb-2 size-4 text-ladrillo" />
                Pendientes
              </Link>
              <Link
                href="/admin/productos"
                className="rounded-lg bg-arena/50 p-3 text-xs font-bold text-bosque hover:bg-arena"
              >
                <Package className="mb-2 size-4 text-ladrillo" />
                Productos
              </Link>
              <Link
                href="/admin/inventario"
                className="rounded-lg bg-arena/50 p-3 text-xs font-bold text-bosque hover:bg-arena"
              >
                <Boxes className="mb-2 size-4 text-ladrillo" />
                Inventario
              </Link>
              <Link
                href="/admin/configuracion"
                className="rounded-lg bg-arena/50 p-3 text-xs font-bold text-bosque hover:bg-arena"
              >
                <Settings className="mb-2 size-4 text-ladrillo" />
                Ajustes
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
