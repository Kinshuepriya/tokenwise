
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#09090f] text-white">
      <nav className="flex items-center justify-between px-8 py-6 border-b border-white/10">
        <h1 className="text-2xl font-bold tracking-tight">
          Token<span className="text-violet-400">Wise</span>
        </h1>

        <div className="flex items-center gap-8 text-sm text-gray-400">
          <a href="#how-it-works" className="hover:text-white">
            How it works
          </a>
          <a href="#analyze" className="hover:text-white">
            Analyze
          </a>
          <Link
            href="/dashboard"
            className="rounded-lg bg-violet-600 px-5 py-2.5 text-white hover:bg-violet-500"
          >
            Dashboard
          </Link>
        </div>
      </nav>

      <section className="mx-auto flex max-w-5xl flex-col items-center px-6 py-28 text-center">
        <div className="mb-8 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-2 text-sm text-violet-300">
          Intelligent LLM Cost Optimization
        </div>

        <h2 className="text-5xl font-bold leading-tight tracking-tight md:text-7xl">
          Stop Overpaying
          <br />
          for <span className="text-violet-400">Intelligence.</span>
        </h2>

        <p className="mt-8 max-w-2xl text-lg leading-8 text-gray-400">
          Analyze your AI workloads, discover hidden inefficiencies,
          and reduce your LLM API spending without compromising
          performance.
        </p>

        <a
          href="#analyze"
          className="mt-10 rounded-xl bg-violet-600 px-8 py-4 font-semibold hover:bg-violet-500"
        >
          Analyze Your AI Costs →
        </a>

        <div className="mt-20 grid w-full grid-cols-1 gap-5 text-left md:grid-cols-3">
          {[
            {
              title: "Analyze",
              description: "Understand your current LLM spending and usage."
            },
            {
              title: "Optimize",
              description: "Find smarter models and cost-saving strategies."
            },
            {
              title: "Save",
              description: "Estimate potential savings across your workloads."
            }
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-7"
            >
              <h3 className="text-xl font-semibold text-violet-300">
                {item.title}
              </h3>
              <p className="mt-3 leading-7 text-gray-400">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section
        id="analyze"
        className="mx-auto max-w-4xl px-6 py-20 text-center"
      >
        <h2 className="text-3xl font-bold">
          Understand your AI spending.
        </h2>
        <p className="mt-4 text-gray-400">
          Tell us about your LLM workload. We'll help identify
          optimization opportunities.
        </p>

        <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <textarea
            placeholder="Example: We process 50,000 customer support requests per month using GPT-4o..."
            className="min-h-36 w-full resize-none bg-transparent text-white outline-none placeholder:text-gray-600"
          />

          <div className="mt-5 flex justify-end">
            <button
              disabled
              className="cursor-not-allowed rounded-lg bg-violet-600/50 px-6 py-3 font-medium text-white"
            >
              Analyze Workload — Coming Soon
            </button>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 px-8 py-8 text-center text-sm text-gray-500">
        © 2026 TokenWise. Built for smarter AI economics.
      </footer>
    </main>
  );
}
