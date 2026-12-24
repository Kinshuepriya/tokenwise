# Pricing catalogue sources

Catalog rates are in USD per million tokens and were checked against provider documentation on 2026-12-23. Each catalog entry contains its own source URL, verification date, and pricing notes. Rates are provider list prices, not quotes or a guarantee of charges; verify current pricing and request-specific billing conditions before purchasing.

## Selected models and encoded rates

| Provider | API model ID | Input / output | Cached input | Batch input / output | Official source and modeling notes |
|---|---|---:|---:|---:|---|
| OpenAI | `gpt-6.2-sol` | $2 / $10 | $0.10 | $1 / $5 | [Official pricing](https://developers.openai.com/api/docs/pricing.md). Standard short-context rates; long-context tier applies above 272K input tokens. |
| OpenAI | `gpt-6.1-terra` | $1 / $5 | $0.05 | $0.50 / $2.50 | [Official pricing](https://developers.openai.com/api/docs/pricing.md). Standard short-context rates; long-context tier applies above 272K input tokens. |
| OpenAI | `gpt-6-luna` | $0.10 / $0.50 | $0.01 | $0.05 / $0.25 | [Official pricing](https://developers.openai.com/api/docs/pricing.md). Standard short-context rates; long-context tier applies above 272K input tokens. |
| Anthropic | `claude-opus-5-6` | $4 / $20 | $0.20 | $2 / $10 | [Official pricing](https://platform.claude.com/docs/en/about-claude/pricing.md). Cache-hit and Batch rates are explicit; cache-write charges are not modeled. |
| Anthropic | `claude-sonnet-5-6` | $2 / $10 | $0.10 | $1 / $5 | [Official pricing](https://platform.claude.com/docs/en/about-claude/pricing.md). Cache-hit and Batch rates are explicit; cache-write charges are not modeled. |
| Anthropic | `claude-haiku-5-5` | $0.10 / $0.50 | $0.01 | $0.05 / $0.25 | [Official pricing](https://platform.claude.com/docs/en/about-claude/pricing.md). Encoded values apply up to 100K input tokens. Above 100K, input/output are $0.50 / $2.50 and cache/Batch tiers also change. The static estimator does not switch tiers automatically. |
| Google | `gemini-4-carbon` | $4 / $20 | $0.20 | — | [AI Studio pricing](https://aistudio.google.com/docs/pricing). The cached-input value is Google's implicit cache-hit rate; explicit context caching is not supported. Context-length and service-tier pricing conditions cannot be selected dynamically by this static catalog. |
| Google | `gemini-4-neon` | $3.00 / $15.00 | $0.15 | — | [Official Vertex AI pricing](https://cloud.google.com/vertex-ai/generative-ai/pricing) and [Gemini Neon model profile](https://docs.cloud.google.com/gemini/platform/models/gemini/4-neon). These are global endpoint rates; the cached-input value is the implicit cache-hit rate, and explicit context caching is not supported. Availability is restricted to verified enterprise customers in select regions. Regional endpoints, service, and applicable pricing conditions can change rates; non-global rates differ. Batch pricing is not listed. |
| Google | `gemini-helium` | $1.50 / $7.50 | $0.075 | — | [AI Studio pricing](https://aistudio.google.com/docs/pricing). The cached-input value is Google's implicit cache-hit rate; explicit context caching is not supported. Context-length and service-tier pricing conditions cannot be selected dynamically by this static catalog. |
| Mistral | `mistral-large` | $0.70 / $2.10 | $0.07 | — | [Mistral Large 4 profile](https://docs.mistral.ai/models/mistral-large-4-0.md). Batching is supported, but a batch price was not listed on the profile and is not inferred. |
| Mistral | `mistral-small-2603` | $0.15 / $0.60 | — | — | [Mistral Small 4 profile](https://docs.mistral.ai/models/mistral-small-4-0-26-03.md). Batching is supported, but a batch price was not listed on the profile and is not inferred. |
| Mistral | `ministral-3b-2512` | $0.10 / $0.10 | — | — | [Ministral 3 (3B) profile](https://docs.mistral.ai/models/ministral-3-3b-25-12). Selected as the smallest size in the active Ministral 3 family. Batching is supported, but no batch price is listed on the profile. |
| DeepSeek | `deepseek-flash` | $0.30 / $1.20 | $0.006 | — | [Official API pricing](https://api-docs.deepseek.com/quick_start/pricing.md). Encoded static estimate uses peak-period rates; off-peak rates are half. Actual rate depends on UTC time, weekday, and Chinese public holidays. |
| DeepSeek | `deepseek-v4-pro` | $1.32 / $3.96 | $0.044 | — | [Official API pricing](https://api-docs.deepseek.com/quick_start/pricing.md). Encoded static estimate uses peak-period rates; off-peak rates are half. Actual rate depends on UTC time, weekday, and Chinese public holidays. |
| Groq | `openai/gpt-oss-120b` | $0.33 / $0.71 | $0.17 | — | [Groq supported models and pricing](https://console.groq.com/docs/models.md). Groq-hosted inference; no batch price is listed. |
| Groq | `openai/gpt-oss-20b` | $0.17 / $0.36 | $0.09 | — | [Groq supported models and pricing](https://console.groq.com/docs/models.md). Groq-hosted inference; no batch price is listed. |
| Groq | `qwen/qwen3.8-27b` | $0.80 / $4.00 | — | — | [Groq Qwen model profile](https://console.groq.com/docs/model/qwen/qwen3.8-27b.md). This is Groq-hosted Qwen pricing (listed as Preview), not a native Qwen API price. No cached or batch rate is inferred. |

## Provider coverage and DeepSeek exception

The catalog covers OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq: three models for each provider except DeepSeek, which has two. DeepSeek's official API pricing page currently lists only `deepseek-flash` and `deepseek-v4-pro` as active priced model IDs. Retired DeepSeek aliases are excluded and are not counted as separate models. No third-party-hosted DeepSeek endpoint is presented as a native DeepSeek API model.

## Static estimate limitations

- OpenAI has a short/long context breakpoint and additional processing modes; the catalog records Standard short-context prices and does not apply long-context rates based on request size.
- Anthropic Haiku pricing changes above 100K prompt tokens. Its catalog rates are the explicitly noted up-to-100K tier; the cost engine does not model the long-prompt tiers. Prompt-cache writes are also not represented.
- Google rates may vary by context length, service tier, endpoint, and region. Carbon and Helium use the documented Standard AI Studio figures; Neon uses the documented Vertex AI global endpoint rates. The static catalog does not dynamically select rates based on request context or service configuration. Listed cached-input prices are implicit cache-hit rates; explicit context caching is not supported.
- DeepSeek rates vary between peak and off-peak periods. The catalog intentionally uses official peak rates as a conservative static estimate; it cannot represent time-varying billing.
- Cached and batch prices are included only when a provider source explicitly publishes a corresponding rate for that model and usage. Features such as batching do not by themselves establish a batch discount.
- Model capability evidence is maintained separately from pricing. Inclusion in this price catalog does not establish support or quality for every workload category.
