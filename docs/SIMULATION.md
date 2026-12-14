# Local customer/admin simulation

This phase is a local rehearsal of the approved workflow. No live authentication, payment gateway, mail, AI or external data service is used. Use [README commands](../README.md) and [verification results](SIMULATION-VERIFICATION.md).

## Start and isolation

`npm.cmd run sim` compiles the reviewed storefront and starts the dedicated Node server at `http://127.0.0.1:3000`. It binds only loopback, accepts only localhost/127.0.0.1 Host headers and rejects production configuration (`NODE_ENV=production`, `DR_CREATIVE_ENV=production`, or any mode other than explicit `local-simulation`). Ordinary `dev` and `start` commands have no commerce API. Browser assets never include server/adapter code; the build checks the bundle input manifest.

The only store is ignored `.local-simulation/studio.sqlite` with SQLite WAL sidecars while running. It is created automatically; no credentials or sibling folders are read. Stop the server before copying the directory as a local demo backup. The database is synthetic, unencrypted and single-machine; it is not a production database or backup solution. To start over without deleting history, stop the server and move `.local-simulation/` into an unused archive directory under this repository's ignored `.cache/` folder. Preserve the complete directory, not just a running SQLite file; keep that archive out of Git. The next launch creates a new empty simulation. No reset/delete endpoint is exposed.

The business clock initially reads 15 November 2026, 10:00 UTC (15:30 IST) and advances only through admin controls. It persists across restarts. Authentication-cookie expiry uses real elapsed time independently. A second `Clock` implementation can be injected into `SimulationService`; tests move it instantly without sleeping. Jobs run explicitly through the admin button; this phase has no background scheduler. To exercise reminders, advance +120 minutes/run jobs, then +60/run, then +60/run. Jumping directly to the deadline creates a missed-reminder hold rather than silently sending catch-up reminders and cancelling.

## Synthetic identities and access

| Identity | Access |
| --- | --- |
| Ada Example / `customer-ada` | Create requests; view/change/cancel/accept/pay own requests only |
| Bea Example / `customer-bea` | Independent customer; cannot access Ada's records |
| Studio Owner / `studio-admin` | Explicit review, cancel, finance, fulfillment and clock/job-control grants |
| Catalog Editor / `catalog-editor` | No commerce grants; denied access to request records/actions |

The identity selector is deliberately public **within the local simulator** so one person can rehearse both roles. This is not production authentication or protection against another local computer user. HTTP sessions use random opaque HttpOnly/SameSite=Strict cookies, hashed tokens and CSRF tokens. Mutations require same-origin JSON. The server resolves roles/grants and ownership; it ignores claimed actor, role, prices and payment amounts in browser payloads. No route accepts live card data, UPI identifiers, gateway credentials or an arbitrary incoming financial amount. All displayed people and addresses are synthetic.

## Server authority and records

[Workflow](../src/server/workflow.ts) validates catalog/options/quantity, recalculates submission estimates, enforces both deadlines, creates quotes/acceptances/refunds and authorizes every progress transition. Frontend artwork/cart estimates remain illustrative previews; submission always obtains and revalidates server prices. The browser never sets a committed payable/refundable amount. The admin is authorized to supply final selling/tax/shipping components in integer paise; the server validates and totals them. These are selling amounts, not disclosed internal costs.

[Store](../src/server/store.ts) uses `BEGIN IMMEDIATE`, WAL, foreign keys and full synchronous commits. Commands, state changes, immutable snapshots and financial events commit together or roll back. Optimistic request versions reject stale changes after the lock is acquired. Actor-scoped idempotency keys bind to the canonical command payload; a repeated key/content returns its committed response, while changed content is rejected. Submission retains its retry key in session storage until acknowledged. Network retries reuse the same key. Payment/refund replay remains safe even with a new command key because each bound adapter reference is unique.

- Requests retain immutable original submission time, original +4h deadline, configurations, quantities, estimate and synthetic delivery snapshot.
- Quote revisions, acceptance records, invoice snapshots and capture/refund events have separate append-only tables and SQL update/delete guards. First acceptance and its deadline cannot be rewritten by the service.
- Amendments retain before/after configurations and original-line/refund-basis lineage. Selected configuration changes split units when necessary; quantity reductions use cancellation. Quantities cannot be increased on an existing request in this phase; configure a separate request for additional units.
- Cancellations record actor, time, reason and exact selected quantities. Audit events and quote digests retain accepted terms; browser state is never acceptance evidence.
- Money separates verified captures, refundable obligations, completed refunds, retained credit and held funds. Refund allocations reserve capture value immediately, preventing double allocation while confirmation is pending.

