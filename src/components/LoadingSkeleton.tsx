export function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-[var(--eh-bg)] text-[var(--eh-ink)] pt-safe">
      <div className="h-14 md:h-16 border-b border-[var(--eh-line)] bg-[var(--eh-card)] px-4 sm:px-6 flex items-center justify-between">
        <div className="h-7 w-32 rounded-lg eh-shimmer" />
        <div className="hidden md:flex items-center gap-6">
          <div className="h-4 w-16 rounded-md eh-shimmer" />
          <div className="h-4 w-14 rounded-md eh-shimmer" />
          <div className="h-4 w-16 rounded-md eh-shimmer" />
          <div className="h-4 w-16 rounded-md eh-shimmer" />
        </div>
        <div className="h-9 w-24 rounded-xl eh-shimmer" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        <div className="h-32 sm:h-40 rounded-2xl eh-shimmer" />
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl eh-shimmer" />
          ))}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] overflow-hidden"
            >
              <div className="aspect-[4/3] w-full eh-shimmer" />
              <div className="p-3 sm:p-4 space-y-2.5">
                <div className="h-4 w-3/4 rounded-md eh-shimmer" />
                <div className="h-3 w-1/2 rounded-md eh-shimmer" />
                <div className="h-4 w-2/3 rounded-md eh-shimmer" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
