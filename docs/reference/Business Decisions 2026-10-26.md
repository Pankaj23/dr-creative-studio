# Business decisions — 26 October 2026

Status: agreed business policy, with technical proposals explicitly separated below.

This addendum takes precedence over conflicting proposals in System Design Document v0.1 and Requirements Reconciliation dated 18 October 2026. The earlier documents remain the baseline architecture; their whole-order-only cancellation, no-amendment launch assumption, 24-hour payment proposal, unresolved AI customization scope, and unresolved full-refund policy are superseded here. This does not authorize implementation or deployment.

## Confirmed decisions

**Additional user instruction:** Modern, elegant, colorful themed website. Later development must use the latest stable compatible libraries and no paid or restricted dependencies; see Visual Direction and Dependency Policy. This does not select or purchase hosting/payment services.

1. AI customization suggestions will be integrated later. Together with previously deferred AI artwork recommendations and previews, all three AI features are outside launch.
2. Customers may cancel or modify a whole request or part of it within four hours of the original order/request submission. Modifications do not extend or restart that window. Admin may cancel after four hours as well. Original submission means the request submission already agreed in the ordering workflow, not quote acceptance or payment.
3. Payment is due within four hours of customer acceptance of the final quote. The owner explicitly confirmed this start point. Two payment reminders precede automatic cancellation for nonpayment. This payment clock is separate from the original cancellation/modification clock.
4. When an order is cancelled, the full amount paid is refunded, with no cancellation fee or other charge deducted from the customer. A wholly unpaid cancellation has no money to refund. Refund processing status remains separate from cancellation status; do not promise an unconfirmed bank completion time.
5. Tax and shipping charges appear on the quote and invoice. Admin can update the tax component and manually set shipping charges. Automated shipping calculation is planned for a later version. Updating configuration must not silently rewrite an already accepted quote or historical invoice.
6. Keep operating costs as low as practical during the early, low-income stage. No numeric monthly budget is set. Immediate recovery is not a priority; customers must receive a graceful downtime explanation, and payment issues must be reconciled rather than left unresolved.
7. Partial refunds are approved. Refund the paid amount attributable to the cancelled portion without deductions.
8. Following the owner's instruction to update and proceed, the four defaults proposed immediately before that instruction are agreed: reminders at acceptance +2h and +3h, cancellation at +4h for unpaid orders after both reminders; modifications preserve both the original cancellation deadline and an existing payment deadline; partial refunds include cancelled items and their tax with admin recalculation of shared shipping/design charges in a revised quote for acceptance; downtime holds automatic cancellation when required reminders could not be sent and customers are notified after recovery.

## Applying the agreed defaults

The payment deadline is created only on the first quote acceptance; later quote revisions do not reset it. The cancellation/modification deadline always remains original submission +4h. Submission, quote offer validity and payment validity are distinct concepts. Offer validity of 48h remains a proposal, not a newly approved duration.

Reminder jobs have stable identifiers per request and reminder number. Proposed operational delivery evidence is a persisted customer notice and email-provider acceptance; a browser read/open is not required. Bounced/failed delivery is surfaced. Exact evidence of successful reminder sending remains an operational detail to approve before automation goes live.

At the payment deadline, lock the request and reconcile any unresolved payment before concluding nonpayment. Confirmed full payment suppresses cancellation. Unknown funds enter a payment-verification hold, not an invitation to pay again. If required reminders could not be sent during downtime, set a reminder hold instead of cancellation. Notify the customer after restoration. A recovery-specific replacement payment deadline or notice period remains unapproved: admin reviews the hold, without inventing a restarted four-hour clock or automatically cancelling on recovery. Customer cancellation/modification entitlement is not extended by this hold.

For a partial cancellation, record the cancellation immediately if eligible and create the refund obligation for cancelled items and attributable tax. Admin recalculates retained/shared shipping and design charges, showing old and revised amounts in a new quote. Acceptance concerns the remaining commercial terms; the already valid cancellation and its refund must not depend on acceptance of that quote. Whole cancellation refunds all paid amounts, including shipping and tax, without deduction. Never increase a retained charge covertly to offset the refund. Keep unresolved shared-charge allocation on hold and visible for admin resolution; do not silently assign it a value.

For an approved modification after payment, use an explicit revised quote and adjustment ledger: a decrease creates a no-fee refund, an increase requires acceptance and a separate payment for the difference. Existing captured funds remain credited once. This is the recommended implementation mechanism for the agreed modification/refund policy; no recurring or automatic customer charge is authorized. An amendment still awaiting review at the unchanged payment deadline enters exception review rather than cancelling cancelled lines twice or treating uncertain funds as unpaid. A future amendment resolution deadline is not yet approved.

## Cost-first operations and downtime — confirmed direction and design response

Use a single small managed deployment and relational database, optimized images, transactional email and scheduled jobs. Avoid paid AI, embedded Maps APIs, dedicated analytics infrastructure and always-on redundant application servers at launch. These are design recommendations; choose commercially permitted plans after checking current terms, backup support and actual total cost. Free tiers are candidates for development, not an assumed production fit. No services are purchased by this decision.

Fast restoration is not a business priority. Proposed recovery objectives remain flexible; the former eight-hour restoration target is not an approved commitment. Tolerance for lost order/configuration/acceptance data is still unconfirmed: slow restoration does not imply acceptance of data loss. Retain database and separate asset backups, and approve backup frequency before launch.

