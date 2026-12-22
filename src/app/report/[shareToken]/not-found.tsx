import Link from "next/link";

export default function SharedReportNotFound() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-6 py-10 sm:px-8">
      <Link href="/" className="text-xl font-bold tracking-tight text-white">
        Token<span className="text-rose-300">Wise</span>
      </Link>
      <section className="glass-panel page-enter mt-16 rounded-3xl p-8 text-center sm:p-12">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-300">
          Shared report unavailable
        </p>
        <h1 className="mt-4 text-3xl font-semibold text-white">
          This report can’t be found
        </h1>
        <p className="mx-auto mt-3 max-w-xl leading-7 text-gray-300">
          The link may be invalid, or the report may have expired. Ask the
          person who shared it for a current link.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex rounded-lg bg-violet-600 px-5 py-3 text-sm font-medium text-white hover:bg-violet-500"
        >
          Return to TokenWise
        </Link>
      </section>
    </main>
  );
}
