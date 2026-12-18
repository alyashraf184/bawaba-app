/** Shown instantly while the page's data loads, so taps feel immediate. */
export function PageSkeleton() {
  return (
    <main className="mx-auto max-w-lg space-y-4 p-6" aria-busy="true">
      <div className="h-8 w-1/2 animate-pulse rounded-lg bg-muted" />
      <div className="h-32 animate-pulse rounded-xl bg-muted" />
      <div className="h-32 animate-pulse rounded-xl bg-muted" />
    </main>
  );
}
