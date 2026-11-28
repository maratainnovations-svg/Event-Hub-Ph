export function LoadingSkeleton() {
  return (
    <div className="min-h-[100dvh] w-full max-w-[430px] mx-auto bg-[var(--eh-bg)] text-[var(--eh-ink)] pt-safe pb-safe flex flex-col md:border-x md:border-[var(--eh-glass-border)] md:shadow-2xl">
      <div className="h-[60px] border-b border-[var(--eh-line)] bg-[var(--eh-card)] px-4 flex items-center justify-between gap-2">
        <div className="h-11 w-11 rounded-xl eh-shimmer shrink-0" />
        <div className="h-11 flex-1 rounded-xl eh-shimmer" />
        <div className="h-11 w-11 rounded-xl eh-shimmer shrink-0" />
        <div className="h-11 w-11 rounded-xl eh-shimmer shrink-0" />
      </div>

      <div className="px-4 py-4 space-y-4 flex-1 pb-24">
        <div className="h-36 rounded-2xl eh-shimmer" />
        <div className="grid grid-cols-4 gap-2.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl eh-shimmer" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] overflow-hidden"
            >
              <div className="aspect-[16/10] w-full eh-shimmer" />
              <div className="p-4 space-y-2.5">
                <div className="h-4 w-3/4 rounded-md eh-shimmer" />
                <div className="h-3 w-1/2 rounded-md eh-shimmer" />
                <div className="h-4 w-2/3 rounded-md eh-shimmer" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 mx-auto w-full max-w-[430px] min-h-16 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] border-t md:border-x border-[var(--eh-line)] bg-[var(--eh-card)] grid grid-cols-5 gap-2 px-3 items-center">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-9 rounded-xl eh-shimmer" />
        ))}
      </div>
    </div>
  );
}
