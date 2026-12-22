import WorkspaceShell from "@/components/WorkspaceShell";
import PortfolioAnalyzer from "@/components/PortfolioAnalyzer";

export default function NewAnalysisPage() {
  return (
    <WorkspaceShell>
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#d69ab8]">
            Cost intelligence
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white md:text-4xl">
            New Analysis
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#d0c1d2]">
            Define your AI workloads, evaluate model choices, and identify
            opportunities to reduce monthly inference costs.
          </p>
        </div>

        <PortfolioAnalyzer />
      </div>
    </WorkspaceShell>
  );
}
