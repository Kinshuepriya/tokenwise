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

## Technology

Next.js 16, React 19, TypeScript, Tailwind CSS, Prisma 7, PostgreSQL and Vitest.

## Requirements

- Node.js compatible with the installed Next.js version.
- npm.
- PostgreSQL database.
- Gemini API key for Gemini workload intake.

## Installation

Clone the repository:

    git clone https://github.com/Kinshuepriya/tokenwise.git
    cd tokenwise
    npm install

Create your local environment file:

    cp .env.example .env.local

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

    npx prisma generate --config prisma7.config.ts

Apply migrations:

    npx prisma migrate deploy --config prisma7.config.ts

## Development

Start the development server:

    npm run dev

Open http://localhost:3000.

## Testing and build

Run tests:

    npm test

Run lint:

    npm run lint

Create a production build:

    npm run build

Start the production server:

    npm run start

## Shared reports and lead capture

Optimization reports are recalculated and stored server-side. Each report receives a unique share token and expires after 30 days.

Public report access is limited to valid, unexpired reports. Lead submissions require explicit consent and are stored in PostgreSQL. The application does not send marketing emails.

Lead capture allows 10 requests per 15-minute rate-limit window per configured bucket.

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
