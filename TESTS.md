# Test Strategy and Results

## Test framework

The project uses Vitest for automated unit and API route tests.

Run the complete suite:

    npm test

Run TypeScript validation:

    npx tsc --noEmit

Run lint:

    npm run lint

Run a production build:

    npm run build

Run whitespace and patch validation:

    git diff --check

## Test organization

Tests are colocated with the relevant business logic and API routes.

| Test file | Coverage area |
|---|---|
| `src/lib/cost-engine.test.ts` | Token-cost calculations, cached input pricing and input validation |
| `src/lib/pricing-catalog.test.ts` | Catalogue structure, model IDs, pricing metadata and provider coverage |
| `src/lib/catalog-costing.test.ts` | Catalogue-based cost calculations and cached token handling |
| `src/lib/workload-types.test.ts` | Workload types and structured intake schema validation |
| `src/lib/portfolio-costing.test.ts` | Multi-workload cost aggregation |
| `src/lib/optimization-engine.test.ts` | Optimization decisions, quality preferences, caching and batch savings without double-counting |
| `src/lib/model-capabilities.test.ts` | Documented task-support evidence |
| `src/lib/model-recommendations.test.ts` | Alternative model recommendations |
| `src/lib/model-routing.test.ts` | Routing eligibility and decisions |
| `src/lib/commitment-pricing.test.ts` | Illustrative commitment discount calculations |
| `src/lib/shared-reports.test.ts` | Shared-report validation and behavior |
| `src/lib/lead-rate-limit.test.ts` | Rate-limit window and bucket behavior |
| `src/lib/intake-daily-budget.test.ts` | Intake budget reservation and limit behavior |
| `src/app/api/reports/route.test.ts` | Report creation API, request validation and malformed JSON handling |
| `src/app/api/reports/[shareToken]/route.test.ts` | Public report retrieval API |
| `src/app/api/leads/route.test.ts` | Lead validation, consent and rate limiting |

## Structured intake validation

The `IntakeExtractionSchema` tests verify that extracted workload data follows the expected Zod schema.

Coverage includes:

- Accepted workload task categories and quality requirements.
- Rejection of unsupported task categories.
- Rejection of unsupported quality requirements.
- Validation of extracted workload fields and their types.

These are schema-validation tests. They do not represent live integration tests of Gemini or other LLM provider responses.

## Latest recorded validation

On December 24, 2026:

- Vitest: **250 tests passed across 16 test files**.
- TypeScript validation: previously completed without diagnostics; rerun after subsequent code changes.
- Earlier lint and production-build checks completed during development.

The test results describe local automated validation. They do not establish production database reliability, external provider availability, email delivery or production load performance.

## Additional manual verification

The report creation and retrieval flows have previously been exercised locally, including successful HTTP responses and rendering of a shared report page.

The deployed application has also been manually checked, and a Lighthouse mobile audit was recorded separately in the project documentation.

Database migrations were applied during development.

## Limitations

Automated unit and route tests do not replace:

- Production database and deployment verification.
- Comprehensive end-to-end browser testing.
- Live Gemini API integration and provider failure testing.
- Security review of deployment infrastructure.
- Production load and concurrency testing.
- Verification of transactional email delivery.