Serve a simple maintenance notice from hosting/CDN infrastructure where feasible, independently of the application database. Explain temporary unavailability, ask customers not to repeat a pending payment, and provide a business support contact. Do not show a countdown or recovery promise without evidence. Disable new checkout while essential order/payment services are unavailable. An existing provider checkout may still complete; its funds must enter reconciliation after recovery.

Preserve signed webhook events durably when the endpoint is available; acknowledge only after durable receipt. External providers may retry only for a finite period, so recovery must also retrieve provider-side payments/refunds and reconcile every unresolved local attempt. Before reopening procurement or checkout, resolve mismatches or place affected requests on hold. A browser must show pending verification instead of payment failure when the outcome is unknown, and must not encourage a duplicate payment.

Payments and refunds depend on the gateway and banking systems, so zero delay cannot be guaranteed. The operating requirement is to track every unresolved payment/refund, alert the owner, give an honest customer status and resolve it through reconciliation or support. Protect these functions and backups before spending on optional features. The agreed downtime rule holds automatic cancellation if required reminders could not be sent; see the recovery handling above.

## Required design changes

- Retain the immutable original submission timestamp and four-hour cancellation/modification deadline. Add line-level cancellation and amendment records, quantities, versioned configuration/price snapshots and a derived whole-request summary. A partial action must not mark unaffected lines cancelled.
- Customer modifications require ownership, deadline validation, compatible configuration and a locked request/version check. Record the proposed change, original and revised snapshots and its actor/time. Artist feasibility review and customer acceptance of a revised final price remain necessary. A change request is not authority to charge or procure.
- Admin whole/partial cancellation needs a reason and audit trail. After procurement/production, cancellation still requires refund handling and operational stop/reconciliation of supplier and production work. No cancellation charge may be passed to the customer under the confirmed policy.
- Add a payment deadline derived from acceptance and two durable reminder records. Automatic cancellation, payment verification and customer/admin amendments serialize on the same request. A late payment callback must not revive a cancelled order; reconcile funds and refund as appropriate.
- Full payment of the current accepted quote and expiry of the original cancellation/modification window remain prerequisites for procurement and production. An unresolved amendment, refund, payment discrepancy or dispute blocks the affected fulfillment work.
- Admin changes to tax/shipping create a fresh quote revision before payment where relevant. Preserve old quotes, acceptance evidence and invoices. Correct issued invoices through an approved accounting process, not by editing historical records. Tax applicability/rates and invoice correction rules still need accountant/owner review.

## Remaining implementation details and decision status

| Topic | Proposed approach / remaining question |
| --- | --- |
| Reminder timing | Agreed +2h and +3h, automatic cancellation at +4h after reminders and verified nonpayment; downtime missing-reminder hold agreed. In-app/email channel and precise delivery evidence still proposed |
| Exact time boundary | Strictly earlier than original submission +4 hours for customer changes/cancellation; database time after acquiring the request lock. Exact equality and network-delay handling still need confirmation |
| Partial cancellation refund | Agreed cancelled items and their tax refunded without fees; admin recalculates shared shipping/design charges in revised quote for acceptance; record allocation details per revision |
| Modifications after payment | Revised quote with explicit acceptance, refund any decrease without fees and collect any agreed increase through a separate payment attempt. Hold procurement until the current total is fully paid and differences reconciled. Confirm whether this adjustment workflow is desired |
| Payment deadline after amendment | Agreed: preserve the first accepted quote's payment deadline; modifications reset neither clock. Deadline reached during unresolved amendment requires exception handling; replacement deadlines remain unapproved |
| Admin cancellation authority | Separate audited permission; whole/partial capability proposed. Owner may initially hold the permission. No permission bypasses refund obligations |
| Invoice timing | Issue final invoice using the accepted commercial/tax snapshot under the approved accounting process; separate credit/refund documents for cancellation. Accountant to confirm timing and required fields |

## Additional acceptance scenarios

- Whole and partial cancellation/modification immediately before, at and after the original deadline, including after previous modifications.
- Two concurrent partial actions cannot cancel more than ordered or refund more than paid; historical configurations remain unchanged.
- Admin cancellation after four hours stops applicable work and creates the correct full refund obligation without customer deductions.
- Payment acceptance creates a four-hour deadline; exactly two distinct reminder events are scheduled once; retries do not duplicate them.
- Verified full payment prevents unpaid automatic cancellation. Payment racing automatic cancellation is serialized; a late capture is reconciled without reviving the request.
- Partial changes after payment correctly preserve retained amounts and reconcile refunds/top-ups under the approved allocation policy.
- Tax/shipping updates require revised commercial terms and acceptance rather than silently changing a paid order or invoice.

## Budget and recovery explanation

The monthly operating budget covers website hosting, database, images, email, backups and monitoring. Gateway transaction charges and any applicable tax are additional business costs. Choosing a budget helps select services with appropriate reliability; no amount is committed yet.

Recovery has two practical questions: how much recent information could the business tolerate losing after a serious failure, and how long could ordering be unavailable while it is restored? More frequent backups and faster recovery can cost more. Payment reconciliation helps recover financial facts, but cannot recreate a lost custom specification or the customer's quote acceptance. Set these targets before choosing the final hosting plan.
