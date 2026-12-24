# Test Strategy and Results

## Test framework

The project uses Vitest for automated tests.

Run the complete suite:

    npm test

Run TypeScript validation:

    npx tsc --noEmit

Run lint:

    npm run lint

Run whitespace and patch validation:

    git diff --check

## Test organization

Tests are colocated with the relevant business logic and API routes.

| Test file | Coverage area |
|---|---|
| `cost-engine.test.ts` | Token-cost calculations and input validation |
| `pricing-catalog.test.ts` | Catalogue structure, model IDs, pricing metadata and provider coverage |
| `catalog-costing.test.ts` | Catalogue-based cost calculations |
| `workload-types.test.ts` | Workload categories and validation-related types |
| `portfolio-costing.test.ts` | Multi-workload cost aggregation |
| `optimization-engine.test.ts` | Optimization decisions and quality preferences |
| `model-capabilities.test.ts` | Documented task-support evidence |
| `model-recommendations.test.ts` | Alternative model recommendations |
| `model-routing.test.ts` | Routing eligibility and decisions |
| `commitment-pricing.test.ts` | Illustrative commitment discount calculations |
| `shared-reports.test.ts` | Shared-report validation and behavior |
| `lead-rate-limit.test.ts` | Rate-limit window and bucket behavior |
| `app/api/reports/route.test.ts` | Report creation API |
| `app/api/reports/[shareToken]/route.test.ts` | Public report retrieval API |
| `app/api/leads/route.test.ts` | Lead validation, consent and rate limiting |

## Latest recorded validation

On December 23, 2026:

- Vitest: 239 tests passed across 15 test files.
- TypeScript: `npx tsc --noEmit` completed without diagnostics.
- Git whitespace validation: `git diff --check` completed without errors.

These results describe the local validation run. They do not establish production deployment, external provider availability, email delivery, Lighthouse scores or production load performance.

## Additional manual verification

The report creation and retrieval flows have previously been exercised locally, including successful HTTP responses and rendering of a shared report page.

Database migrations were applied during development.

Manual verification should be repeated against the final application configuration before submission.

## Limitations

Automated unit and route tests do not replace:

- Production database and deployment verification.
- End-to-end browser testing.
- External Gemini API availability and failure testing.
- Security review of deployment infrastructure.
- Lighthouse performance, accessibility and best-practices audits.
