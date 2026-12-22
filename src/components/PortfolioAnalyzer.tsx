
"use client";

import WorkloadIntake from "@/components/WorkloadIntake";
import { useState, type FormEvent, type ReactNode } from "react";
import {
  optimizePortfolio,
  type OptimizationResult,
} from "@/lib/optimization-engine";
import type {
  TaskCategory,
  TaskComplexity,
  WorkloadLine,
} from "@/lib/workload-types";
import { pricingCatalog } from "@/lib/pricing-catalog";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const inputClass =
  "w-full rounded-lg border border-white/10 bg-[#09090f] px-4 py-3 text-left text-white outline-none transition placeholder:text-gray-500 focus:border-violet-400";

const taskCategories: TaskCategory[] = [
  "classification",
  "summarisation",
  "coding",
  "reasoning",
  "extraction",
];

const complexities: TaskComplexity[] = ["low", "medium", "high"];

const ILLUSTRATIVE_COMMITMENT_DISCOUNT = 0.2;

function createWorkload(id: string, name: string): WorkloadLine {
  return {
    id,
    name,
    modelId: pricingCatalog[0]?.id ?? "",
    taskCategory: "classification",
    complexity: "low",
    monthlyRequests: 10000,
    averageInputTokens: 500,
    averageOutputTokens: 200,
    cachedInputPercentage: 0,
    batchEligiblePercentage: 0,
  };
}

