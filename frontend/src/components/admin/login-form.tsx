"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { adminLogin } from "@/lib/admin-api";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await adminLogin(email.trim(), password);
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setError("Correo o contraseña incorrectos.");
        } else if (err.status === 429) {
          setError("Demasiados intentos. Espera un momento y vuelve a probar.");
        } else {
          setError(err.message);
        }
      } else {
        setError("No pudimos iniciar sesión. Revisa tu conexión.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-crema lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-bosque p-10 text-crema lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="absolute -right-28 -top-24 size-96 rounded-full bg-salvia/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 -left-20 size-80 rounded-full bg-mostaza/20 blur-3xl"
        />
        <div className="relative">
          <div className="flex items-center gap-3">
            <Image
              src="/images/brand/logo-mark.svg"
              alt=""
              width={56}
              height={56}
              unoptimized
              className="size-14 rounded-2xl"
            />
            <div>
              <p className="font-display text-2xl font-bold">Nube Quindío</p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-arena/80">
                Descanso cafetero
              </p>
            </div>
          </div>
        </div>
        <div className="relative max-w-lg">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-mostaza">
            Administración
          </p>
          <h1 className="mt-4 font-display text-5xl leading-[1.02] tracking-[-0.03em] text-crema">
            La tienda se opera con calma.
          </h1>
          <p className="mt-5 text-sm leading-relaxed text-crema/75">
            Pedidos, stock, productos y entregas en un solo lugar. Sin ruido y
            sin pasos de más.
          </p>
        </div>
        <p className="relative text-xs text-crema/50">
          © {new Date().getFullYear()} Nube Quindío · Armenia, Quindío
        </p>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Image
              src="/images/brand/logo-mark.svg"
              alt=""
              width={48}
              height={48}
              unoptimized
              className="size-12 rounded-xl"
            />
            <div>
              <p className="font-display text-xl font-bold text-bosque">
                Nube Quindío
              </p>
              <p className="text-[10px] uppercase tracking-[0.16em] text-tinta-suave">
                Administración
              </p>
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-borde bg-papel p-6 shadow-warm sm:p-8">
            <div className="flex size-11 items-center justify-center rounded-xl bg-bosque text-crema">
              <LockKeyhole className="size-5" />
            </div>
            <h2 className="mt-5 font-display text-3xl leading-tight text-bosque">
              Entra a tu tienda.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-tinta-suave">
              Usa el correo y la contraseña del administrador.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1.5 block text-xs font-bold text-bosque"
                >
                  Correo electrónico
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  inputMode="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-11 w-full rounded-lg border border-borde bg-papel px-3.5 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
                  placeholder="admin@nubequindio.com"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-xs font-bold text-bosque"
                >
                  Contraseña
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-11 w-full rounded-lg border border-borde bg-papel px-3.5 pr-11 text-sm text-cafe focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                    }
                    className="absolute right-0 top-0 inline-flex size-11 items-center justify-center rounded-r-lg text-tinta-suave hover:text-bosque"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              {error ? (
                <p
                  role="alert"
                  className="rounded-lg border border-error/30 bg-error/5 p-3 text-xs font-semibold text-error"
                >
                  {error}
                </p>
              ) : null}

              <Button
                type="submit"
                size="lg"
                disabled={loading}
                className="w-full justify-between"
              >
                {loading ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" />
                    Entrando…
                  </>
                ) : (
                  <>
                    Entrar
                    <ArrowRight className="size-4" />
                  </>
                )}
              </Button>
            </form>
          </div>

          <p className="mt-5 text-center text-xs text-tinta-suave">
            <Link href="/" className="font-bold text-ladrillo hover:underline">
              Volver a la tienda
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
