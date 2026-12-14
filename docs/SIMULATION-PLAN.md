# Local simulation implementation

## Approved rules to exercise

- [x] Server validates configured cart, ownership and permissions; submits provisional made-to-order requests and preserves original snapshots/deadlines.
- [x] Admin reviews feasibility and issues immutable itemized quotes with tax, shared design, shipping and delivery. Explicit customer acceptance records terms; simulated invoice retains tax/shipping.
- [x] First acceptance fixes payment +4h and reminders +2h/+3h. Revisions reset neither clock. Verified nonpayment and timely simulated reminders are prerequisites for auto-cancellation.
- [x] Whole/selected-quantity amendments/cancellations, audited later admin cancellation, no-fee refunds, independent cancelled-item/tax refund and revised retained shared terms.
- [x] Payment/refund idempotency, unknown/late funds holds, and transactionally enforced procurement/production gates.
- [x] Meaningful clock, authorization, persistence, concurrency, deadline, partial-quantity and replay tests; full browser demonstration. See [results](SIMULATION-VERIFICATION.md).

## Demo assumptions (production disabled)

- Explicit local-only launcher, loopback HTTP, dedicated ignored SQLite file, fixed synthetic identities and a locally persisted manual clock. Simulated adapter and reminder notices never call live providers.
- Customer boundary strictly before submission +4h; fulfillment permitted at equality if all other gates pass. This exact edge remains unapproved commercially.
- INR integer paise; manually supplied per-unit tax and separate shared-design/shipping tax. No rates/GST applicability inferred. Simulated invoice snapshot at acceptance is not a fiscal invoice.
- Offers have no automatic expiry in this demo. No recovery/replacement deadline, late-capture allocation rule or amendment exception deadline is invented. Those cases remain held or may be explicitly cancelled by authorized admin.
- Whole-request fulfillment is conservatively held if any retained line has an unresolved amendment/shared-charge/payment/refund exception.

## Policy reconciliation

Rechecked the original 26 October business decisions against System Design v0.3 and the repository copies. The later approved partial-change/refund policy and acceptance-based payment clock override older whole-only/no-payment/24h proposals. Current user authorization covers local simulation only. Production Google identity, payment providers, email, AI, deployment and real customer data remain excluded.

## Planned architecture

Use Node 26 built-in SQLite transactions and append-only quote/acceptance/invoice/financial tables. Serialize commands with BEGIN IMMEDIATE, version checks and actor-scoped payload-bound idempotency keys. Bind financial references uniquely to their request/attempt. Persist clock and simulated reminder evidence; inject a clock in tests. Retain the reviewed storefront and add a separate simulation workspace reached from the configured cart.
