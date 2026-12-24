export default function MenuLoading() {
  return (
    <div className="min-h-screen menu-container">
      <div className="max-w-md mx-auto min-h-screen menu-container border-x menu-border p-4 space-y-5 animate-pulse">
        {/* Header skeleton */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-stone-200/70" />
            <div className="space-y-1.5">
              <div className="w-28 h-4 rounded-md bg-stone-200/80" />
              <div className="w-20 h-2.5 rounded-md bg-stone-200/60" />
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-stone-200/70" />
        </div>

        {/* Category boxes skeleton */}
        <div className="flex gap-3 overflow-hidden pt-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex flex-col items-center gap-1.5 w-[72px] shrink-0">
              <div className="w-14 h-14 rounded-2xl bg-stone-200/75" />
              <div className="w-12 h-2.5 rounded bg-stone-200/60" />
            </div>
          ))}
        </div>

        {/* Section title skeleton */}
        <div className="flex items-center justify-between pt-1">
          <div className="w-32 h-4 rounded bg-stone-200/80" />
          <div className="w-14 h-4 rounded-full bg-stone-200/60" />
        </div>

        {/* Item cards skeleton */}
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="menu-card border menu-border rounded-2xl p-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 flex-1">
                <div className="w-16 h-16 rounded-xl bg-stone-200/75 shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="w-3/4 h-3.5 rounded bg-stone-200/80" />
                  <div className="w-14 h-3.5 rounded bg-stone-200/70" />
                </div>
              </div>
              <div className="w-16 h-8 rounded-xl bg-stone-200/75 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
