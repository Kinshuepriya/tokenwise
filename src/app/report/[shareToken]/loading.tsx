export default function SharedReportLoading() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-6 py-10 sm:px-8">
      <header className="flex items-center justify-between">
        <p className="text-xl font-bold tracking-tight text-white">
          Token<span className="text-rose-300">Wise</span>
        </p>
        <span className="h-9 w-36 animate-pulse rounded-lg bg-white/10" />
      </header>
      <section
        aria-live="polite"
        className="glass-panel mt-12 animate-pulse rounded-3xl p-8 sm:p-12"
      >
        <p className="text-center text-gray-300">Loading shared report…</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <span className="h-24 rounded-xl bg-white/10" />
          <span className="h-24 rounded-xl bg-white/10" />
          <span className="h-24 rounded-xl bg-white/10" />
        </div>
      </section>
    </main>
  );
}
