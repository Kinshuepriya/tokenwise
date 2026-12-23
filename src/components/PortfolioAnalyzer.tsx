
"use client";

import WorkloadIntake from "@/components/WorkloadIntake";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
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
  "w-full rounded-xl border border-[#d8cbb8] bg-[#fffcf5] px-4 py-3 text-left text-[#493d32] outline-none transition placeholder:text-[#958775] focus:border-[#8b7355] focus:ring-2 focus:ring-[#8b7355]/15";

const taskCategories: TaskCategory[] = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
];

const complexities: TaskComplexity[] = ["low", "medium", "high"];

const ILLUSTRATIVE_COMMITMENT_DISCOUNT = 0.2;

type ReportApiResponse = {
  success: true;
  shareToken: string;
  shareUrl: string;
};

type LeadApiResponse = { success: true };

function isReportApiResponse(value: unknown): value is ReportApiResponse {
  if (typeof value !== "object" || value === null) return false;
  const response = value as Record<string, unknown>;
  return (
    response.success === true &&
    typeof response.shareToken === "string" &&
    response.shareToken.length > 0 &&
    typeof response.shareUrl === "string" &&
    response.shareUrl.length > 0
  );
}

function isLeadApiResponse(value: unknown): value is LeadApiResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as Record<string, unknown>).success === true
  );
}

