
# TokenWise

TokenWise is an AI model cost-analysis and portfolio optimization application. It helps users estimate LLM workload costs, compare eligible models, explore optimization scenarios, and share reports.

## Features

- Workload analysis with monthly and annual cost estimates.
- Model comparison using configured pricing and documented capabilities.
- Portfolio optimization across multiple workloads.
- Caching and batch-processing optimization where supported.
- Gemini-powered natural-language workload intake.
- PostgreSQL-backed report storage and public sharing links.
- Consent-based lead capture.
- Database-backed lead-submission rate limiting.
- Separate database-backed rate limiting for AI intake requests.
- Input-size validation and a 512-token maximum intake response.

## Technology

Next.js 16, React 19, TypeScript, Tailwind CSS, Prisma 7, PostgreSQL and Vitest.

## Requirements

- Node.js compatible with the installed Next.js version.
- npm.
- PostgreSQL database.
- Gemini API key for Gemini workload intake.

## Installation

Clone the repository:

```bash
git clone https://github.com/Kinshuepriya/tokenwise.git
cd tokenwise
npm install
```

Create your local environment file:

```bash
cp .env.example .env.local
```

Configure these variables in `.env.local`:

| Variable | Purpose |
|---|---|
| DATABASE_URL | PostgreSQL connection string |
| APP_URL | Canonical application URL used for report links |
| GEMINI_API_KEY | Gemini API key |
| LEAD_RATE_LIMIT_HASH_SECRET | Random secret of at least 32 characters |
| LEAD_RATE_LIMIT_IP_HEADER | Optional trusted proxy client-IP header |

Never commit `.env.local` or expose credentials.

The IP header must be overwritten by a trusted proxy. If it is unset or invalid, requests share a global rate-limit bucket.

## Database setup

Generate the Prisma client:

```bash
npx prisma generate --config prisma7.config.ts
```

Apply migrations:

```bash
npx prisma migrate deploy --config prisma7.config.ts
```

## Development

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000.

## Testing and build

Run tests:

```bash
npm test
```

Run lint:

```bash
npm run lint
```

Create a production build:

```bash
npm run build
```

Start the production server:

```bash
npm run start
```

## Shared reports and lead capture

Optimization reports are recalculated and stored server-side. Each report receives a unique share token and expires after 30 days.

Public report access is limited to valid, unexpired reports. Lead submissions require explicit consent and are stored in PostgreSQL. The application does not send marketing emails.

Lead capture and AI intake use separate rate-limit buckets, allowing up to 10 requests per 15-minute window per configured bucket. Intake requests are limited to 16 KB of JSON body data, descriptions are limited to 5,000 characters, and Gemini output is capped at 512 tokens. These controls reduce abuse but do not constitute a hard daily dollar-spend cap. No verified $5/day LLM spend enforcement is implemented.

## Pricing catalogue

The verified pricing catalogue contains 17 active models across OpenAI, Anthropic, Google, Mistral, DeepSeek and Groq: three models for each provider except DeepSeek, which has exactly two. DeepSeek's official API pricing page currently lists only `deepseek-flash` and `deepseek-v4-pro` as active priced model IDs; retired aliases are excluded, and third-party-hosted DeepSeek models are not counted as native DeepSeek API models.

Prices, source links, verification date, and model-specific assumptions are documented in [PRICING_SOURCES.md](PRICING_SOURCES.md). The cost engine uses static rates and cannot dynamically account for OpenAI long-context pricing, Anthropic Haiku's over-100K input tier, Google's context/service-tier pricing, or DeepSeek's time-dependent peak/off-peak pricing. DeepSeek entries use official peak rates as a conservative static estimate. Cached and batch prices are included only when explicitly supported by the source.

## Limitations

- Cost estimates depend on configured catalogue pricing. Verify provider pricing before making purchasing decisions.
- Documented capabilities do not establish equivalent model quality, accuracy or latency.
- Task complexity is recorded but has not been independently benchmarked.
- Caching and batch savings are applied only where compatible pricing exists.
- The committed-capacity scenario uses an illustrative 20% discount, not a verified provider offer.

## Deployment

Before deploying:

1. Configure the environment variables on your hosting provider.
2. Use a production PostgreSQL database.
3. Set APP_URL to the deployed HTTPS URL.
4. Generate a strong LEAD_RATE_LIMIT_HASH_SECRET and keep it consistent across instances.
5. Configure the optional IP header only behind a trusted proxy.
6. Apply migrations using `npx prisma migrate deploy --config prisma7.config.ts`.
7. Build and verify the deployed application.

## License

No license has been specified for this repository.

## Engineering decisions

1. **Separate deterministic cost calculation from UI logic.** Pricing and cost calculations live in dedicated modules so they can be tested independently and reused by workload and portfolio analysis.
2. **Use a static, source-documented pricing catalogue.** Each model records pricing assumptions, source URLs, and verification dates. This avoids silently presenting unverified live prices, although manual updates are required.
3. **Treat model capability evidence separately from price.** A lower-priced model is not automatically considered equivalent. Recommendations use documented task-support evidence and communicate the limitations of that evidence.
4. **Persist reports and rate-limit state in PostgreSQL.** Database-backed storage supports shareable reports and rate limiting across application instances, rather than relying only on process memory.
5. **Validate AI-assisted intake with a strict schema.** Gemini extraction is treated as untrusted input. Responses are parsed and validated before being used, with missing values represented explicitly rather than fabricated.

## Continuous integration

GitHub Actions is configured in `.github/workflows/ci.yml` to run dependency installation, tests, TypeScript validation, linting, and a production build on pushes and pull requests targeting `main`.

## Security and operational limitations

- Intake and lead endpoints have separate rate-limit buckets.
- Intake request size and generated output length are bounded.
- A persistent daily LLM spend ledger and enforceable $5/day API budget are not implemented.
- Transactional email delivery is not implemented.
- The application is deployed to Vercel, but production security and load testing have not been independently verified.

## Application screenshots

### Homepage

![TokenWise homepage](docs/screenshots/01-homepage.png)

### Optimization results

![TokenWise optimization results](docs/screenshots/02-optimization-results.png)

### Shareable report link

![TokenWise share link](docs/screenshots/03-share-link.png)

### Public shareable report

![TokenWise public report](docs/screenshots/04-shareable-report.png)

### Mobile Lighthouse audit

![TokenWise mobile Lighthouse results](docs/screenshots/lighthouse-mobile.png)

## Submission assets and deployment status

- **Deployed application:** https://tokenwise-uzug.vercel.app/
- **Demo video:** https://youtu.be/8jB47Wiy55k
- **GitHub repository:** https://github.com/Kinshuepriya/tokenwise
- **Application screenshots:** Five screenshots included in `docs/screenshots/`.
- **Mobile Lighthouse audit (December 24, 2026):**
  - Performance: 97 (target: 85 or above)
  - Accessibility: 100 (target: 90 or above)
  - Best Practices: 100 (target: 90 or above)

All three Lighthouse targets were met in a Chrome DevTools mobile navigation audit against the deployed application.

The demo video demonstrates workload creation, AI-powered intake, optimization recommendations, estimated savings, and shareable reports. Cost and savings figures are estimates based on the inputs and pricing assumptions used by the application.

Lighthouse scores represent a single audit and do not establish load-test performance or comprehensive production security.
