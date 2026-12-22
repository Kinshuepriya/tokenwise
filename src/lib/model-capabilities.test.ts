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
    expect(getCapabilityProfile("mistral-large-4")).toBeDefined();
    expect(getCapabilityProfile("unknown-model")).toBeUndefined();
  });

  it("identifies documented task support", () => {
    expect(hasDocumentedTaskSupport("mistral-large-4", "code_generation")).toBe(true);
    expect(hasDocumentedTaskSupport("mistral-large-4", "agentic_multi_step")).toBe(true);
  });

  it("does not claim undocumented tasks are unsupported", () => {
    expect(hasDocumentedTaskSupport("gpt-6.2-sol", "classification_extraction")).toBe(false);
  });
});