function createWorkload(id: string, name: string): WorkloadLine {
  return {
    id,
    name,
    modelId: pricingCatalog[0]?.id ?? "",
    taskCategory: "classification_extraction",
    qualityRequirement: "good_enough",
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

  const [shareToken, setShareToken] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [reportStatus, setReportStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [reportFeedback, setReportFeedback] = useState("");
  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadConsent, setLeadConsent] = useState(false);
  const [leadStatus, setLeadStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [leadFeedback, setLeadFeedback] = useState("");
  const requestSequence = useRef(0);
  const leadRequestPending = useRef(false);

  function clearAnalysisForInputChange() {
    requestSequence.current += 1;
    setResult(null);
    setError("");
    setShareToken("");
    setShareUrl("");
    setReportStatus("idle");
    setReportFeedback("");
    setLeadStatus((current) => current === "submitting" ? current : "idle");
    setLeadFeedback("");
  }

  function updateWorkload(id: string, updates: Partial<WorkloadLine>) {
    setWorkloads((previous) =>
      previous.map((workload) =>
        workload.id === id ? { ...workload, ...updates } : workload,
      ),
    );

    clearAnalysisForInputChange();
  }

  function addWorkload() {
    setWorkloads((previous) => [
      ...previous,
      createWorkload(
        crypto.randomUUID(),
        `Workload ${previous.length + 1}`,
      ),
    ]);

    clearAnalysisForInputChange();
  }

  function addExtractedWorkload(
    extracted: Pick<
      WorkloadLine,
      | "name"
      | "taskCategory"
      | "qualityRequirement"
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

    clearAnalysisForInputChange();
  }

  function removeWorkload(id: string) {
    setWorkloads((previous) =>
      previous.filter((workload) => workload.id !== id),
    );

    clearAnalysisForInputChange();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    clearAnalysisForInputChange();

    try {
      const optimizationResult = optimizePortfolio(
        { workloads },
        {
          includeCommittedCapacityScenario: includeCommittedCapacity,
          commitmentDiscountRate: ILLUSTRATIVE_COMMITMENT_DISCOUNT,
        },
      );

      setResult(optimizationResult);
      setReportStatus("saving");
      setReportFeedback("Saving a shareable report…");
      const requestId = requestSequence.current;

      try {
        const response = await fetch("/api/reports", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            workloads,
            includeCommittedCapacityScenario: includeCommittedCapacity,
          }),
        });
        let payload: unknown;
        try {
          payload = await response.json();
        } catch {
          throw new Error("The report service returned an invalid response.");
        }

        if (!response.ok || !isReportApiResponse(payload)) {
          throw new Error("Unable to create a shareable report right now.");
        }

        if (requestSequence.current === requestId) {
          setShareToken(payload.shareToken);
          setShareUrl(payload.shareUrl);
          setReportStatus("saved");
          setReportFeedback("Your shareable report is ready.");
        }
      } catch {
        if (requestSequence.current === requestId) {
          setShareToken("");
          setShareUrl("");
          setReportStatus("error");
          setReportFeedback("Results are ready, but a shareable report could not be saved. You can still use the results below.");
        }
      }
    } catch (err) {
      setResult(null);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to optimize portfolio costs.",
      );
    }
  }

  async function handleCopyReportLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setReportFeedback("Report link copied to clipboard.");
    } catch {
      setReportFeedback("Copying was unavailable. Select and copy the report link above.");
    }
  }

  async function handleLeadSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (leadRequestPending.current) return;

    leadRequestPending.current = true;
    setLeadStatus("submitting");
    setLeadFeedback("");
    const requestId = requestSequence.current;
    const payload = {
      name: leadName,
      email: leadEmail,
      consent: true as const,
      ...(shareToken ? { shareToken } : {}),
    };

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      let responseBody: unknown;
      try {
        responseBody = await response.json();
      } catch {
        throw new Error("The lead service returned an invalid response.");
      }

      if (!response.ok || !isLeadApiResponse(responseBody)) {
        throw new Error("Unable to save your contact details. Please try again.");
      }

      if (requestSequence.current === requestId) {
        setLeadStatus("success");
        setLeadFeedback("Your contact details and consent have been saved.");
      }
    } catch (submitError) {
      if (requestSequence.current === requestId) {
        setLeadStatus("error");
        setLeadFeedback(
          submitError instanceof Error && submitError.message.includes("invalid response")
            ? "We couldn’t confirm your request. Please try again."
            : "We couldn’t save your contact details. Please try again later.",
        );
      }
    } finally {
      leadRequestPending.current = false;
      if (requestSequence.current !== requestId) {
        setLeadStatus((current) => current === "submitting" ? "idle" : current);
      }
    }
  }

  return (
    <div className="rounded-2xl border border-[#e5dccd] bg-[#fffcf5] p-5 sm:p-7">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-[#493d32]">
          Portfolio Cost Analyzer
        </h2>

        <p className="mt-2 text-sm text-[#756858]">
          Add multiple AI workloads and identify opportunities to reduce
          their combined monthly and annual inference costs.
        </p>
      </div>

      <WorkloadIntake onAddWorkload={addExtractedWorkload} />

      <form onSubmit={handleSubmit} className="space-y-6">
        {workloads.map((workload, index) => (
          <section
            key={workload.id}
            className="rounded-xl border border-[#e5dccd] bg-[#f1eadf] p-4 sm:p-5"
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold text-[#493d32]">
                Workload {index + 1}
              </h3>

              {workloads.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeWorkload(workload.id)}
                  className="text-sm font-medium text-[#b33b43] hover:text-[#8f2932]"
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

        <div className="rounded-xl border border-[#d8cbb8] bg-[#f2e9d9] p-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={includeCommittedCapacity}
              onChange={(event) => {
                setIncludeCommittedCapacity(event.target.checked);
                clearAnalysisForInputChange();
              }}
              className="mt-1 h-4 w-4 accent-[#8b7355]"
            />

            <span>
              <span className="block text-sm font-medium text-[#493d32]">
                Include committed-capacity scenario
              </span>

              <span className="mt-1 block text-xs leading-relaxed text-[#756858]">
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
            className="rounded-lg border border-[#cbb99e] px-5 py-3 text-sm font-medium text-[#80633f] transition hover:bg-[#e8decc]"
          >
            + Add workload
          </button>

          <button
            type="submit"
            disabled={reportStatus === "saving"}
            className="rounded-lg bg-[#493d32] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#735d43]"
          >
            {reportStatus === "saving" ? "Saving report…" : "Optimize portfolio"}
          </button>
        </div>
      </form>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-[#c2414b]/25 bg-[#c2414b]/10 px-4 py-3 text-sm text-[#b33b43]"
        >
          {error}
        </p>
      )}

      {result && (
        <section
          aria-live="polite"
          className="mt-8 border-t border-[#e5dccd] pt-6"
        >
          <h3 className="text-xl font-semibold text-[#493d32]">
            Optimization results
          </h3>

          <p className="mt-2 text-sm text-[#756858]">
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

          <div className="mt-5 rounded-xl border border-[#e5dccd] bg-[#f1eadf] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-[#756858]">
                  Overall estimated savings
                </p>
                <p className="mt-1 text-3xl font-bold text-[#39765a]">
                  {result.savingsPercentage.toFixed(2)}%
                </p>
              </div>

              <div className="text-right">
                <p className="text-sm text-[#756858]">
                  Optimized annual cost
                </p>
                <p className="mt-1 text-xl font-semibold text-[#493d32]">
                  {currencyFormatter.format(result.optimizedAnnualCost)}
                </p>
              </div>
            </div>
          </div>

          <h4 className="mt-7 font-semibold text-[#493d32]">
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

          <div className="mt-5 rounded-xl border border-[#e5dccd] bg-[#f1eadf] p-5">
            <h4 className="font-semibold text-[#493d32]">
              Contribution to monthly savings
            </h4>

            {result.savings.total > 0 ? (
              <>
                <div
                  className="mt-4 flex h-4 overflow-hidden rounded-full bg-[#e8decc]"
                  role="img"
                  aria-label="Proportional contribution of each optimization method to total monthly savings"
                >
                  {[
                    { label: "Model downgrade", value: result.savings.modelDowngrade, color: "bg-[#8b7355]" },
                    { label: "Prompt caching", value: result.savings.caching, color: "bg-[#b6a58c]" },
                    { label: "Batch processing", value: result.savings.batch, color: "bg-[#39765a]" },
                    { label: "Committed capacity", value: result.savings.committedCapacity, color: "bg-[#c49a55]" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={item.color}
                      style={{
                        width: `${Math.max(0, item.value / result.savings.total) * 100}%`,
                      }}
                      title={`${item.label}: ${currencyFormatter.format(item.value)}`}
                    />
                  ))}
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {[
                    { label: "Model downgrade", value: result.savings.modelDowngrade, color: "bg-[#8b7355]" },
                    { label: "Prompt caching", value: result.savings.caching, color: "bg-[#b6a58c]" },
                    { label: "Batch processing", value: result.savings.batch, color: "bg-[#39765a]" },
                    { label: "Committed capacity", value: result.savings.committedCapacity, color: "bg-[#c49a55]" },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between gap-3 text-xs">
                      <span className="flex items-center gap-2 text-[#756858]">
                        <span className={`h-2.5 w-2.5 rounded-sm ${item.color}`} />
                        {item.label}
                      </span>
                      <span className="text-[#493d32]">
                        {currencyFormatter.format(item.value)}
                        {" · "}
                        {((item.value / result.savings.total) * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-[#756858]">
                No measurable savings were identified for the selected workloads.
              </p>
            )}
          </div>

          {result.monthlySavings < 50 && (
            <div className="mt-5 rounded-xl border border-[#e5dccd] bg-[#fffcf5] p-4">
              <h4 className="font-semibold text-[#493d32]">
                Limited optimization opportunity
              </h4>
              <p className="mt-1 text-sm text-[#756858]">
                Estimated savings are below $50 per month. The current workload
                configuration may already be cost-efficient. Review usage
                patterns and revisit optimization as demand changes.
              </p>
            </div>
          )}

          {result.monthlySavings > 1000 && (
            <div className="mt-5 rounded-xl border border-[#d8cbb8] bg-[#f2e9d9] p-5">
              <h4 className="font-semibold text-[#493d32]">
                Significant optimization opportunity
              </h4>
              <p className="mt-1 text-sm text-[#756858]">
                This portfolio has an estimated opportunity exceeding
                $1,000 in monthly savings. Consider a deeper cost review
                with Meterline to validate the assumptions and implementation
                potential.
              </p>
              <p className="mt-2 text-xs text-[#958775]">
                This is an indicative qualification threshold, not a guaranteed
                savings offer or service commitment.
              </p>
            </div>
          )}

          {includeCommittedCapacity && (
            <p className="mt-3 text-xs leading-relaxed text-[#9a681b]">
              The committed-capacity estimate uses an illustrative 20%
              discount. Actual provider commitment terms, eligibility and
              pricing must be verified independently.
            </p>
          )}

          <h4 className="mt-7 font-semibold text-[#493d32]">
            Individual workload optimization
          </h4>

          <div className="mt-3 space-y-3">
            {result.workloads.map((workload) => (
              <article
                key={workload.workloadId}
                className="rounded-xl border border-[#e5dccd] bg-[#fffcf5] p-4"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="font-medium text-[#493d32]">
                      {workload.workloadName}
                    </p>

                    <p className="mt-1 text-sm text-[#756858]">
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
                    <p className="font-semibold text-[#80633f]">
                      {currencyFormatter.format(
                        workload.optimizedMonthlyCost,
                      )}{" "}
                      / month
                    </p>

                    <p className="mt-1 text-sm text-[#756858]">
                      Baseline:{" "}
                      {currencyFormatter.format(
                        workload.baselineMonthlyCost,
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                  <p className="text-[#756858]">
                    Monthly savings:{" "}
                    <span className="font-medium text-[#39765a]">
                      {currencyFormatter.format(workload.monthlySavings)}
                    </span>
                  </p>

                  <p className="text-[#756858]">
                    Savings:{" "}
                    <span className="font-medium text-[#39765a]">
                      {workload.savingsPercentage.toFixed(2)}%
                    </span>
                  </p>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#756858]">
                  {workload.reasoning}
                </p>

                {workload.alternatives.length > 0 && (
                  <div className="mt-4 border-t border-[#e5dccd] pt-3">
                    <h5 className="text-sm font-semibold text-[#493d32]">
                      Other documented alternatives
                    </h5>

                    <div className="mt-2 space-y-2">
                      {workload.alternatives.map((alternative) => (
                        <div
                          key={alternative.modelId}
                          className="rounded-lg border border-[#e5dccd] bg-[#f1eadf] p-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-medium text-[#493d32]">
                                {alternative.modelName}
                              </p>
                              <p className="text-xs text-[#958775]">
                                {alternative.provider}
                              </p>
                            </div>

                            <p className="text-sm font-semibold text-[#80633f]">
                              {currencyFormatter.format(
                                alternative.monthlyCost,
                              )}{" "}
                              / month
                            </p>
                          </div>

                          <p className="mt-2 text-xs leading-relaxed text-[#756858]">
                            {alternative.evidenceSummary}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#958775]">
                            <span>
                              Verified: {alternative.verifiedAt}
                            </span>
                            <a
                              href={alternative.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#80633f] underline underline-offset-2 hover:text-[#80633f]"
                            >
                              Evidence source
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>

                    <p className="mt-2 text-xs text-[#958775]">
                      Ranked by standard list-price estimate. Caching,
                      batch and commitment discounts are excluded.
                      Documented task support does not guarantee equivalent
                      output quality.
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>

          <p className="mt-5 text-xs leading-relaxed text-[#958775]">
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

          <section className="mt-7 rounded-xl border border-[#d8cbb8] bg-[#f2e9d9] p-5">
            <h4 className="font-semibold text-[#493d32]">Share this report</h4>
            <p className="mt-1 text-sm text-[#756858]">
              Save a shareable link to these results. Your optimization results stay available if saving the link fails.
            </p>

            {reportStatus === "saving" && (
              <p role="status" className="mt-4 text-sm text-[#80633f]">
                {reportFeedback}
              </p>
            )}

            {reportStatus === "saved" && (
              <div className="mt-4">
                <label htmlFor="shared-report-link" className="mb-2 block text-sm text-[#756858]">
                  Shareable report link
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    id="shared-report-link"
                    type="url"
                    readOnly
                    value={shareUrl}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={handleCopyReportLink}
                    className="shrink-0 rounded-lg border border-[#cbb99e] px-5 py-3 text-sm font-medium text-[#80633f] transition hover:bg-[#e8decc] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8b7355]"
                  >
                    Copy link
                  </button>
                </div>
                <p role="status" className="mt-3 text-sm text-[#39765a]">
                  {reportFeedback}
                </p>
              </div>
            )}

            {reportStatus === "error" && (
              <p role="alert" className="mt-4 text-sm text-[#9a681b]">
                {reportFeedback}
              </p>
            )}
          </section>

          <section className="mt-5 rounded-xl border border-[#e5dccd] bg-[#f1eadf] p-5">
            <h4 className="font-semibold text-[#493d32]">Optional: stay in touch</h4>
            <p className="mt-1 text-sm text-[#756858]">
              Share your contact details if you would like Meterline to follow up about these results.
            </p>

            <form onSubmit={handleLeadSubmit} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name (optional)">
                  <input
                    type="text"
                    name="name"
                    autoComplete="name"
                    maxLength={120}
                    value={leadName}
                    onChange={(event) => {
                      setLeadName(event.target.value);
                      setLeadStatus((current) => current === "submitting" ? current : "idle");
                      setLeadFeedback("");
                    }}
                    className={inputClass}
                  />
                </Field>
                <Field label="Email">
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    maxLength={254}
                    value={leadEmail}
                    onChange={(event) => {
                      setLeadEmail(event.target.value);
                      setLeadStatus((current) => current === "submitting" ? current : "idle");
                      setLeadFeedback("");
                    }}
                    className={inputClass}
                    required
                  />
                </Field>
              </div>

              <label className="flex cursor-pointer items-start gap-3 text-sm text-[#756858]">
                <input
                  type="checkbox"
                  checked={leadConsent}
                  onChange={(event) => {
                    setLeadConsent(event.target.checked);
                    setLeadStatus((current) => current === "submitting" ? current : "idle");
                    setLeadFeedback("");
                  }}
                  className="mt-1 h-4 w-4 accent-[#8b7355]"
                  required
                />
                <span>
                  I agree to be contacted by Meterline about my AI cost optimization results.
                </span>
              </label>

              <button
                type="submit"
                disabled={!leadConsent || leadStatus === "submitting" || reportStatus === "saving"}
                className="rounded-lg bg-[#493d32] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#735d43] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8b7355] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {leadStatus === "submitting" ? "Saving…" : "Save contact details"}
              </button>

              {leadStatus === "success" && (
                <p role="status" className="text-sm text-[#39765a]">
                  {leadFeedback}
                </p>
              )}
              {leadStatus === "error" && (
                <p role="alert" className="text-sm text-[#b33b43]">
                  {leadFeedback}
                </p>
              )}
            </form>
          </section>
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
      <span className="mb-2 block text-sm text-[#756858]">{label}</span>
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
    <div className="rounded-xl border border-[#e5dccd] bg-[#fffcf5] p-4">
      <p className="text-sm text-[#756858]">{label}</p>

      <p
        className={`mt-2 text-2xl font-semibold ${
          highlight ? "text-[#39765a]" : "text-[#80633f]"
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
    <div className="rounded-xl border border-[#e5dccd] bg-[#fffcf5] p-4">
      <p className="text-sm text-[#756858]">{label}</p>

      <p className="mt-2 text-xl font-semibold text-[#39765a]">
        {currencyFormatter.format(value)}
        <span className="ml-1 text-xs font-normal text-[#958775]">
          / month
        </span>
      </p>
    </div>
  );
}
