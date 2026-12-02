import { Container } from "@/components/ui/container";

export function CatalogSkeleton({ withFilters = true }: { withFilters?: boolean }) {
  return (
    <Container className="py-10 sm:py-12" aria-busy="true" aria-live="polite">
      <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        {withFilters ? (
          <div className="hidden space-y-4 lg:block">
            <div className="h-10 w-32 animate-pulse rounded-lg bg-arena" />
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="h-9 animate-pulse rounded-lg bg-arena/70"
                />
              ))}
            </div>
          </div>
        ) : null}
        <div>
          <div className="mb-6 h-5 w-40 animate-pulse rounded bg-arena" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-card border border-borde bg-papel"
              >
                <div className="aspect-[4/5] animate-pulse bg-arena/80" />
                <div className="space-y-2 p-4">
                  <div className="h-3 w-20 animate-pulse rounded bg-arena" />
                  <div className="h-5 w-full animate-pulse rounded bg-arena/80" />
                  <div className="h-6 w-24 animate-pulse rounded bg-arena" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">Cargando catálogo…</span>
    </Container>
  );
}

export function ProductSkeleton() {
  return (
    <Container
      className="grid gap-10 py-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="aspect-[4/5] animate-pulse rounded-[1.75rem] bg-arena/80" />
      <div className="space-y-5">
        <div className="h-4 w-24 animate-pulse rounded bg-arena" />
        <div className="h-12 w-3/4 animate-pulse rounded bg-arena" />
        <div className="h-5 w-full animate-pulse rounded bg-arena/80" />
        <div className="h-40 w-full animate-pulse rounded-card bg-arena/70" />
        <div className="h-12 w-full animate-pulse rounded-lg bg-arena" />
      </div>
      <span className="sr-only">Cargando producto…</span>
    </Container>
  );
}
