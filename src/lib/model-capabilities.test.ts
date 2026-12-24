import { describe, expect, it } from "vitest";
import { pricingCatalog } from "./pricing-catalog";
import {
  capabilityRegistry,
  getCapabilityProfile,
  hasDocumentedTaskSupport,
} from "./model-capabilities";

describe("model capability registry", () => {
  it("contains unique model IDs", () => {
    const ids = capabilityRegistry.map((profile) => profile.modelId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("references models that exist in the pricing catalog", () => {
    for (const profile of capabilityRegistry) {
      expect(
        pricingCatalog.some((model) => model.id === profile.modelId),
      ).toBe(true);
    }
  });

  it("does not reintroduce the retired Hydrogen model", () => {
    expect(pricingCatalog.some((model) => model.id === "gemini-4-hydrogen")).toBe(false);
    expect(getCapabilityProfile("gemini-4-hydrogen")).toBeUndefined();
  });

  it("contains valid evidence for every documented capability", () => {
    for (const profile of capabilityRegistry) {
      for (const capability of profile.capabilities) {
        expect(capability.evidenceSummary.trim().length).toBeGreaterThan(0);
        expect(capability.sourceUrl).toMatch(/^https:\/\//);
      }
    }
  });

  it("marks complexity as not evaluated", () => {
    for (const profile of capabilityRegistry) {
      expect(profile.complexityEvaluation).toBe("not_evaluated");
    }
  });

  it("returns a model capability profile by ID", () => {
    expect(getCapabilityProfile("mistral-large")).toBeDefined();
    expect(getCapabilityProfile("unknown-model")).toBeUndefined();
  });

  it("identifies documented task support", () => {
    expect(hasDocumentedTaskSupport("mistral-large", "code_generation")).toBe(true);
    expect(hasDocumentedTaskSupport("mistral-large", "agentic_multi_step")).toBe(true);
  });

  it("recognizes Neon coding and agentic workflow support", () => {
    const neon = getCapabilityProfile("gemini-4-neon");

    expect(neon).toMatchObject({
      modelId: "gemini-4-neon",
      complexityEvaluation: "not_evaluated",
      verifiedAt: "2026-12-23",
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
    });
    expect(hasDocumentedTaskSupport("gemini-4-neon", "code_generation")).toBe(true);
    expect(hasDocumentedTaskSupport("gemini-4-neon", "agentic_multi_step")).toBe(true);
  });

  it("does not claim undocumented tasks are unsupported", () => {
    expect(hasDocumentedTaskSupport("gpt-6.2-sol", "classification_extraction")).toBe(false);
  });
});