The [HTTP boundary](../src/server/http.ts) exposes `GET /api/sim/status`, owned/admin `GET /api/sim/requests[/id]`, public `POST /api/sim/estimate`, explicit synthetic `POST /api/sim/session`, and authenticated/CSRF-protected `POST /api/sim/commands`. Commands require an `Idempotency-Key`; request-changing commands also carry `requestId` and `expectedVersion`. All responses are no-store. The payment adapter consists entirely of server-side synthetic attempt/event functions; there is no live adapter selection or fallback.

## Workflow rules exercised

1. Submission creates an awaiting-review, made-to-order request with a provisional estimate. Admin records feasibility, unit material/design/options/tax, separate shared design/tax and shipping/tax, delivery timing and an explanation. Every revision is a new immutable quote. Tax and shipping appear on the quote and simulated invoice.
2. Customer explicitly accepts the current quote ID/digest. First acceptance creates payment +4h and reminders +2h/+3h once. Later offers/acceptance, modifications and partial cancellations never restart either clock. No COD; simulation supports UPI/card labels without collecting instrument details.
3. Customer changes/cancellations require ownership and the original window. Whole or selected units can be changed/cancelled. Admin later cancellation requires its separate grant and an audited reason. Whole cancellation stops work and obligates return of all captured amounts, including tax/shared charges/shipping, without fees.
4. Partial cancellation immediately obligates the paid accepted unit selling amounts plus attributable unit tax. It does not wait for the retained quote. Admin separately reviews shared charges, shows old and revised amounts/explanation and offers a revised quote. Accepted decreases obligate an additional no-fee refund; increases require a new explicit top-up payment. Existing captured credit is counted once. Unaccepted shared terms block fulfillment, not the valid cancelled-item refund.
5. Synthetic adapter outcomes are verified success, failed or uncertain. An uncertain attempt blocks another payment and nonpayment cancellation. Unique capture/refund references prevent double funds. Out-of-order failures cannot downgrade a captured payment. Late/changed/mismatched captures are held; cancelled requests never reopen and late funds create a full refund obligation. Admin can return unallocated funds in full, without guessing a new payment deadline.
6. Jobs persist two unique simulated notices. Downtime covering a due time is retained even when availability returns before jobs run. Verified full current payment suppresses unpaid cancellation. Otherwise automatic cancellation requires deadline reached, both reminders recorded, verified zero funds and no amendment, uncertainty or recovery hold. Recovery creates one local notice and keeps cancellation held.
7. Every procurement/production/dispatch/delivery transition rechecks full exact verified payment for the latest accepted terms, original-window expiry and all exception/refund holds inside the same transaction. No actual supplier or carrier is contacted.

## Demo assumptions and production holds

Later [26 October approved business decisions](reference/Business%20Decisions%202026-10-26.md) override the older whole-only/no-payment/24h proposals in the [system design](reference/System%20Design%20Document.md). Reconciliation was rechecked before implementation. The following remain decisions, not invented commercial policy:

| Topic | Local behavior / remaining approval |
| --- | --- |
| Exact four-hour boundary | Customer changes strictly `< submission +4h`; work may pass at equality. Payment starts are strictly before first acceptance +4h. Locked server/injected time is authoritative. Exact equality/network-delay treatment needs approval. |
| Quote expiry | No automatic expiry. Proposed 48h is not enabled. |
| Recovery/late payments | No replacement deadline, automatic allocation or hold-clearing rule. Admin review/cancellation/refund remains possible; recovery does not restart clocks. |
| Amendments at deadline | Exception hold. Resolving a quote does not silently clear a previously recorded deadline exception. No extension is invented. |
| Tax/invoicing | Manual per-unit/shared integer tax inputs; no inferred GST rate, jurisdiction, rounding or credit-note rule. Invoice is a labeled non-fiscal snapshot at acceptance; accounting timing/corrections need approval. |
| Adjustment workflow | Explicit revised acceptance/top-up/refund is exercised as a demo assumption based on the recommended mechanism; final business/accounting approval is outstanding. |
| Work affected by exceptions | Conservatively block the entire retained request. Line-by-line supplier operations and disputes are deferred. Post-procurement partial cancellations stop forward progress; revised terms then stay held pending an approved operational exception process. |
| Reminder evidence | Local persisted notice represents a synthetic send only. No email/SMS/push is sent. Real channels, provider acceptance, delivery failure and recovery evidence remain unapproved. |

Production configuration refuses the entire synthetic service, so none of these assumptions can become live commerce by changing a payment selector. Real identity/permissions, catalog, storage migrations, provider reconciliation, accounting, backups, notifications and operations require a separate implementation and release review. No live service credentials are requested or stored.
