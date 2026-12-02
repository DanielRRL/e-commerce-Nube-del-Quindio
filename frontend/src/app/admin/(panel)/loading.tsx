export default function AdminPanelLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-live="polite">
      <div className="h-4 w-24 animate-pulse rounded bg-arena" />
      <div className="h-10 w-56 animate-pulse rounded bg-arena" />
      <div className="h-4 w-72 animate-pulse rounded bg-arena/80" />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-36 animate-pulse rounded-card bg-papel"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-card bg-papel" />
      <span className="sr-only">Cargando panel…</span>
    </div>
  );
}
