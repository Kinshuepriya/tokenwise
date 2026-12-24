# Model Catalogue and Pricing Tiers

## Purpose

This document describes the 17 models configured in TokenWise and their relative commercial pricing positions.

Pricing position is not a quality ranking. The application does not claim that a cheaper model is equivalent to a more expensive model.

All prices below are USD per million tokens, expressed as input/output.

## OpenAI

| Model ID | Display name | Input | Output | Pricing position |
|---|---|---:|---:|---|
| `gpt-6.2-sol` | GPT-6.2 Sol | $2.00 | $10.00 | Highest-priced configured OpenAI model |
| `gpt-6.1-terra` | GPT-6.1 Terra | $1.00 | $5.00 | Mid-priced configured model |
| `gpt-6-luna` | GPT-6 Luna | $0.10 | $0.50 | Lowest-priced configured model |

All three entries include configured cached-input and Batch rates. The catalogue uses standard short-context pricing; long-context rates are not dynamically applied.

## Anthropic

| Model ID | Display name | Input | Output | Pricing position |
|---|---|---:|---:|---|
| `claude-opus-5-6` | Claude Opus 5.6 | $4.00 | $20.00 | Highest-priced configured Anthropic model |
| `claude-sonnet-5-6` | Claude Sonnet 5.6 | $2.00 | $10.00 | Mid-priced configured model |
| `claude-haiku-5-5` | Claude Haiku 5.5 | $0.10 | $0.50 | Lowest-priced configured model |

All three entries include configured cached-input and Batch rates. Haiku prices represent prompts up to 100K input tokens. Higher prompt tiers are not dynamically modeled. Cache-write charges are excluded.

## Google

| Model ID | Display name | Input | Output | Pricing position |
|---|---|---:|---:|---|
| `gemini-4-carbon` | Gemini 4 Carbon | $4.00 | $20.00 | Highest-priced configured Google model |
| `gemini-4-neon` | Gemini 4 Neon | $3.00 | $15.00 | Mid-priced configured model |
| `gemini-helium` | Gemini Helium | $1.50 | $7.50 | Lowest-priced configured model |

Carbon and Helium use configured Standard AI Studio rates. Neon uses Vertex AI global endpoint rates and has documented availability restrictions. Google cached-input values are implicit cache-hit rates; explicit context caching is not modeled.

## Mistral

| Model ID | Display name | Input | Output | Pricing position |
|---|---|---:|---:|---|
| `mistral-large` | Mistral Large 4 | $0.70 | $2.10 | Highest-priced configured Mistral model |
| `mistral-small-2603` | Mistral Small 4 | $0.15 | $0.60 | Mid-priced configured model |
| `ministral-3b-2512` | Ministral 3 (3B) | $0.10 | $0.10 | Lowest-priced configured model |

Mistral Large 4 has a configured cached-input rate. No Batch discount is inferred because the referenced model profiles do not provide a corresponding Batch price.

## DeepSeek

| Model ID | Display name | Input | Output | Pricing position |
|---|---|---:|---:|---|
| `deepseek-v4-pro` | DeepSeek V4 Pro | $1.32 | $3.96 | Higher-priced configured model |
| `deepseek-flash` | DeepSeek Flash | $0.30 | $1.20 | Lower-priced configured model |

The official API catalogue currently provides only these two active priced model IDs in this project. The application intentionally does not invent a third model or count retired aliases. Configured rates use peak-period prices; off-peak prices are not dynamically calculated.

## Groq-hosted models

Groq is represented as a hosted inference provider. These entries are not presented as native API pricing from the underlying model developers.

| Model ID | Display name | Input | Output | Pricing position |
|---|---|---:|---:|---|
| `openai/gpt-oss-120b` | GPT OSS 120B (Groq) | $0.33 | $0.71 | Higher-priced configured Groq model |
| `qwen/qwen3.8-27b` | Qwen 3.8 27B (Groq) | $0.80 | $4.00 | Highest-priced configured Groq model |
| `openai/gpt-oss-20b` | GPT OSS 20B (Groq) | $0.17 | $0.36 | Lowest-priced configured Groq model |

Qwen 3.8 27B is listed as Preview by Groq. Cached-input rates are configured only where the source explicitly publishes them.

## Catalogue coverage

- Providers: 6
- Configured models: 17
- OpenAI: 3
- Anthropic: 3
- Google: 3
- Mistral: 3
- DeepSeek: 2
- Groq: 3

The assignment target of 18 models is not fully met because the configured DeepSeek API source lists only two active priced model IDs. No unsupported third model is fabricated.

## Capability evidence

The capability registry currently contains six model profiles:

- GPT-6.2 Sol
- Claude Sonnet 5.6
- Gemini 4 Carbon
- Gemini 4 Neon
- Mistral Large 4
- Mistral Small 4

Only documented task categories are recorded. Models absent from this registry are not automatically considered incapable; they simply lack a registered evidence profile.

The registry records task-support evidence, not independently measured quality, latency, or benchmark performance.

## Pricing source of truth

See [PRICING_SOURCES.md](PRICING_SOURCES.md) for source URLs, verification dates, caching assumptions, Batch pricing and provider-specific limitations.
