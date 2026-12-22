"use client";

import { useMemo, useState, type FormEvent } from "react";
import { analyzeCatalogWorkload } from "@/lib/catalog-costing";
import {
  recommendModels,
  type ModelRecommendation,
} from "@/lib/model-recommendations";
import { pricingCatalog } from "@/lib/pricing-catalog";
import type { CostResult } from "@/lib/cost-engine";
import { hasDocumentedTaskSupport } from "@/lib/model-capabilities";
import type { TaskCategory } from "@/lib/workload-types";

const initialCurrentModelId = pricingCatalog[0]?.id ?? "";
const defaultCurrentModel = pricingCatalog.find(
  (model) => model.id === initialCurrentModelId
);
const cachedPricingModels = pricingCatalog.filter(
  (model) => model.cachedInputPrice !== undefined
);
const initialOptimizedModelId =
  cachedPricingModels.find(
    (model) =>
      defaultCurrentModel !== undefined &&
      model.id !== defaultCurrentModel.id &&
      model.inputPrice < defaultCurrentModel.inputPrice
  )?.id ??
  cachedPricingModels.find((model) => model.id !== initialCurrentModelId)?.id ??
  cachedPricingModels[0]?.id ??
  initialCurrentModelId;
const safeIntegerMaximum = Number.MAX_SAFE_INTEGER;

function parseTokenCount(value: string): number | undefined {
  if (value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
}

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  roundingMode: "halfExpand",
});

