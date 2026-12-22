
"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  IntakeExtractionSchema,
  type IntakeExtraction,
} from "@/lib/intake-schema";
import type { WorkloadLine } from "@/lib/workload-types";

type ExtractedWorkload = Omit<
  WorkloadLine,
  | "id"
  | "modelId"
  | "cachedInputPercentage"
  | "batchEligiblePercentage"
>;

interface WorkloadIntakeProps {
  onAddWorkload: (workload: ExtractedWorkload) => void;
}

const inputClass =
  "w-full rounded-lg border border-white/10 bg-[#09090f] px-4 py-3 text-white outline-none transition focus:border-violet-400";

export default function WorkloadIntake({
  onAddWorkload,
}: WorkloadIntakeProps) {
  const [description, setDescription] = useState("");
  const [data, setData] = useState<IntakeExtraction | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleExtract(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setData(null);

    const trimmedDescription = description.trim();

    if (
      trimmedDescription.length < 10 ||
      trimmedDescription.length > 5000
    ) {
      setError("Description must contain between 10 and 5000 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ description: trimmedDescription }),
      });

      const payload: unknown = await response.json();

      if (
        typeof payload !== "object" ||
        payload === null ||
        !("success" in payload) ||
        payload.success !== true ||
        !("data" in payload)
      ) {
        const message =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Unable to extract workload information.";

        throw new Error(message);
      }

      if (!response.ok) {
        throw new Error("The workload extraction request failed.");
      }

      const parsed = IntakeExtractionSchema.safeParse(payload.data);

      if (!parsed.success) {
        throw new Error("AI returned invalid workload information.");
      }

      setData(parsed.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  function updateField<K extends keyof IntakeExtraction>(
    field: K,
    value: IntakeExtraction[K],
  ) {
    setData((previous) =>
      previous ? { ...previous, [field]: value } : previous,
    );

    setError("");
    setSuccess("");
  }

  function handleAddWorkload() {
    if (!data) return;

    if (
      data.name === null ||
      !data.name.trim() ||
      data.taskCategory === null ||
      data.complexity === null ||
      data.monthlyRequests === null ||
      data.averageInputTokens === null ||
      data.averageOutputTokens === null
    ) {
      setError("Complete all six fields before adding this workload.");
      return;
    }

    onAddWorkload({
      name: data.name.trim(),
      taskCategory: data.taskCategory,
      qualityRequirement: "good_enough",
      complexity: data.complexity,
      monthlyRequests: data.monthlyRequests,
      averageInputTokens: data.averageInputTokens,
      averageOutputTokens: data.averageOutputTokens,
    });

    setData(null);
    setDescription("");
    setError("");
    setSuccess("Workload added to your portfolio.");
  }

  return (
    <section className="mb-8 rounded-xl border border-violet-400/20 bg-violet-400/[0.04] p-4 sm:p-6">
      <div className="mb-5">
        <h3 className="text-xl font-semibold text-white">
          AI-Powered Workload Intake
        </h3>

        <p className="mt-2 text-sm text-gray-400">
          Describe your AI application in plain English. Gemini will extract
          workload details for you to review.
        </p>
      </div>

      <form onSubmit={handleExtract} className="space-y-4">
        <label
          htmlFor="workload-description"
          className="block text-sm font-medium text-gray-300"
        >
          Describe your AI workload
        </label>

        <textarea
          id="workload-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className={`${inputClass} min-h-32 resize-y`}
          placeholder="Example: We run a customer support classification system that processes 50,000 requests every month. Each request uses approximately 1,200 input tokens and generates 150 output tokens. The task is low complexity."
          minLength={10}
          maxLength={5000}
          required
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-gray-500">
            {description.length}/5000 characters
          </p>

          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-violet-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Extracting..." : "Extract with Gemini"}
          </button>
        </div>
      </form>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-green-400/20 bg-green-400/10 px-4 py-3 text-sm text-green-300"
        >
          {success}
        </p>
      )}

      {data && (
        <div className="mt-6 border-t border-white/10 pt-5">
          <h4 className="mb-2 font-semibold text-white">
            Review extracted information
          </h4>

          <p className="mb-5 text-sm text-gray-400">
            Check and correct the extracted values. Missing information must
            be filled in manually.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Workload name">
              <input
                className={inputClass}
                value={data.name ?? ""}
                onChange={(event) =>
                  updateField("name", event.target.value || null)
                }
                maxLength={100}
                placeholder="Workload name"
              />
            </Field>

            <Field label="Task category">
              <select
                className={inputClass}
                value={data.taskCategory ?? ""}
                onChange={(event) =>
                  updateField(
                    "taskCategory",
                    (event.target.value ||
                      null) as IntakeExtraction["taskCategory"],
                  )
                }
              >
                <option value="">Select category</option>
                <option value="chat">Chat</option>
                <option value="classification_extraction">Classification / extraction</option>
                <option value="summarisation">Summarisation</option>
                <option value="code_generation">Code generation</option>
                <option value="rag_qa">RAG / Q&amp;A</option>
                <option value="agentic_multi_step">Agentic / multi-step</option>
              </select>
            </Field>

            <Field label="Task complexity">
              <select
                className={inputClass}
                value={data.complexity ?? ""}
                onChange={(event) =>
                  updateField(
                    "complexity",
                    (event.target.value ||
                      null) as IntakeExtraction["complexity"],
                  )
                }
              >
                <option value="">Select complexity</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </Field>

            <NumberField
              label="Monthly requests"
              value={data.monthlyRequests}
              onChange={(value) => updateField("monthlyRequests", value)}
            />

            <NumberField
              label="Average input tokens per request"
              value={data.averageInputTokens}
              onChange={(value) => updateField("averageInputTokens", value)}
            />

            <NumberField
              label="Average output tokens per request"
              value={data.averageOutputTokens}
              onChange={(value) => updateField("averageOutputTokens", value)}
            />
          </div>

          <button
            type="button"
            onClick={handleAddWorkload}
            className="mt-5 rounded-lg border border-violet-400/40 px-5 py-3 text-sm font-medium text-violet-300 transition hover:bg-violet-400/10"
          >
            + Add to portfolio
          </button>
        </div>
      )}
    </section>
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
    <label className="block space-y-2 text-sm text-gray-300">
      <span>{label}</span>
      {children}
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <Field label={label}>
      <input
        type="number"
        min={0}
        step={1}
        className={inputClass}
        value={value ?? ""}
        onChange={(event) => {
          const raw = event.target.value;

          if (raw === "") {
            onChange(null);
            return;
          }

          const parsed = Number(raw);

          onChange(
            Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null,
          );
        }}
        placeholder="Enter a non-negative whole number"
      />
    </Field>
  );
}
