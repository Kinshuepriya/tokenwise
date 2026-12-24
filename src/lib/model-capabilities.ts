
import type { TaskCategory } from "./workload-types";

export interface TaskCapabilityEvidence {
  task: TaskCategory;
  evidenceSummary: string;
  sourceUrl: string;
}

export interface ModelCapabilityProfile {
  modelId: string;
  capabilities: TaskCapabilityEvidence[];
  complexityEvaluation: "not_evaluated";
  verifiedAt: string;
}

export const capabilityRegistry: ModelCapabilityProfile[] = [
  {
    modelId: "gpt-6.2-sol",
    capabilities: [
      {
        task: "code_generation",
        evidenceSummary:
          "Official documentation describes coding and agentic workflows.",
        sourceUrl:
          "https://developers.openai.com/api/docs/models/gpt-6.2-sol",
      },
    ],
    complexityEvaluation: "not_evaluated",
    verifiedAt: "2026-12-21",
  },
  {
    modelId: "claude-sonnet-5-6",
    capabilities: [
      {
        task: "code_generation",
        evidenceSummary:
          "Official documentation identifies well-scoped coding workloads.",
        sourceUrl:
          "https://platform.claude.com/docs/en/models/sonnet-5-6/overview",
      },
      {
        task: "agentic_multi_step",
        evidenceSummary:
          "Official documentation identifies well-scoped coding and agentic workloads.",
        sourceUrl:
          "https://platform.claude.com/docs/en/models/sonnet-5-6/overview",
      },
    ],
    complexityEvaluation: "not_evaluated",
    verifiedAt: "2026-12-21",
  },
  {
    modelId: "gemini-4-carbon",
    capabilities: [
      {
        task: "code_generation",
        evidenceSummary:
          "Google describes complex work across domains including coding.",
        sourceUrl:
          "https://docs.cloud.google.com/gemini/platform/models/gemini/4-carbon",
      },
    ],
    complexityEvaluation: "not_evaluated",
    verifiedAt: "2026-12-21",
  },
  {
    modelId: "gemini-4-neon",
    capabilities: [
      {
        task: "code_generation",
        evidenceSummary: "Google describes Neon as delivering high-performance coding.",
        sourceUrl:
          "https://docs.cloud.google.com/gemini/platform/models/gemini/4-neon",
      },
      {
        task: "agentic_multi_step",
        evidenceSummary:
          "Google describes Neon as supporting multi-step reasoning and agentic enterprise workflows.",
        sourceUrl:
          "https://docs.cloud.google.com/gemini/platform/models/gemini/4-neon",
      },
    ],
    complexityEvaluation: "not_evaluated",
    verifiedAt: "2026-12-23",
  },
  {
    modelId: "mistral-large",
    capabilities: [
      {
        task: "code_generation",
        evidenceSummary:
          "Official documentation describes the model as capable of coding.",
        sourceUrl:
          "https://docs.mistral.ai/models/mistral-large-4-0",
      },
      {
        task: "agentic_multi_step",
        evidenceSummary:
          "Official documentation describes the model as capable of agentic coding.",
        sourceUrl:
          "https://docs.mistral.ai/models/mistral-large-4-0",
      },
    ],
    complexityEvaluation: "not_evaluated",
    verifiedAt: "2026-12-21",
  },
  {
    modelId: "mistral-small-2603",
    capabilities: [
      {
        task: "code_generation",
        evidenceSummary:
          "Official documentation identifies coding as a supported capability.",
        sourceUrl:
          "https://docs.mistral.ai/models/mistral-small-4-0-26-03",
      },
    ],
    complexityEvaluation: "not_evaluated",
    verifiedAt: "2026-12-21",
  },
];

export function getCapabilityProfile(modelId: string) {
  return capabilityRegistry.find(
    (profile) => profile.modelId === modelId,
  );
}

export function hasDocumentedTaskSupport(
  modelId: string,
  task: TaskCategory,
): boolean {
  const profile = getCapabilityProfile(modelId);

  return profile?.capabilities.some(
    (capability) => capability.task === task,
  ) ?? false;
}
