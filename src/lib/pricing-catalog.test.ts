import { describe, it, expect } from "vitest";
import {
  pricingCatalog,
  getModelById,
  getModelsByProvider,
} from "./pricing-catalog";

describe("Pricing Catalogue", () => {
  it("contains 17 models across the six required providers", () => {
    expect(pricingCatalog).toHaveLength(17);
    expect(new Set(pricingCatalog.map((model) => model.provider))).toEqual(
      new Set(["OpenAI", "Anthropic", "Google", "Mistral", "DeepSeek", "Groq"])
    );

    expect(
      Object.fromEntries(
        ["OpenAI", "Anthropic", "Google", "Mistral", "DeepSeek", "Groq"].map(
          (provider) => [
            provider,
            getModelsByProvider(provider).length,
          ]
        )
      )
    ).toEqual({
      OpenAI: 3,
      Anthropic: 3,
      Google: 3,
      Mistral: 3,
      DeepSeek: 2,
      Groq: 3,
    });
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
      expect(model.pricingNotes.trim()).not.toBe("");
      expect(model.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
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

    const claude = getModelById("claude-sonnet-5-6");
    expect(claude?.batchInputPrice).toBe(1);
    expect(claude?.batchOutputPrice).toBe(5);
    expect(claude?.batchCachedInputPrice).toBe(0.05);
  });

  it("keeps DeepSeek to its two currently priced API models", () => {
    expect(getModelsByProvider("DeepSeek").map((model) => model.id)).toEqual([
      "deepseek-flash",
      "deepseek-v4-pro",
    ]);
    expect(getModelById("deepseek-v4-flash")).toBeUndefined();
    expect(getModelById("deepseek-v4-flash-vision-exp")).toBeUndefined();
  });

  it("uses Google's published implicit cache-hit rates", () => {
    expect(getModelById("gemini-4-carbon")?.cachedInputPrice).toBe(0.20);
    expect(getModelById("gemini-4-neon")?.inputPrice).toBe(3);
    expect(getModelById("gemini-4-neon")?.outputPrice).toBe(15);
    expect(getModelById("gemini-4-neon")?.cachedInputPrice).toBe(0.15);
    expect(getModelById("gemini-helium")?.cachedInputPrice).toBe(0.075);

    for (const id of ["gemini-4-carbon", "gemini-4-neon", "gemini-helium"]) {
      expect(getModelById(id)?.pricingNotes).toContain("implicit cache-hit rate");
      expect(getModelById(id)?.pricingNotes).toContain(
        "explicit context caching is not supported"
      );
    }
  });

  it("keeps the Google provider at three models after replacing Hydrogen", () => {
    expect(getModelsByProvider("Google").map((model) => model.id)).toEqual([
      "gemini-4-carbon",
      "gemini-4-neon",
      "gemini-helium",
    ]);
    expect(getModelById("gemini-4-hydrogen")).toBeUndefined();
  });

  it("does not assume unsupported batch prices", () => {
    for (const id of ["mistral-small-2603", "ministral-3b-2512"]) {
      const model = getModelById(id);
      expect(model?.batchInputPrice).toBeUndefined();
      expect(model?.batchOutputPrice).toBeUndefined();
      expect(model?.batchCachedInputPrice).toBeUndefined();
    }
  });
});
