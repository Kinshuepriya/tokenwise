
import type { Metadata } from "next";
import Link from "next/link";
import WorkspaceShell from "@/components/WorkspaceShell";

export const metadata: Metadata = {
  title: "Workspace Overview",
};

const metrics = [
  {
    label: "Workloads Analyzed",
    value: "—",
    note: "History is not available in this overview",
    icon: "▤",
  },
  {
    label: "Monthly AI Spend",
    value: "—",
    note: "Calculated when you run a portfolio analysis",
    icon: "◈",
  },
  {
    label: "Potential Savings",
    value: "—",
    note: "Shown with workload comparison results",
    icon: "✦",
  },
];

export default function WorkspacePage() {
  return (
    <WorkspaceShell>
      <div className="mx-auto max-w-7xl space-y-8">
        <section className="overview-hero flex flex-col justify-between gap-7 rounded-2xl p-6 sm:p-8 lg:flex-row lg:items-center lg:p-10">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-3 py-1.5 text-xs font-semibold tracking-wide text-indigo-700">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
              WORKSPACE OVERVIEW
            </p>
            <h1 className="mt-5 max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-4xl lg:text-[2.75rem]">
              Make confident decisions about your AI spend.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
              Understand workload costs, compare documented model options, and
              explore practical ways to optimize your portfolio.
            </p>
          </div>

          <Link
            href="/workspace/new"
            className="inline-flex min-h-12 w-fit shrink-0 items-center justify-center gap-2.5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-lg focus-visible:outline-indigo-600"
          >
            <span aria-hidden="true" className="text-lg leading-none">+</span>
            Start new analysis
            <span aria-hidden="true">→</span>
          </Link>
        </section>

        <section aria-label="Workspace metrics" className="grid gap-4 md:grid-cols-3">
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className="overview-card rounded-2xl p-5 sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-600">
                    {metric.label}
                  </p>
                  <p className={`metric-value mt-5 text-3xl font-semibold text-slate-900 ${metric.label === "Potential Savings" ? "text-emerald-700" : ""}`}>
                    {metric.value}
                  </p>
                </div>
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${metric.label === "Potential Savings" ? "bg-emerald-50 text-emerald-600" : "bg-indigo-50 text-indigo-600"}`}>
                  <MetricIcon name={metric.icon} />
                </span>
              </div>
              <p className="mt-3 text-xs leading-5 text-slate-500">
                {metric.note}
              </p>
            </div>
          ))}
        </section>

        <section className="overview-section rounded-2xl p-5 sm:p-7">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              Activity
            </p>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              Recent analyses
            </h2>
          </div>

          <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-5 py-10 text-center sm:py-12">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-400 shadow-sm">
              <MetricIcon name="▤" />
            </span>
            <p className="mt-4 font-semibold text-slate-800">
              No analysis history to show here yet
            </p>
            <p className="mt-2 max-w-lg text-sm leading-6 text-slate-500">
              This overview doesn’t list saved reports. Start an analysis to
              explore your workload costs and create a shareable report.
            </p>
            <Link
              href="/workspace/new"
              className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 shadow-sm hover:border-indigo-300 hover:bg-indigo-50"
            >
              Create an analysis <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </div>
    </WorkspaceShell>
  );
}

function MetricIcon({ name }: { name: string }) {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === "▤" ? (
        <>
          <rect x="4" y="3.5" width="16" height="17" rx="2" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </>
      ) : name === "◈" ? (
        <>
          <path d="M12 3.5 20.5 12 12 20.5 3.5 12 12 3.5Z" />
          <path d="M12 8v8m-3-5h6" />
        </>
      ) : (
        <>
          <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
          <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
        </>
      )}
    </svg>
  );
}
