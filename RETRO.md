# Retrospective

## 1. What went well?

The project developed from a deterministic token-cost calculator into a multi-workload optimization application. Separating pricing, cost calculation, capability evidence, routing, and portfolio optimization made the core logic easier to test independently. Automated tests helped catch calculation and validation regressions as features were added.

## 2. What was most challenging?

The hardest problem was avoiding misleading optimization recommendations. A lower list price does not automatically mean equivalent output quality. Provider pricing also differs in caching, batch eligibility, context tiers, regions, and availability. The implementation therefore uses documented capability evidence and explicitly communicates where evidence or pricing coverage is incomplete.

## 3. What trade-offs were made?

The pricing catalogue is static rather than dynamically synchronized with provider APIs. Capability coverage is intentionally limited to models with documented evidence. The commitment discount is an illustrative scenario, not a negotiated quote. Transactional email, a verified hard daily LLM spend cap, and production deployment validation remain outside the completed implementation.

## 4. What would be changed with more time?

I would add automated pricing refreshes with historical snapshots, provider-specific usage measurement, broader independently evaluated quality benchmarks, and integration tests against a dedicated PostgreSQL service. I would also add a persistent LLM spend ledger before claiming a hard daily API budget.

## 5. What are the next priorities?

First, close the remaining security and operational gaps, especially enforceable API spend controls and production configuration. Second, validate the complete deployment and run accessibility and Lighthouse audits. Third, conduct genuine customer interviews and use the findings to refine positioning, onboarding, and willingness-to-pay assumptions.
