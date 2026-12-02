"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowUpRight,
  Boxes,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  Tags,
  Truck,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { adminLogout } from "@/lib/admin-api";
import type { AdminUser } from "@/types/admin";

const links = [
  { href: "/admin", label: "Inicio", icon: LayoutDashboard, exact: true },
  { href: "/admin/pedidos", label: "Pedidos", icon: ShoppingCart },
  { href: "/admin/productos", label: "Productos", icon: Package },
  { href: "/admin/categorias", label: "Categorías", icon: Tags },
  { href: "/admin/inventario", label: "Inventario", icon: Boxes },
  { href: "/admin/entregas", label: "Entregas", icon: Truck },
  { href: "/admin/configuracion", label: "Configuración", icon: Settings },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({
  user,
  children,
}: {
  user: AdminUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await adminLogout();
    } catch {
      // The session may already be gone; still return to login.
    }
    router.replace("/admin/login");
    router.refresh();
  }

  const navigation = (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {links.map((link) => {
        const active = isActive(pathname, link.href, link.exact);
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors",
              active
                ? "bg-crema text-bosque shadow-sm"
                : "text-crema/70 hover:bg-crema/10 hover:text-crema",
            )}
          >
            <Icon className="size-4 shrink-0" strokeWidth={1.8} />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );

  const sidebarContent = (
    <>
      <div className="flex items-center gap-3 px-5 py-5">
        <Image
          src="/images/brand/logo-mark.svg"
          alt=""
          width={44}
          height={44}
          unoptimized
          className="size-11 rounded-xl"
        />
        <div>
          <p className="font-display text-lg font-bold leading-none text-crema">
            Nube Quindío
          </p>
          <p className="mt-1 text-[9px] uppercase tracking-[0.16em] text-arena/60">
            Administración
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Cerrar menú"
          className="ml-auto inline-flex size-9 items-center justify-center rounded-lg text-crema/70 hover:bg-crema/10 lg:hidden"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className="mx-5 mb-4 rounded-xl border border-crema/15 bg-crema/5 px-3 py-2.5">
        <p className="truncate text-xs font-bold text-crema">{user.name}</p>
        <p className="truncate text-[10px] text-crema/55">{user.email}</p>
      </div>

      {navigation}

      <div className="space-y-1 border-t border-crema/15 p-3">
        <Link
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-crema/65 hover:bg-crema/10 hover:text-crema"
        >
          <ArrowUpRight className="size-4" />
          Ver tienda
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-xs font-semibold text-crema/65 hover:bg-crema/10 hover:text-crema disabled:opacity-50"
        >
          <LogOut className="size-4" />
          {loggingOut ? "Saliendo…" : "Cerrar sesión"}
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#F7F1E5] lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-bosque lg:flex">
        {sidebarContent}
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-cafe/50 backdrop-blur-sm"
          />
          <aside className="relative flex h-full w-[290px] flex-col bg-bosque shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-30 flex min-h-14 items-center gap-3 border-b border-borde bg-[#F7F1E5]/95 px-4 backdrop-blur sm:px-6 lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Abrir menú"
            className="inline-flex size-10 items-center justify-center rounded-lg text-bosque hover:bg-arena"
          >
            <Menu className="size-5" />
          </button>
          <p className="font-display text-lg text-bosque">Administración</p>
          <Link
            href="/admin/pedidos"
            aria-label="Pedidos"
            className="ml-auto inline-flex size-10 items-center justify-center rounded-lg text-bosque hover:bg-arena"
          >
            <ClipboardList className="size-5" />
          </Link>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
