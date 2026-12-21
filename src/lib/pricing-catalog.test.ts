import { describe, it, expect } from "vitest";
import {
  pricingCatalog,
  getModelById,
  getModelsByProvider,
} from "./pricing-catalog";

describe("Pricing Catalogue", () => {
  it("contains at least five models", () => {
    expect(pricingCatalog.length).toBeGreaterThanOrEqual(5);
  });

  it("has unique model IDs", () => {
    const ids = pricingCatalog.map((model) => model.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("contains no negative prices", () => {
    pricingCatalog.forEach((model) => {
      expect(model.inputPrice).toBeGreaterThanOrEqual(0);
      expect(model.outputPrice).toBeGreaterThanOrEqual(0);

      if (model.cachedInputPrice !== undefined) {
        expect(model.cachedInputPrice).toBeGreaterThanOrEqual(0);
      }

      if (model.batchInputPrice !== undefined) {
        expect(model.batchInputPrice).toBeGreaterThanOrEqual(0);
      }
      if (model.batchOutputPrice !== undefined) {
        expect(model.batchOutputPrice).toBeGreaterThanOrEqual(0);
      }
      if (model.batchCachedInputPrice !== undefined) {
        expect(model.batchCachedInputPrice).toBeGreaterThanOrEqual(0);
      }
    });
  });

  it("contains valid HTTPS source URLs", () => {
    pricingCatalog.forEach((model) => {
      const url = new URL(model.sourceUrl);
      expect(url.protocol).toBe("https:");
    });
  });

  it("finds a model by ID", () => {
    expect(getModelById("gpt-6.2-sol")?.provider).toBe("OpenAI");
  });

  it("filters models by provider", () => {
    const models = getModelsByProvider("Mistral");

    expect(models.length).toBeGreaterThan(0);
    expect(models.every((model) => model.provider === "Mistral")).toBe(true);
  });

  it("contains explicit batch prices for supported catalogue models", () => {
    const openAi = getModelById("gpt-6.2-sol");
    expect(openAi?.batchInputPrice).toBe(1);
    expect(openAi?.batchOutputPrice).toBe(5);
    expect(openAi?.batchCachedInputPrice).toBe(0.05);

    const claude = getModelById("claude-sonnet-5-5");
    expect(claude?.batchInputPrice).toBe(1);
    expect(claude?.batchOutputPrice).toBe(5);
    expect(claude?.batchCachedInputPrice).toBe(0.05);
  });

  it("leaves Gemini batch pricing unverified", () => {
    const gemini = getModelById("gemini-4-carbon");

    expect(gemini?.batchInputPrice).toBeUndefined();
    expect(gemini?.batchOutputPrice).toBeUndefined();
    expect(gemini?.batchCachedInputPrice).toBeUndefined();
  });

  it("does not assume model-specific batch pricing for Mistral", () => {
    const mistralLarge = getModelById("mistral-large-4");
    const mistralSmall = getModelById("mistral-small-4");

    expect(mistralLarge?.batchInputPrice).toBeUndefined();
    expect(mistralLarge?.batchOutputPrice).toBeUndefined();
    expect(mistralLarge?.batchCachedInputPrice).toBeUndefined();

    expect(mistralSmall?.batchInputPrice).toBeUndefined();
    expect(mistralSmall?.batchOutputPrice).toBeUndefined();
    expect(mistralSmall?.batchCachedInputPrice).toBeUndefined();
  });
});
