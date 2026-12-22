
import type { CostPricing } from "./cost-engine";

export interface ModelPricing extends CostPricing {
  id: string;
  provider: string;
  cachedInputPrice?: number;
  currency: "USD";
  unit: "per_million_tokens";
  pricingTier: "standard";
  sourceUrl: string;
  verifiedAt: string;
}

export const PRICING_VERIFIED_AT = "2026-12-19";

export const pricingCatalog: ModelPricing[] = [
  {
    id: "gpt-6.2-sol",
    provider: "OpenAI",
    name: "GPT-6.2 Sol",
    inputPrice: 2.00,
    outputPrice: 10.00,
    cachedInputPrice: 0.10,
    batchInputPrice: 1.00,
    batchOutputPrice: 5.00,
    batchCachedInputPrice: 0.05,
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "claude-sonnet-5-5",
    provider: "Anthropic",
    name: "Claude Sonnet 5.5",
    inputPrice: 2.00,
    outputPrice: 10.00,
    cachedInputPrice: 0.10,
    batchInputPrice: 1.00,
    batchOutputPrice: 5.00,
    batchCachedInputPrice: 0.05,
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "gemini-4-carbon",
    provider: "Google",
    name: "Gemini 4 Carbon",
    inputPrice: 4.00,
    outputPrice: 20.00,
    cachedInputPrice: 0.20,
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://aistudio.google.com/docs/pricing",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "mistral-large-4",
    provider: "Mistral",
    name: "Mistral Large 4",
    inputPrice: 0.70,
    outputPrice: 2.10,
    cachedInputPrice: 0.07,
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "mistral-small-4",
    provider: "Mistral",
    name: "Mistral Small 4",
    inputPrice: 0.15,
    outputPrice: 0.60,
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    verifiedAt: PRICING_VERIFIED_AT,
  },
];

export function getModelById(id: string) {
  return pricingCatalog.find((model) => model.id === id);
}

export function getModelsByProvider(provider: string) {
  return pricingCatalog.filter(
    (model) =>
      model.provider.toLowerCase() === provider.toLowerCase()
  );
}