export default function PortfolioAnalyzer() {
  const [workloads, setWorkloads] = useState<WorkloadLine[]>([
    createWorkload("workload-1", "Customer Support"),
  ]);

  const [result, setResult] = useState<OptimizationResult | null>(null);
  const [error, setError] = useState("");

  const [includeCommittedCapacity, setIncludeCommittedCapacity] =
    useState(false);

  function updateWorkload(id: string, updates: Partial<WorkloadLine>) {
    setWorkloads((previous) =>
      previous.map((workload) =>
        workload.id === id ? { ...workload, ...updates } : workload,
      ),
    );

    setResult(null);
    setError("");
  }

  function addWorkload() {
    setWorkloads((previous) => [
      ...previous,
      createWorkload(
        crypto.randomUUID(),
        `Workload ${previous.length + 1}`,
      ),
    ]);

    setResult(null);
    setError("");
  }

  function addExtractedWorkload(
    extracted: Pick<
      WorkloadLine,
      | "name"
      | "taskCategory"
      | "complexity"
      | "monthlyRequests"
      | "averageInputTokens"
      | "averageOutputTokens"
    >,
  ) {
    const newWorkload: WorkloadLine = {
      id: crypto.randomUUID(),
      modelId: pricingCatalog[0]?.id ?? "",
      cachedInputPercentage: 0,
      batchEligiblePercentage: 0,
      ...extracted,
    };

    setWorkloads((previous) => [...previous, newWorkload]);

    setResult(null);
    setError("");
  }

  function removeWorkload(id: string) {
    setWorkloads((previous) =>
      previous.filter((workload) => workload.id !== id),
    );

    setResult(null);
    setError("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    try {
      const optimizationResult = optimizePortfolio(
        { workloads },
        {
          includeCommittedCapacityScenario: includeCommittedCapacity,
          commitmentDiscountRate: ILLUSTRATIVE_COMMITMENT_DISCOUNT,
        },
      );

      setResult(optimizationResult);
    } catch (err) {
      setResult(null);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to optimize portfolio costs.",
      );
    }
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-white">
          Portfolio Cost Analyzer
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          Add multiple AI workloads and identify opportunities to reduce
          their combined monthly and annual inference costs.
        </p>
      </div>

      <WorkloadIntake onAddWorkload={addExtractedWorkload} />

      <form onSubmit={handleSubmit} className="space-y-6">
        {workloads.map((workload, index) => (
          <section
            key={workload.id}
            className="rounded-xl border border-white/10 bg-black/20 p-4 sm:p-5"
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold text-white">
                Workload {index + 1}
              </h3>

              {workloads.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeWorkload(workload.id)}
                  className="text-sm text-red-300 hover:text-red-200"
                >
                  Remove
                </button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Workload name">
                <input
                  type="text"
                  value={workload.name}
                  onChange={(event) =>
                    updateWorkload(workload.id, {
                      name: event.target.value,
                    })
                  }
                  className={inputClass}
                  placeholder="e.g. Customer Support"
                  required
                />
              </Field>

              <Field label="AI model">
                <select
                  value={workload.modelId}
                  onChange={(event) =>
                    updateWorkload(workload.id, {
                      modelId: event.target.value,
                    })
                  }
                  className={inputClass}
                  required
                >
                  {pricingCatalog.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.provider} — {model.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Task category">
                <select
                  value={workload.taskCategory}
                  onChange={(event) =>
                    updateWorkload(workload.id, {
                      taskCategory: event.target.value as TaskCategory,
                    })
                  }
                  className={inputClass}
                >
                  {taskCategories.map((category) => (
                    <option key={category} value={category}>
                      {category.charAt(0).toUpperCase() +
                        category.slice(1)}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Task complexity">
                <select
                  value={workload.complexity}
                  onChange={(event) =>
                    updateWorkload(workload.id, {
                      complexity: event.target.value as TaskComplexity,
                    })
                  }
                  className={inputClass}
                >
                  {complexities.map((complexity) => (
                    <option key={complexity} value={complexity}>
                      {complexity.charAt(0).toUpperCase() +
                        complexity.slice(1)}
                    </option>
                  ))}
                </select>
              </Field>

              <NumberField
                label="Monthly requests"
                value={workload.monthlyRequests}
                onChange={(value) =>
                  updateWorkload(workload.id, {
                    monthlyRequests: value,
                  })
                }
              />

              <NumberField
                label="Average input tokens per request"
                value={workload.averageInputTokens}
                onChange={(value) =>
                  updateWorkload(workload.id, {
                    averageInputTokens: value,
                  })
                }
              />

              <NumberField
                label="Average output tokens per request"
                value={workload.averageOutputTokens}
                onChange={(value) =>
                  updateWorkload(workload.id, {
                    averageOutputTokens: value,
                  })
                }
              />

              <NumberField
                label="Cached input percentage (%)"
                value={workload.cachedInputPercentage}
                onChange={(value) =>
                  updateWorkload(workload.id, {
                    cachedInputPercentage: value,
                  })
                }
                max={100}
              />

              <NumberField
                label="Batch-eligible percentage (%)"
                value={workload.batchEligiblePercentage}
                onChange={(value) =>
                  updateWorkload(workload.id, {
                    batchEligiblePercentage: value,
                  })
                }
                max={100}
              />
            </div>
          </section>
        ))}

        <div className="rounded-xl border border-violet-400/20 bg-violet-400/[0.05] p-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={includeCommittedCapacity}
              onChange={(event) => {
                setIncludeCommittedCapacity(event.target.checked);
                setResult(null);
                setError("");
              }}
              className="mt-1 h-4 w-4 accent-violet-500"
            />

            <span>
              <span className="block text-sm font-medium text-white">
                Include committed-capacity scenario
              </span>

              <span className="mt-1 block text-xs leading-relaxed text-gray-400">
                Evaluate an illustrative 20% discount on the optimized
                monthly cost. This is a modelling assumption, not a
                verified provider offer or guaranteed saving.
              </span>
            </span>
          </label>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={addWorkload}
            className="rounded-lg border border-violet-400/40 px-5 py-3 text-sm font-medium text-violet-300 transition hover:bg-violet-400/10"
          >
            + Add workload
          </button>

          <button
            type="submit"
            className="rounded-lg bg-violet-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-violet-500"
          >
            Optimize portfolio
          </button>
        </div>
      </form>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300"
        >
          {error}
        </p>
      )}

      {result && (
        <section
          aria-live="polite"
          className="mt-8 border-t border-white/10 pt-6"
        >
          <h3 className="text-xl font-semibold text-white">
            Optimization results
          </h3>

          <p className="mt-2 text-sm text-gray-400">
            Estimated portfolio savings based on the selected workloads,
            model pricing, caching and batch eligibility.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <ResultCard
              label="Baseline monthly cost"
              value={currencyFormatter.format(result.baselineMonthlyCost)}
            />

            <ResultCard
              label="Optimized monthly cost"
              value={currencyFormatter.format(result.optimizedMonthlyCost)}
            />

            <ResultCard
              label="Estimated monthly savings"
              value={currencyFormatter.format(result.monthlySavings)}
              highlight
            />

            <ResultCard
              label="Estimated annual savings"
              value={currencyFormatter.format(result.annualSavings)}
              highlight
            />
          </div>

          <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-gray-400">
                  Overall estimated savings
                </p>
                <p className="mt-1 text-3xl font-bold text-emerald-300">
                  {result.savingsPercentage.toFixed(2)}%
                </p>
              </div>

              <div className="text-right">
                <p className="text-sm text-gray-400">
                  Optimized annual cost
                </p>
                <p className="mt-1 text-xl font-semibold text-white">
                  {currencyFormatter.format(result.optimizedAnnualCost)}
                </p>
              </div>
            </div>
          </div>

          <h4 className="mt-7 font-semibold text-white">
            Savings breakdown
          </h4>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <SavingsCard
              label="Model downgrade"
              value={result.savings.modelDowngrade}
            />
            <SavingsCard
              label="Prompt caching"
              value={result.savings.caching}
            />
            <SavingsCard
              label="Batch processing"
              value={result.savings.batch}
            />
            <SavingsCard
              label="Committed capacity scenario"
              value={result.savings.committedCapacity}
            />
          </div>

          {includeCommittedCapacity && (
            <p className="mt-3 text-xs leading-relaxed text-amber-300">
              The committed-capacity estimate uses an illustrative 20%
              discount. Actual provider commitment terms, eligibility and
              pricing must be verified independently.
            </p>
          )}

          <h4 className="mt-7 font-semibold text-white">
            Individual workload optimization
          </h4>

          <div className="mt-3 space-y-3">
            {result.workloads.map((workload) => (
              <article
                key={workload.workloadId}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="font-medium text-white">
                      {workload.workloadName}
                    </p>

                    <p className="mt-1 text-sm text-gray-400">
                      {workload.originalModelName}
                      {workload.originalModelId !==
                        workload.recommendedModelId && (
                        <>
                          {" → "}
                          {workload.recommendedModelName}
                        </>
                      )}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-semibold text-violet-300">
                      {currencyFormatter.format(
                        workload.optimizedMonthlyCost,
                      )}{" "}
                      / month
                    </p>

                    <p className="mt-1 text-sm text-gray-400">
                      Baseline:{" "}
                      {currencyFormatter.format(
                        workload.baselineMonthlyCost,
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                  <p className="text-gray-300">
                    Monthly savings:{" "}
                    <span className="font-medium text-emerald-300">
                      {currencyFormatter.format(workload.monthlySavings)}
                    </span>
                  </p>

                  <p className="text-gray-300">
                    Savings:{" "}
                    <span className="font-medium text-emerald-300">
                      {workload.savingsPercentage.toFixed(2)}%
                    </span>
                  </p>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-gray-400">
                  {workload.reasoning}
                </p>
              </article>
            ))}
          </div>

          <p className="mt-5 text-xs leading-relaxed text-gray-500">
            Estimates use the configured model pricing catalogue and
            documented task-support evidence. Model routing does not establish
            equivalent output quality or latency. Task complexity has not
            been independently benchmarked. Caching and batch savings are
            applied only where compatible pricing is available. Committed
            capacity is{" "}
            {includeCommittedCapacity
              ? "shown as an illustrative 20% discount scenario, not a verified provider offer."
              : "excluded unless explicitly enabled as a separate scenario."}
          </p>
        </section>
      )}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-left">
      <span className="mb-2 block text-sm text-gray-300">{label}</span>
      {children}
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange,
  max,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  max?: number;
}) {
  return (
    <Field label={label}>
      <input
        type="number"
        min={0}
        max={max}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className={inputClass}
        required
      />
    </Field>
  );
}

function ResultCard({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-sm text-gray-400">{label}</p>

      <p
        className={`mt-2 text-2xl font-semibold ${
          highlight ? "text-emerald-300" : "text-violet-300"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function SavingsCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-sm text-gray-400">{label}</p>

      <p className="mt-2 text-xl font-semibold text-emerald-300">
        {currencyFormatter.format(value)}
        <span className="ml-1 text-xs font-normal text-gray-500">
          / month
        </span>
      </p>
    </div>
  );
}
