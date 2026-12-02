"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

const options = [
  { value: "featured", label: "Destacados" },
  { value: "newest", label: "Más recientes" },
  { value: "price_asc", label: "Precio: menor a mayor" },
  { value: "price_desc", label: "Precio: mayor a menor" },
];

export function SortSelect({ value }: { value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <label className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-tinta-suave">
      <span className="hidden sm:inline">Ordenar</span>
      <select
        value={options.some((option) => option.value === value) ? value : "featured"}
        onChange={(event) => {
          const params = new URLSearchParams(searchParams.toString());
          params.set("sort", event.target.value);
          params.delete("page");
          router.replace(`${pathname}?${params.toString()}`, { scroll: false });
        }}
        className="min-h-10 rounded-lg border border-borde bg-papel px-3 pr-8 text-xs font-bold normal-case tracking-normal text-bosque focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ladrillo"
        aria-label="Ordenar productos"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
