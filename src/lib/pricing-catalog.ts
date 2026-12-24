
import type { CostPricing } from "./cost-engine";

export interface ModelPricing extends CostPricing {
  id: string;
  provider: string;
  cachedInputPrice?: number;
  pricingNotes: string;
  currency: "USD";
  unit: "per_million_tokens";
  pricingTier: "standard";
  sourceUrl: string;
  verifiedAt: string;
}

export const PRICING_VERIFIED_AT = "2026-12-23";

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
    pricingNotes:
      "Standard short-context rates (up to 272K input tokens); long-context rates apply above that threshold. Batch and cached rates are published by OpenAI.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://developers.openai.com/api/docs/pricing.md",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "gpt-6.1-terra",
    provider: "OpenAI",
    name: "GPT-6.1 Terra",
    inputPrice: 1.00,
    outputPrice: 5.00,
    cachedInputPrice: 0.05,
    batchInputPrice: 0.50,
    batchOutputPrice: 2.50,
    batchCachedInputPrice: 0.025,
    pricingNotes:
      "Standard short-context rates (up to 272K input tokens); long-context rates apply above that threshold. Batch and cached rates are published by OpenAI.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://developers.openai.com/api/docs/pricing.md",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "gpt-6-luna",
    provider: "OpenAI",
    name: "GPT-6 Luna",
    inputPrice: 0.10,
    outputPrice: 0.50,
    cachedInputPrice: 0.01,
    batchInputPrice: 0.05,
    batchOutputPrice: 0.25,
    batchCachedInputPrice: 0.005,
    pricingNotes:
      "Standard short-context rates (up to 272K input tokens); long-context rates apply above that threshold. Batch and cached rates are published by OpenAI.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://developers.openai.com/api/docs/pricing.md",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "claude-opus-5-6",
    provider: "Anthropic",
    name: "Claude Opus 5.6",
    inputPrice: 4.00,
    outputPrice: 20.00,
    cachedInputPrice: 0.20,
    batchInputPrice: 2.00,
    batchOutputPrice: 10.00,
    batchCachedInputPrice: 0.10,
    pricingNotes:
      "Base rates; cache-hit input and Batch rates are explicitly listed by Anthropic. Prompt-cache writes are billed separately and are not modeled.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing.md",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "claude-sonnet-5-6",
    provider: "Anthropic",
    name: "Claude Sonnet 5.6",
    inputPrice: 2.00,
    outputPrice: 10.00,
    cachedInputPrice: 0.10,
    batchInputPrice: 1.00,
    batchOutputPrice: 5.00,
    batchCachedInputPrice: 0.05,
    pricingNotes:
      "Base rates; cache-hit input and Batch rates are explicitly listed by Anthropic. Prompt-cache writes are billed separately and are not modeled.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing.md",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "claude-haiku-5-5",
    provider: "Anthropic",
    name: "Claude Haiku 5.5",
    inputPrice: 0.10,
    outputPrice: 0.50,
    cachedInputPrice: 0.01,
    batchInputPrice: 0.05,
    batchOutputPrice: 0.25,
    batchCachedInputPrice: 0.005,
    pricingNotes:
      "Rates shown are for prompts up to 100K input tokens. Above 100K, Anthropic lists input/output at $0.50/$2.50 per MTok and separate cache/Batch tiers; this static catalog does not apply those tiers automatically. Prompt-cache writes are not modeled.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing.md",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "gemini-4-carbon",
    provider: "Google",
    name: "Gemini 4 Carbon",
    inputPrice: 4.00,
    outputPrice: 20.00,
    cachedInputPrice: 0.20,
    pricingNotes:
      "Standard AI Studio rates. The $0.20 cached-input price is Google's implicit cache-hit rate; explicit context caching is not supported. Pricing also varies by context length and service tier, which this static catalog does not infer per request.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://aistudio.google.com/docs/pricing.md",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "gemini-4-neon",
    provider: "Google",
    name: "Gemini 4 Neon",
    inputPrice: 3.00,
    outputPrice: 15.00,
    cachedInputPrice: 0.15,
    pricingNotes:
      "Google Cloud Vertex AI global endpoint standard rates. The $0.15 cached-input value is the implicit cache-hit rate; explicit context caching is not supported. Availability is limited to verified enterprise customers in select regions, and pricing depends on service, endpoint region, and pricing conditions; non-global rates differ. See the official model profile: https://docs.cloud.google.com/gemini/platform/models/gemini/4-neon.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://cloud.google.com/vertex-ai/generative-ai/pricing",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "gemini-helium",
    provider: "Google",
    name: "Gemini Helium",
    inputPrice: 1.50,
    outputPrice: 7.50,
    cachedInputPrice: 0.075,
    pricingNotes:
      "Standard AI Studio rates. The $0.075 cached-input price is Google's implicit cache-hit rate; explicit context caching is not supported. Pricing also varies by context length and service tier, which this static catalog does not infer per request.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://aistudio.google.com/docs/pricing.md",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "mistral-large",
    provider: "Mistral",
    name: "Mistral Large 4",
    inputPrice: 0.70,
    outputPrice: 2.10,
    cachedInputPrice: 0.07,
    pricingNotes:
      "Model profile lists standard input, cached input, and output rates. Batching is supported, but no batch rate is provided on the profile and is not assumed.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://docs.mistral.ai/models/mistral-large-4-0.md",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "mistral-small-2603",
    provider: "Mistral",
    name: "Mistral Small 4",
    inputPrice: 0.15,
    outputPrice: 0.60,
    pricingNotes:
      "Model profile lists standard input and output rates. Batching is supported, but no batch rate is provided on the profile and is not assumed.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://docs.mistral.ai/models/mistral-small-4-0-26-03.md",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "ministral-3b-2512",
    provider: "Mistral",
    name: "Ministral 3 (3B)",
    inputPrice: 0.10,
    outputPrice: 0.10,
    pricingNotes:
      "Model profile lists standard input and output rates. Batching is supported, but no batch rate is provided on the profile and is not assumed.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://docs.mistral.ai/models/ministral-3-3b-25-12",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "deepseek-flash",
    provider: "DeepSeek",
    name: "DeepSeek Flash",
    inputPrice: 0.30,
    outputPrice: 1.20,
    cachedInputPrice: 0.006,
    pricingNotes:
      "Static estimate uses the official peak-period cache-miss rates and peak cache-hit rate. Off-peak rates are half; peak periods vary by UTC time, weekday, and Chinese public holidays. The catalog cannot calculate time-dependent billing. Retired aliases are not separate models.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing.md",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "deepseek-v4-pro",
    provider: "DeepSeek",
    name: "DeepSeek V4 Pro",
    inputPrice: 1.32,
    outputPrice: 3.96,
    cachedInputPrice: 0.044,
    pricingNotes:
      "Static estimate uses the official peak-period cache-miss rates and peak cache-hit rate. Off-peak rates are half; peak periods vary by UTC time, weekday, and Chinese public holidays. The catalog cannot calculate time-dependent billing. Retired aliases are not separate models.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing.md",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "openai/gpt-oss-120b",
    provider: "Groq",
    name: "GPT OSS 120B (Groq)",
    inputPrice: 0.33,
    outputPrice: 0.71,
    cachedInputPrice: 0.17,
    pricingNotes:
      "Groq hosted inference rates. Cached input is included only where listed by Groq; no batch rate is published for this model in the source.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://console.groq.com/docs/models.md",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "openai/gpt-oss-20b",
    provider: "Groq",
    name: "GPT OSS 20B (Groq)",
    inputPrice: 0.17,
    outputPrice: 0.36,
    cachedInputPrice: 0.09,
    pricingNotes:
      "Groq hosted inference rates. Cached input is included only where listed by Groq; no batch rate is published for this model in the source.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://console.groq.com/docs/models.md",
    verifiedAt: PRICING_VERIFIED_AT,
  },
  {
    id: "qwen/qwen3.8-27b",
    provider: "Groq",
    name: "Qwen 3.8 27B (Groq)",
    inputPrice: 0.80,
    outputPrice: 4.00,
    pricingNotes:
      "Groq hosted inference rates. Groq lists this model as Preview; it is an active hosted model, not a native Qwen API price. No cached or batch rate is assumed.",
    currency: "USD",
    unit: "per_million_tokens",
    pricingTier: "standard",
    sourceUrl: "https://console.groq.com/docs/model/qwen/qwen3.8-27b.md",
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
