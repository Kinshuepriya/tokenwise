import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getPublicSharedReport,
  type PublicOptimizationReport,
} from "@/lib/shared-reports";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default async function SharedReportPage({
  params,
}: {
  params: Promise<{ shareToken: string }>;
}) {
  const { shareToken } = await params;
  let report: PublicOptimizationReport | null;

  try {
    report = await getPublicSharedReport(shareToken);
  } catch {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-6 py-10 sm:px-8">
        <ReportHeader />
        <section className="glass-panel page-enter mt-12 rounded-3xl p-8 text-center sm:p-12">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-300">
            Report unavailable
          </p>
          <h1 className="mt-4 text-3xl font-semibold text-white">
            We couldn’t load this report
          </h1>
          <p className="mx-auto mt-3 max-w-xl leading-7 text-gray-300">
            Please try again later. No report details are available right now.
          </p>
          <HomeLink />
        </section>
      </main>
    );
  }

  if (!report) {
    notFound();
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-6 py-10 sm:px-8">
      <ReportHeader />

      <section className="page-enter mt-12">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-300">
            Shared optimization report
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Estimated savings of{" "}
            <span className="text-rose-300">
              {currencyFormatter.format(report.annualSavings)} / year
            </span>
          </h1>
          <p className="mt-4 text-lg text-gray-300">
            {report.savingsPercentage.toFixed(2)}% estimated portfolio savings
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          <MetricCard
            label="Baseline monthly cost"
            value={currencyFormatter.format(report.baselineMonthlyCost)}
          />
          <MetricCard
            label="Optimized monthly cost"
            value={currencyFormatter.format(report.optimizedMonthlyCost)}
          />
          <MetricCard
            label="Estimated annual savings"
            value={currencyFormatter.format(report.annualSavings)}
            highlight
          />
        </div>

        <section className="glass-panel mt-8 rounded-2xl p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-white">Savings breakdown</h2>
          <p className="mt-1 text-sm text-gray-400">
            Estimated monthly savings by optimization strategy.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <MetricCard
              label="Model downgrade"
              value={currencyFormatter.format(report.savings.modelDowngrade)}
              compact
            />
            <MetricCard
              label="Prompt caching"
              value={currencyFormatter.format(report.savings.caching)}
              compact
            />
            <MetricCard
              label="Batch processing"
              value={currencyFormatter.format(report.savings.batch)}
              compact
            />
            <MetricCard
              label="Committed capacity scenario"
              value={currencyFormatter.format(report.savings.committedCapacity)}
              compact
            />
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-semibold text-white">
            Per-workload recommendations
          </h2>
          <div className="mt-5 space-y-4">
            {report.workloads.map((workload, index) => (
              <article
                key={`${workload.workloadName}-${index}`}
                className="glass-card p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-white">
                      {workload.workloadName}
                    </h3>
                    <p className="mt-1 text-sm text-gray-300">
                      {workload.originalModelName}
                      {workload.originalModelName !==
                        workload.recommendedModelName && (
                        <> → {workload.recommendedModelName}</>
                      )}
                    </p>
                  </div>
                  <p className="text-right text-sm text-gray-300">
                    <span className="block font-semibold text-rose-200">
                      {currencyFormatter.format(workload.optimizedMonthlyCost)} / month
                    </span>
                    Baseline: {currencyFormatter.format(workload.baselineMonthlyCost)}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-300">
                  <p>
                    Monthly savings: {currencyFormatter.format(workload.monthlySavings)}
                  </p>
                  <p>Savings: {workload.savingsPercentage.toFixed(2)}%</p>
                </div>
                <p className="mt-4 leading-7 text-gray-300">
                  {workload.reasoning}
                </p>
              </article>
            ))}
          </div>
        </section>

        <p className="mt-8 rounded-xl border border-white/10 bg-white/[0.04] p-4 text-sm leading-6 text-gray-400">
          Estimates use configured catalogue pricing and documented task-support
          evidence. Model routing does not establish equivalent output quality or
          latency. Task complexity has not been independently benchmarked.
          Caching and batch savings are applied only where compatible pricing is
          available. Committed capacity, if included, is an illustrative scenario
          and not a verified provider offer.
        </p>
      </section>

      <footer className="mt-auto pt-12 text-center text-sm text-gray-500">
        TokenWise · AI cost intelligence
      </footer>
    </main>
  );
}

function ReportHeader() {
  return (
    <header className="flex items-center justify-between">
      <Link href="/" className="text-xl font-bold tracking-tight text-white">
        Token<span className="text-rose-300">Wise</span>
      </Link>
      <Link
        href="/"
        className="rounded-lg border border-white/15 px-4 py-2 text-sm text-gray-200 hover:border-rose-300/50 hover:text-white"
      >
        Create your own analysis
      </Link>
    </header>
  );
}

function HomeLink() {
  return (
    <Link
      href="/"
      className="mt-7 inline-flex rounded-lg bg-violet-600 px-5 py-3 text-sm font-medium text-white hover:bg-violet-500"
    >
      Return to TokenWise
    </Link>
  );
}

function MetricCard({
  label,
  value,
  highlight = false,
  compact = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border border-white/10 bg-white/[0.04] ${compact ? "p-4" : "p-5"}`}
    >
      <p className="text-sm text-gray-400">{label}</p>
      <p
        className={`mt-2 font-semibold ${compact ? "text-lg" : "text-2xl"} ${highlight ? "text-emerald-300" : "text-white"}`}
      >
        {value}
      </p>
    </div>
  );
}