export default function WorkloadAnalyzer() {
  const [modelId, setModelId] = useState(initialCurrentModelId);
  const [taskCategory, setTaskCategory] = useState<TaskCategory>("code_generation");
  const [optimizedModelId, setOptimizedModelId] = useState(
    initialOptimizedModelId
  );
  const [monthlyInputTokens, setMonthlyInputTokens] = useState("");
  const [monthlyCachedInputTokens, setMonthlyCachedInputTokens] = useState("");
  const [monthlyOutputTokens, setMonthlyOutputTokens] = useState("");
  const [result, setResult] = useState<CostResult | null>(null);
  const [error, setError] = useState("");

  const inputTokens = parseTokenCount(monthlyInputTokens);
  const cachedInputTokens = parseTokenCount(monthlyCachedInputTokens);
  const outputTokens = parseTokenCount(monthlyOutputTokens);
  const currentModel = pricingCatalog.find((model) => model.id === modelId);
  const optimizedModel = pricingCatalog.find(
    (model) => model.id === optimizedModelId
  );
  const isValid =
    Boolean(currentModel && optimizedModel) &&
    inputTokens !== undefined &&
    cachedInputTokens !== undefined &&
    outputTokens !== undefined &&
    cachedInputTokens <= inputTokens &&
    (cachedInputTokens === 0 ||
      (currentModel?.cachedInputPrice !== undefined &&
        optimizedModel?.cachedInputPrice !== undefined));
  const missingCachedPricingModels =
    cachedInputTokens !== undefined && cachedInputTokens > 0
      ? [
          currentModel?.cachedInputPrice === undefined
            ? `Current model "${currentModel?.name ?? modelId}"`
            : null,
          optimizedModel?.cachedInputPrice === undefined
            ? `Optimized model "${optimizedModel?.name ?? optimizedModelId}"`
            : null,
        ].filter((model): model is string => model !== null)
      : [];
  const validationMessage =
    monthlyInputTokens !== "" && inputTokens === undefined
      ? "Monthly input tokens must be a non-negative whole number within the safe integer range."
      : monthlyCachedInputTokens !== "" && cachedInputTokens === undefined
        ? "Monthly cached input tokens must be a non-negative whole number within the safe integer range."
        : monthlyOutputTokens !== "" && outputTokens === undefined
          ? "Monthly output tokens must be a non-negative whole number within the safe integer range."
          : inputTokens !== undefined &&
              cachedInputTokens !== undefined &&
              cachedInputTokens > inputTokens
            ? "Cached input tokens cannot exceed total input tokens."
            : missingCachedPricingModels.length > 0
              ? `${missingCachedPricingModels.join(" and ")} ${missingCachedPricingModels.length === 1 ? "does not" : "do not"} support cached-input pricing.`
              : "";
  const recommendations = useMemo(() => {
    const hasValidRecommendationInputs =
      currentModel !== undefined &&
      hasDocumentedTaskSupport(modelId, taskCategory) &&
      inputTokens !== undefined &&
      cachedInputTokens !== undefined &&
      outputTokens !== undefined &&
      cachedInputTokens <= inputTokens &&
      (cachedInputTokens === 0 ||
        currentModel.cachedInputPrice !== undefined);

    if (!hasValidRecommendationInputs) return null;

    return recommendModels({
      modelId,
      monthlyInputTokens: inputTokens,
      monthlyCachedInputTokens: cachedInputTokens,
      monthlyOutputTokens: outputTokens,
    }, { taskCategory });
  }, [
    modelId,
    taskCategory,
    currentModel,
    inputTokens,
    cachedInputTokens,
    outputTokens,
  ]);
  const alternativeRecommendations = recommendations
    ?.filter((recommendation) => !recommendation.isCurrentModel)
    .slice(0, 3);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);

    if (!isValid || inputTokens === undefined || cachedInputTokens === undefined || outputTokens === undefined) {
      setError(validationMessage || "Select valid models and enter non-negative whole-number token counts.");
      return;
    }

    try {
      const analysis = analyzeCatalogWorkload(
        {
          modelId,
          monthlyInputTokens: inputTokens,
          monthlyCachedInputTokens: cachedInputTokens,
          monthlyOutputTokens: outputTokens,
        },
        optimizedModelId
      );
      setResult(analysis);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to analyze this workload."
      );
    }
  }

  const inputClassName =
    "mt-2 w-full rounded-lg border border-white/10 bg-[#09090f] px-4 py-3 text-white outline-none transition focus:border-violet-400";
  const labelClassName = "block text-left text-sm font-medium text-gray-300";

  return (
    <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-left">
      <form onSubmit={handleSubmit} className="space-y-5">
        <label className={labelClassName}>
          Task category
          <select
            value={taskCategory}
            onChange={(event) => {
              setTaskCategory(event.target.value as TaskCategory);
              setResult(null);
              setError("");
            }}
            className={inputClassName}
          >
            <option value="chat">Chat</option>
            <option value="classification_extraction">Classification / extraction</option>
            <option value="summarisation">Summarisation</option>
            <option value="code_generation">Code generation</option>
            <option value="rag_qa">RAG / Q&amp;A</option>
            <option value="agentic_multi_step">Agentic / multi-step</option>
          </select>
        </label>

        <div className="grid gap-5 md:grid-cols-2">
          <label className={labelClassName}>
            Current model
            <select
              value={modelId}
              onChange={(event) => {
                setModelId(event.target.value);
                setResult(null);
                setError("");
              }}
              className={inputClassName}
              required
            >
              {pricingCatalog.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.provider} — {model.name}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClassName}>
            Optimized model
            <select
              value={optimizedModelId}
              onChange={(event) => {
                setOptimizedModelId(event.target.value);
                setResult(null);
                setError("");
              }}
              className={inputClassName}
              required
            >
              {pricingCatalog.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.provider} — {model.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <label className={labelClassName}>
            Monthly input tokens
            <input
              type="number"
              min="0"
              max={safeIntegerMaximum}
              step="1"
              inputMode="numeric"
              required
              value={monthlyInputTokens}
              onChange={(event) => {
                setMonthlyInputTokens(event.target.value);
                setResult(null);
                setError("");
              }}
              placeholder="e.g. 1000000"
              className={inputClassName}
            />
          </label>
          <label className={labelClassName}>
            Monthly cached input tokens
            <input
              type="number"
              min="0"
              max={inputTokens ?? safeIntegerMaximum}
              step="1"
              inputMode="numeric"
              required
              value={monthlyCachedInputTokens}
              onChange={(event) => {
                setMonthlyCachedInputTokens(event.target.value);
                setResult(null);
                setError("");
              }}
              placeholder="e.g. 200000"
              className={inputClassName}
            />
          </label>
          <label className={labelClassName}>
            Monthly output tokens
            <input
              type="number"
              min="0"
              max={safeIntegerMaximum}
              step="1"
              inputMode="numeric"
              required
              value={monthlyOutputTokens}
              onChange={(event) => {
                setMonthlyOutputTokens(event.target.value);
                setResult(null);
                setError("");
              }}
              placeholder="e.g. 500000"
              className={inputClassName}
            />
          </label>
        </div>

        <p className="text-left text-xs leading-5 text-gray-500">
          Enter all three token counts as non-negative whole numbers.
        </p>
        <p className="text-left text-xs leading-5 text-gray-500">
          Cached input tokens are included in total input tokens, not added on top.
        </p>
        {modelId === optimizedModelId && (
          <p role="status" className="text-left text-sm text-blue-300">
            The same model is selected for both options, so no model optimization comparison is being performed.
          </p>
        )}
        {validationMessage && (
          <p role="status" className="text-left text-sm text-amber-300">
            {validationMessage}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!isValid}
            className="rounded-lg bg-violet-600 px-6 py-3 font-medium text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:bg-violet-600/40 disabled:text-white/60"
          >
            Analyze Workload
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-5 rounded-lg border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {result && (
        <section
          aria-live="polite"
          className="mt-6 grid gap-4 border-t border-white/10 pt-6 sm:grid-cols-2"
        >
          <ResultCard label="Current monthly cost" value={currencyFormatter.format(result.currentCost)} />
          <ResultCard label="Optimized monthly cost" value={currencyFormatter.format(result.optimizedCost)} />
          <ResultCard label="Monthly savings" value={currencyFormatter.format(result.monthlySavings)} />
          <ResultCard label="Savings percentage" value={`${result.savingsPercentage.toFixed(2)}%`} />
          {result.monthlySavings < 0 && (
            <p className="sm:col-span-2 text-sm text-amber-300">
              The selected optimized model costs more than the current model.
            </p>
          )}
          {result.monthlySavings === 0 && (
            <p className="sm:col-span-2 text-sm text-gray-400">
              There are no cost savings for this workload.
            </p>
          )}
        </section>
      )}

      {(recommendations !== null ||
        !hasDocumentedTaskSupport(modelId, taskCategory)) && (
        <section
          aria-live="polite"
          className="mt-6 border-t border-white/10 pt-6"
        >
          <h3 className="text-left text-lg font-semibold text-white">
            Lowest-cost model alternatives
          </h3>
          <p className="mt-2 text-left text-sm text-gray-400">
            Cost rankings do not guarantee equivalent model quality or capability.
          </p>

          {!hasDocumentedTaskSupport(modelId, taskCategory) ? (
            <p className="mt-4 text-left text-sm text-amber-300">
              The selected current model has no documented support for this task category.
              Recommendations cannot be calculated against an unsupported baseline.
            </p>
          ) : alternativeRecommendations?.length ? (
            <div className="mt-3 space-y-3">
              {alternativeRecommendations.map((recommendation) => (
                <RecommendationRow
                  key={recommendation.modelId}
                  recommendation={recommendation}
                />
              ))}
            </div>
          ) : (
            <p className="mt-4 text-left text-sm text-gray-400">
              No eligible alternatives are available for this workload.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

function RecommendationRow({
  recommendation,
}: {
  recommendation: ModelRecommendation;
}) {
  return (
    <article className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-left">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium text-white">
            {recommendation.modelName}
          </p>
          <p className="mt-1 text-sm text-gray-400">
            {recommendation.provider}
          </p>
        </div>
        <p className="font-semibold text-violet-300">
          {currencyFormatter.format(recommendation.monthlyCost)} / month
        </p>
      </div>
      <p className="mt-3 text-sm text-gray-300">
        {recommendation.evidenceSummary}
      </p>
      <p className="mt-1 text-xs text-gray-500">
        Capability evidence verified: {recommendation.verifiedAt}
      </p>
      <a
        href={recommendation.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-block text-sm text-violet-300 underline"
      >
        View capability documentation
      </a>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-400">
        <span>
          Monthly savings: {currencyFormatter.format(recommendation.monthlySavings)}
        </span>
        <span>
          Savings: {recommendation.savingsPercentage.toFixed(2)}%
        </span>
      </div>
    </article>
  );
}

function ResultCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-sm text-gray-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-violet-300">{value}</p>
    </div>
  );
}
