export function PageSkeleton() {
  return (
    <main className="mx-auto max-w-6xl animate-pulse px-4 py-10" aria-busy>
      <div className="h-4 w-40 rounded bg-muted" />
      <div className="mt-4 h-8 w-80 rounded bg-muted" />
      <div className="mt-10 space-y-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-14 rounded-lg bg-muted/60" />
        ))}
      </div>
    </main>
  );
}
