# Architecture

## Overview

TokenWise is a Next.js application for estimating and optimizing the cost of multi-workload LLM portfolios. It combines a deterministic pricing engine, an evidence-based model capability registry, workload optimization, AI-assisted workload intake, and PostgreSQL-backed report sharing and lead capture.

## Technology stack

- Next.js 16 with App Router
- React 19 and TypeScript
- Tailwind CSS
- Prisma 7
- PostgreSQL
- Vitest
- Google Gemini API for natural-language workload intake

## Application structure

### Routes

- `src/app/page.tsx`: Main application entry point.
- `src/app/workspace/new/page.tsx`: Workload workspace.
- `src/app/report/[shareToken]/page.tsx`: Public shared-report page.
- `src/app/api/intake/route.ts`: AI-assisted workload extraction endpoint.
- `src/app/api/reports/route.ts`: Report creation endpoint.
- `src/app/api/reports/[shareToken]/route.ts`: Public report retrieval endpoint.
- `src/app/api/leads/route.ts`: Consent-based lead capture endpoint.

### Components

- `PortfolioAnalyzer.tsx`: Multi-workload portfolio analysis and optimization interface.
- `WorkloadAnalyzer.tsx`: Individual workload cost analysis.
- `WorkloadIntake.tsx`: AI-assisted and manual workload input.
- `WorkspaceShell.tsx`: Workspace layout.

### Core business logic

- `cost-engine.ts`: Deterministic token-based cost calculation.
- `pricing-catalog.ts`: Provider pricing catalogue and source metadata.
- `catalog-costing.ts`: Catalogue-based cost calculation.
- `workload-types.ts`: Workload categories, quality preferences and shared types.
- `portfolio-costing.ts`: Portfolio-level cost aggregation.
- `optimization-engine.ts`: Workload optimization and savings calculation.
- `model-capabilities.ts`: Documented task-support evidence.
- `model-recommendations.ts`: Candidate model recommendations.
- `model-routing.ts`: Model-routing decisions.
- `commitment-pricing.ts`: Illustrative committed-capacity scenario.
- `intake-schema.ts`: Validation of extracted workload data.
- `shared-reports.ts`: Shared-report validation and persistence.
- `lead-rate-limit.ts`: Database-backed lead rate limiting.

## Cost calculation and optimization

The pricing catalogue stores model identifiers, provider names, input and output rates, optional cached-input and batch rates, source URLs, verification dates, and pricing notes.

The deterministic cost engine calculates token costs using configured rates. Portfolio costing aggregates individual workloads.

Optimization considers documented task support, quality preference, model price, compatible caching and batch rates, and optional committed-capacity assumptions.

The quality preferences are:

- `frontier`: Retain the original model.
- `good_enough`: Consider cheaper models with documented task support.
- `cheapest_that_works`: Select the cheapest eligible documented alternative.

Documented task support does not establish equivalent model quality. Independent quality benchmarks are not currently available in the application.

The committed-capacity scenario uses an illustrative 20% discount and is not a verified provider offer.

## AI-assisted intake

The intake endpoint uses the Gemini API to extract structured workload information from natural-language descriptions. Extracted information is validated against the application schema before it is used. Users can review and edit extracted fields, and manual entry remains available.

AI extraction is an input convenience, not the source of truth for cost calculations. Cost calculations use validated workload data and the local pricing catalogue.

## Persistence and public reports

Prisma connects the application to PostgreSQL.

The database contains:

- `SharedReport`: Stored report data, unique share token, creation time and expiry.
- `Lead`: Consent-based lead records.
- `LeadRateLimit`: Request counts and rate-limit windows.

Reports are stored server-side and can be retrieved through unique share tokens. Public report access is restricted to valid, unexpired records. The application configures a 30-day report lifetime.

Lead submissions require explicit consent. The application stores submitted contact information but does not send marketing emails.

## Abuse protection

Lead submissions use a PostgreSQL-backed rate limiter. The configured limit is 10 requests per 15-minute window per rate-limit bucket.

The bucket identifier is hashed using a configured secret. An optional client-IP header can be used only when a trusted proxy overwrites that header. Without a valid trusted header, requests use a shared fallback bucket.

## Data flow

1. A user enters workloads manually or submits a natural-language description.
2. AI-assisted intake extracts candidate fields when requested.
3. The application validates workload data.
4. The pricing catalogue supplies configured model rates.
5. The cost engine calculates baseline costs.
6. Portfolio optimization evaluates eligible alternatives and supported savings mechanisms.
7. Results are presented to the user.
8. When a report is saved, the server persists it and returns a share token.
9. A public report route retrieves valid, unexpired reports.
10. A user may separately submit contact details with explicit consent.

## Configuration

Environment variables are documented in `.env.example` and `README.md`.

The application requires a PostgreSQL connection for persistence and a Gemini API key for AI-assisted intake. Secrets must remain in local or deployment environment configuration and must not be committed to source control.

## Known limitations

- Pricing is static and may not represent every context-length, region, service-tier or time-dependent price.
- The catalogue currently contains 17 models across six providers. DeepSeek has two active priced API models in the catalogue.
- Documented task support is not a quality-equivalence guarantee.
- Complexity has not been independently benchmarked.
- The commitment discount is illustrative.
- The application does not send marketing emails.
- Production deployment and performance scores must be verified separately; this document does not claim either.
