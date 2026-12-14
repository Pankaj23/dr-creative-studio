# Independent senior review — 16 November 2026

## Scope and evidence

I reviewed the local code, tests, README, simulation guide, checklist, dependency inventory, retained system-design references and the later approved business decisions. The review focused on privacy, authorization, deadlines, quote revisions, partial quantities, payment/refund accounting, recovery holds and the mobile customer/admin wording. `npm.cmd ci`, `npm.cmd run check` and `npm.cmd run build` passed in a repository-only fresh copy with Node 26.13.1 / npm 11. The check completed with **44/44 tests**, strict TypeScript, the 16-package license inventory and zero audit vulnerabilities from the clean install. The build did not need `branding/` or `design/`.

The loopback browser walkthrough used synthetic Ada, Bea and Studio Owner identities. Ada completed a request through quote, explicit acceptance, simulated payment and delivered tracking. A second request exercised selected-unit cancellation, immediate attributable refund before retained terms acceptance, shared-charge review, revised quote acceptance and refund replay. At 1440, 768, 390 and 360 CSS-pixel emulations, the page had no document-level overflow. Mobile quote text labels its horizontal table scroll, and the original change deadline and first-acceptance payment deadline are shown as separate rows.

## Confirmed findings and fixes

All confirmed defects found during this review are fixed and covered by focused regression tests.

### High — payment/refund allocation could follow the latest quote instead of paid terms (fixed)

An accepted quote revision could make a later partial cancellation calculate the item refund from the newest unit price, even when that revised unit had not been paid. A full accepted top-up could also leave the allocation journal stale. The workflow now records paid line unit/tax and quote ID only after an exact, verified current payment; partial refunds use that journal, and a safe legacy reconstruction is used only for fully funded known quotes. Incomplete legacy data raises a visible allocation hold; whole cancellation still refunds every captured paise.

Regression coverage: revised unpaid prices, verified top-up allocation, legacy incomplete allocation, known legacy reconstruction, shared-charge decrease and refund replay in [workflow.test.ts](../tests/workflow.test.ts).

### High — an older capture result could credit money after a successful retry (fixed)

The adapter now binds each capture to its provider reference and attempt. A late capture from an older failed/uncertain attempt is stored as held reconciliation money, never as eligible credit. Repeated or out-of-order results are idempotent and cannot downgrade a verified capture. A cancelled request is never reopened; late funds create a full refund obligation.

Regression coverage: older-attempt capture, late capture after cancellation, mismatch handling and payment replay in [workflow.test.ts](../tests/workflow.test.ts).

### High — deadline exception could be lost when jobs were skipped (fixed)

The service now persists amendment, payment-discrepancy and deadline exceptions at command boundaries as well as in the scheduler. Resolving an amendment after the original payment deadline therefore cannot clear the hold or create a new clock. Procurement and production recheck the exception inside the same transaction.

Regression coverage: overdue unresolved payment and amendment resolution after the deadline in [workflow.test.ts](../tests/workflow.test.ts).

### High — a stale request response could overwrite a newly selected customer (fixed)

The simulation workspace now invalidates older reads on identity changes and unmounts, verifies the actor/CSRF pair before publishing a response, and clears private panels during a switch. The server still enforces ownership, so the client fix is defense in depth rather than an authorization boundary.

Regression coverage: [session-read.test.ts](../tests/session-read.test.ts), plus the HTTP ownership tests in [http.test.ts](../tests/http.test.ts). Browser reproduction used a held `/api/sim/requests` response: select Ada, refresh, hold the request response, switch to Bea, then release it; the final view remained Bea with no private request panel.

### Medium — scheduler catch-up could manufacture reminder evidence (fixed)

If the manual clock jumped past a reminder due time, the old behavior could treat the reminder as sent. The scheduler now records the reminder as missed and raises a recovery hold because no lateness tolerance or replacement deadline has been approved. Cancellation remains blocked.

Regression coverage: late scheduler catch-up and missed-reminder recovery in [workflow.test.ts](../tests/workflow.test.ts).

### Low — delivered fulfillment could receive an invalid next step (fixed)

The transition guard now rejects any step after `delivered` without mutating the request. Regression coverage is in [workflow.test.ts](../tests/workflow.test.ts).

## Authorization and isolation review

- Every request read and mutation resolves the server-side synthetic identity. Customer reads and writes require ownership; admin actions require explicit grants. Client role, actor, price and payment amounts are ignored.
- Sessions use opaque HttpOnly/SameSite cookies, hashed tokens and same-origin CSRF checks. Direct guessed-ID access, foreign-owner commands, malformed CSRF and spoofed role headers are covered by [http.test.ts](../tests/http.test.ts).
- Synthetic identity selection is intentionally public only inside the loopback demo. The launcher refuses production or unspecified modes, binds to loopback and has no live payment, card, UPI, email or AI integration. Browser bundles are checked for server/adapter leakage.
- The clean clone installs only the pinned npm lockfile. The license inventory covers 16 installed packages, and the clean install reported zero vulnerabilities. The global shell’s Node 24 was rejected by the declared engine; the documented Node 26 runtime passed the clean-clone check.

## Remaining policy holds and exact reproduction

These are deliberate holds because the approved decisions do not define the production policy. They are not defects to “fix” by guessing.

1. **Offer expiry and recovery deadline:** issue a quote, advance the manual clock beyond the proposed expiry or skip reminders, then run jobs. The quote has no automatic expiry, and missed reminders create a recovery hold with no replacement deadline. Owner/accountant/operations must approve expiry, recovery notice evidence and any new deadline before production automation.
2. **Amendment at the payment boundary:** accept a quote, request a modification, advance beyond first acceptance +4h, issue/accept a revised quote, then run jobs. `deadlineException` remains and fulfillment is blocked. A policy owner must define whether an approved extension exists; this demo does not invent one.
3. **Tax and fiscal documents:** issue a quote with manual unit/shared tax, accept it, and inspect the invoice snapshot. Tax and shipping are itemized in integer paise, but the invoice is explicitly non-fiscal. GST applicability, jurisdiction, rounding, credit-note timing and statutory retention need accounting approval.
4. **Production data controls:** the local SQLite file is synthetic, unencrypted and single-machine. Migration, backup/restore, retention, deletion exceptions, multi-host locking and tamper evidence need an approved production design.

For each case the affected action is disabled or held: no automatic cancellation after missed reminders, no fulfillment through an exception, no inferred tax rule, and no live persistence or payment path.

## Blockers before production integrations

- Google authentication, verified account ownership, session lifecycle and reviewed admin grants.
- A real catalog/price source and production cart storage with migrations, backups and privacy controls.
- Payment sandbox contract, signed webhook verification, reconciliation, capture/refund allocation, dispute handling and a provider failure playbook.
- Approved tax/fiscal invoice and credit-note rules, currency and shipping allocation.
- Real reminder channels, delivery/failure evidence, recovery ownership and support escalation.
- Operational stop controls, audit retention, monitoring, security review and deployment qualification.

No code was pushed, deployed or connected to live credentials. The local simulator remains a rehearsal facility and must not be enabled by changing an environment variable in a production deployment.
