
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
});
