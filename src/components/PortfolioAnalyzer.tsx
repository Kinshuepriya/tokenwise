
"use client";

import WorkloadIntake from "@/components/WorkloadIntake";
import { useState, type FormEvent, type ReactNode } from "react";
import type { CatalogWorkload } from "@/lib/catalog-costing";
import {
  calculatePortfolioCost,
  type PortfolioCostResult,
} from "@/lib/portfolio-costing";
import { routeWorkload, type RoutingResult } from "@/lib/model-routing";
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

interface WorkloadRecommendation {
  workloadId: string;
  routingResult: RoutingResult;
  currentMonthlyCost: number;
}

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

  const [result, setResult] = useState<PortfolioCostResult | null>(null);
  const [recommendations, setRecommendations] = useState<
    WorkloadRecommendation[] | null
  >(null);
  const [error, setError] = useState("");

  function updateWorkload(
    id: string,
    updates: Partial<WorkloadLine>,
  ) {
    setWorkloads((previous) =>
      previous.map((workload) =>
        workload.id === id ? { ...workload, ...updates } : workload,
      ),
    );

    setResult(null);
    setRecommendations(null);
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
    setRecommendations(null);
    setError("");
  }

  // Adds a workload extracted by Gemini to the existing portfolio.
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
    setRecommendations(null);
    setError("");
  }

  function removeWorkload(id: string) {
    setWorkloads((previous) =>
      previous.filter((workload) => workload.id !== id),
    );

    setResult(null);
    setRecommendations(null);
    setError("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    try {
      const portfolioResult = calculatePortfolioCost({ workloads });

      const workloadRecommendations = workloads.map((workload) => {
        const monthlyInputTokens =
          workload.monthlyRequests * workload.averageInputTokens;

        const monthlyOutputTokens =
          workload.monthlyRequests * workload.averageOutputTokens;

        const monthlyCachedInputTokens = Math.round(
          monthlyInputTokens * (workload.cachedInputPercentage / 100),
        );

        const catalogWorkload: CatalogWorkload = {
          modelId: workload.modelId,
          monthlyInputTokens,
          monthlyOutputTokens,
          monthlyCachedInputTokens,
        };

        const routingResult = routeWorkload({
          workload: catalogWorkload,
          taskCategory: workload.taskCategory,
          complexity: workload.complexity,
          batchEligiblePercentage: workload.batchEligiblePercentage,
          eligibleModelIds: pricingCatalog.map((model) => model.id),
        });

        const currentCost = portfolioResult.lines.find(
          (line) => line.workloadId === workload.id,
        );

        if (!currentCost) {
          throw new Error(
            `Missing calculated cost for workload: ${workload.id}`,
          );
        }

        return {
          workloadId: workload.id,
          routingResult,
          currentMonthlyCost: currentCost.monthlyCost,
        };
      });

      setResult(portfolioResult);
      setRecommendations(workloadRecommendations);
    } catch (err) {
      setResult(null);
      setRecommendations(null);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to calculate portfolio costs.",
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
          Add multiple AI workloads and calculate their combined monthly
          and annual costs.
        </p>
      </div>

      {/* Gemini-powered natural-language workload intake */}
      <WorkloadIntake onAddWorkload={addExtractedWorkload} />

      {/* Existing manual workload portfolio form */}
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
            Calculate portfolio cost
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
            Portfolio results
          </h3>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <ResultCard
              label="Total monthly cost"
              value={currencyFormatter.format(result.totalMonthlyCost)}
            />

            <ResultCard
              label="Total annual cost"
              value={currencyFormatter.format(result.totalAnnualCost)}
            />
          </div>

          <h4 className="mt-7 font-semibold text-white">
            Individual workload breakdown
          </h4>

          <div className="mt-3 space-y-3">
            {result.lines.map((line) => {
              const recommendation = recommendations?.find(
                (item) => item.workloadId === line.workloadId,
              );

              const routingResult = recommendation?.routingResult;

              const monthlySavings =
                recommendation &&
                routingResult?.status === "routed" &&
                routingResult.estimatedMonthlyCost !== null
                  ? recommendation.currentMonthlyCost -
                    routingResult.estimatedMonthlyCost
                  : null;

              return (
                <article
                  key={line.workloadId}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="font-medium text-white">
                        {line.workloadName}
                      </p>

                      <p className="mt-1 text-sm text-gray-400">
                        {line.modelName}
                      </p>
                    </div>

                    <p className="font-semibold text-violet-300">
                      {currencyFormatter.format(line.monthlyCost)} / month
                    </p>
                  </div>

                  <div className="mt-3 grid gap-2 text-sm text-gray-400 sm:grid-cols-3">
                    <p>
                      Input: {line.monthlyInputTokens.toLocaleString()}
                    </p>

                    <p>
                      Cached: {line.monthlyCachedInputTokens.toLocaleString()}
                    </p>

                    <p>
                      Output: {line.monthlyOutputTokens.toLocaleString()}
                    </p>
                  </div>

                  <p className="mt-2 text-sm text-gray-400">
                    Annual cost: {currencyFormatter.format(line.annualCost)}
                  </p>

                  {routingResult && (
                    <div className="mt-4 border-t border-white/10 pt-4">
                      {routingResult.status === "routed" &&
                      routingResult.selectedModelName !== null &&
                      routingResult.estimatedMonthlyCost !== null ? (
                        <>
                          <p className="font-medium text-violet-300">
                            Recommended model:{" "}
                            {routingResult.selectedModelName}
                          </p>

                          <p className="mt-1 text-sm text-gray-300">
                            Estimated cost:{" "}
                            {currencyFormatter.format(
                              routingResult.estimatedMonthlyCost,
                            )}{" "}
                            / month ·{" "}
                            {currencyFormatter.format(
                              routingResult.estimatedMonthlyCost * 12,
                            )}{" "}
                            / year
                          </p>

                          {monthlySavings !== null && monthlySavings > 0 ? (
                            <p className="mt-1 text-sm text-emerald-300">
                              Estimated savings:{" "}
                              {currencyFormatter.format(monthlySavings)} /
                              month ·{" "}
                              {currencyFormatter.format(monthlySavings * 12)} /
                              year
                            </p>
                          ) : (
                            <p className="mt-1 text-sm text-gray-400">
                              The recommended model is not cheaper than the
                              currently selected model.
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="text-sm text-gray-300">
                          {routingResult.explanation}
                        </p>
                      )}

                      <p className="mt-2 text-xs leading-relaxed text-gray-500">
                        Recommendations require documented task-support
                        evidence. Task complexity is recorded but has not been
                        benchmarked.
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <p className="mt-5 text-xs leading-relaxed text-gray-500">
            These are baseline estimates using the selected models' catalogue
            pricing. Cached input pricing is applied where supported, and
            batch pricing is included where supported. Recommendations are
            limited to models with documented task-support evidence. Task
            complexity is recorded but has not been benchmarked. Savings
            represent estimated pricing differences only. Equivalent output
            quality and performance have not been independently benchmarked.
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
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-sm text-gray-400">{label}</p>

      <p className="mt-2 text-2xl font-semibold text-violet-300">
        {value}
      </p>
    </div>
  );
}
