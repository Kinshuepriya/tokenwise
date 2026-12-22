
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
    note: "Your analysis history",
    icon: "▤",
  },
  {
    label: "Monthly AI Spend",
    value: "—",
    note: "Calculated from workloads",
    icon: "◈",
  },
  {
    label: "Potential Savings",
    value: "—",
    note: "Based on model comparisons",
    icon: "✦",
  },
];

const quickActions = [
  {
    title: "Analyze a workload",
    description:
      "Describe your AI application and let Gemini extract its workload characteristics.",
    href: "/workspace/new",
    action: "Start analysis",
    icon: "✦",
  },
  {
    title: "Explore AI models",
    description:
      "Compare supported models, providers and their pricing information.",
    href: "/models",
    action: "Explore models",
    icon: "◈",
  },
  {
    title: "View your workloads",
    description:
      "Review previously analyzed workloads and their cost estimates.",
    href: "/workspace/workloads",
    action: "View workloads",
    icon: "▤",
  },
];

export default function WorkspacePage() {
  return (
    <WorkspaceShell>
      <div className="mx-auto max-w-7xl space-y-10">
        {/* Welcome */}
        <section className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-medium tracking-wide text-[#d69ab8]">
              YOUR INTELLIGENCE HUB
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight md:text-5xl">
              Welcome to your{" "}
              <span className="bg-gradient-to-r from-[#d69ab8] to-[#a98bd1] bg-clip-text text-transparent">
                workspace.
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-[#d0c1d2] md:text-base">
              Understand your AI workload economics, discover cost-saving
              opportunities and make informed model decisions.
            </p>
          </div>

          <Link
            href="/workspace/new"
            className="interactive-glow inline-flex w-fit items-center gap-3 rounded-xl border border-[#d69ab8]/30 bg-gradient-to-r from-[#7b2948] to-[#8056a0] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-950/30 transition hover:-translate-y-1"
          >
            <span>+</span>
            New Analysis
          </Link>
        </section>

        {/* Metrics */}
        <section className="grid gap-4 md:grid-cols-3">
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className="glass-card rounded-2xl p-6"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-[#d0c1d2]">
                  {metric.label}
                </p>
                <span className="text-xl text-[#d69ab8]">
                  {metric.icon}
                </span>
              </div>

              <p className="mt-6 text-3xl font-semibold tracking-tight">
                {metric.value}
              </p>

              <p className="mt-2 text-xs text-[#a995ad]">
                {metric.note}
              </p>
            </div>
          ))}
        </section>

        {/* Quick actions */}
        <section>
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d69ab8]">
              GET STARTED
            </p>
            <h2 className="mt-2 text-2xl font-semibold">
              What would you like to do?
            </h2>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {quickActions.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="glass-card group rounded-2xl p-6"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#d69ab8]/20 bg-gradient-to-br from-[#7b2948]/50 to-[#8056a0]/40 text-2xl text-[#e7b9d2]">
                  {item.icon}
                </div>

                <h3 className="mt-6 text-lg font-semibold transition group-hover:text-[#e7b9d2]">
                  {item.title}
                </h3>

                <p className="mt-3 min-h-14 text-sm leading-6 text-[#d0c1d2]">
                  {item.description}
                </p>

                <p className="mt-6 text-sm font-medium text-[#d69ab8]">
                  {item.action} →
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Recent analyses */}
        <section className="glass-panel rounded-2xl p-6 md:p-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d69ab8]">
                ACTIVITY
              </p>
              <h2 className="mt-2 text-xl font-semibold">
                Recent analyses
              </h2>
            </div>

            <Link
              href="/workspace/workloads"
              className="text-sm text-[#d69ab8] transition hover:text-white"
            >
              View all workloads →
            </Link>
          </div>

          <div className="mt-8 rounded-xl border border-dashed border-white/15 px-5 py-12 text-center">
            <div className="text-3xl text-[#8056a0]">◈</div>
            <p className="mt-4 font-medium text-white">
              Your analysis history will appear here.
            </p>
            <p className="mt-2 text-sm text-[#a995ad]">
              Start by analyzing your first AI workload.
            </p>
            <Link
              href="/workspace/new"
              className="mt-5 inline-block rounded-lg border border-[#d69ab8]/30 px-5 py-2.5 text-sm text-[#e7b9d2] transition hover:bg-[#7b2948]/30"
            >
              Create first analysis
            </Link>
          </div>
        </section>
      </div>
    </WorkspaceShell>
  );
}
