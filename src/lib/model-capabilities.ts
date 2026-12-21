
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
        task: "coding",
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
    modelId: "claude-sonnet-5-5",
    capabilities: [
      {
        task: "coding",
        evidenceSummary:
          "Official documentation identifies well-scoped coding and agentic workloads.",
        sourceUrl:
          "https://platform.claude.com/docs/en/models/sonnet-5-5/overview",
      },
    ],
    complexityEvaluation: "not_evaluated",
    verifiedAt: "2026-12-21",
  },
  {
    modelId: "gemini-4-carbon",
    capabilities: [
      {
        task: "coding",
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
    modelId: "mistral-large-4",
    capabilities: [
      {
        task: "coding",
        evidenceSummary:
          "Official documentation describes the model as capable of agentic coding.",
        sourceUrl:
          "https://docs.mistral.ai/models/mistral-large-4-0",
      },
      {
        task: "reasoning",
        evidenceSummary:
          "Official documentation identifies it as a hybrid instruct-and-reasoning model.",
        sourceUrl:
          "https://docs.mistral.ai/models/mistral-large-4-0",
      },
    ],
    complexityEvaluation: "not_evaluated",
    verifiedAt: "2026-12-21",
  },
  {
    modelId: "mistral-small-4",
    capabilities: [
      {
        task: "coding",
        evidenceSummary:
          "Official documentation identifies coding as a supported capability.",
        sourceUrl:
          "https://mistral.ai/news/mistral-small-4/",
      },
      {
        task: "reasoning",
        evidenceSummary:
          "Official documentation describes complex reasoning support.",
        sourceUrl:
          "https://mistral.ai/news/mistral-small-4/",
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
