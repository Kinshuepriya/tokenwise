# Unit Economics

## 1. Business model hypothesis

TokenWise is being developed as a potential B2B SaaS product for engineering teams that operate LLM-powered applications. The proposed value is better cost visibility and more informed model-selection decisions across workloads.

A possible future model is a free self-service tier for occasional analysis and a paid team tier for persistent workspaces, collaboration, recurring reports, and usage integrations. Pricing should not be finalized until customer interviews establish willingness to pay and the value of recurring features.

## 2. Revenue model

Potential revenue could come from monthly or annual subscriptions. A team subscription is preferable to charging a percentage of estimated savings because estimated savings are not guaranteed realized savings and depend on provider prices, workload characteristics, and implementation choices.

The product should distinguish clearly between:
- Estimated customer savings: modeled reduction in provider spend.
- TokenWise revenue: subscription or service fees actually paid to TokenWise.
- Realized customer savings: measured reduction in actual provider invoices after changes are deployed.

These values are not interchangeable.

## 3. Cost structure

The main expected variable costs are:
- LLM API usage for AI-assisted workload intake.
- Hosting, compute, and database usage.
- Email delivery if transactional email is introduced.
- Observability, logging, and error monitoring.
- Payment processing fees for paid subscriptions.

Fixed or semi-fixed costs may include development tools, domain registration, security reviews, and ongoing engineering maintenance.

The current prototype uses a static pricing catalogue and a Gemini-powered intake endpoint. It does not yet have a verified production cost ledger, transactional email integration, or measured hosting cost per customer. Therefore, actual gross margin cannot be calculated responsibly.

## 4. Illustrative unit economics framework

For a future paid plan, define:

Monthly recurring revenue per account = subscription revenue collected during the month.

Variable cost per account = attributable model API cost + hosting/database allocation + email cost + payment processing fees.

Gross profit per account = monthly recurring revenue per account - variable cost per account.

Gross margin = gross profit per account / monthly recurring revenue per account.

Customer acquisition cost = attributable sales and marketing expenditure / number of new paying customers acquired during the same acquisition cohort.

Lifetime value should only be estimated after meaningful retention data exists. A simplistic lifetime-value estimate based on an assumed customer lifetime would create false confidence.

## 5. Pricing and packaging experiments

Test willingness to pay through interviews and carefully scoped pilot offers. Compare whether customers value one-time analysis, recurring monitoring, team collaboration, or integrations most strongly.

A free tier may support acquisition, but it should have clear usage limits. Paid tiers should be tied to recurring value rather than arbitrary feature restrictions. Avoid promising savings guarantees or charging a percentage of theoretical savings.

## 6. Financial risks and validation requirements

The largest economic risks are low repeat usage, expensive AI intake, support burden, pricing-data maintenance, and customers preferring existing provider dashboards.

Before setting subscription prices, measure API cost per completed analysis, infrastructure cost per active account, conversion to paid plans, retention, and support time. Introduce a persistent usage ledger and enforceable API budget controls before scaling AI-assisted intake.

All financial figures and margins remain unverified until real operating data is collected. This document is a unit-economics framework, not a forecast or claim of current profitability.
