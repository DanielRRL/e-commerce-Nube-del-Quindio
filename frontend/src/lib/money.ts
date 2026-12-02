const formatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export function formatCOP(value: number | bigint | null | undefined) {
  if (value === null || value === undefined) return "—";
  return formatter.format(Number(value));
}
