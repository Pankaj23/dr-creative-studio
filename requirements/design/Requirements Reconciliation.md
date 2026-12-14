# Requirements reconciliation — v1.2 to system design draft

**Later policy update:** [Business Decisions 2026-10-26](Business%20Decisions%202026-10-26.md) takes precedence over conflicting interpretations in this reconciliation, including AI suggestions, partial changes/refunds and payment deadlines.

18 October 2026 | Review companion to [System Design Document](System%20Design%20Document.md)

The original requirements file is preserved unchanged. This addendum records precedence: later agreed business decisions override conflicting v1.2 wording. Recommendations and technical defaults in the design are not approvals. No website implementation or deployment is included.

| Requirement / section | Reconciled interpretation |
| --- | --- |
| Branding; FR01 | Approved Dr Creative Studio logo only. Actual master moved to `branding/Logo/dr-creative-studio-logo.png`; approval record and CSS in that folder; foundations under `branding/Foundation`. Shared logo/Instagram and light/dark behavior retained |
| Section 2; FR13; section 9 payment; packages 4/7 | Online payments mandatory at launch. Remove reliance on offline payment/COD and “future payment release.” Request submission is not production confirmation |
| FR02/03/07/13/15/16; D04; stock acceptance | No stocked materials/finished goods or stock allocation/reservation. Model supplier availability, studio capacity, order-specific procurement and quantity limits. Replace “two buyers last stock” test with concurrent payment/cancellation/procurement gate tests |
| FR04 | Retain combined filters/search/sort and filter-preserving pagination; starting-price filtering is proposed and labeled |
| FR05/23/25; sections 2/9/12/13 | AI recommendations and preview viewer deferred by agreement. Curated collections/new arrivals at launch; future AI contracts retained. AI tests apply to later releases |
| FR10/24 | Manual customization recommended launch. AI customization suggestions now deferred by owner agreement on 26 October; all three AI features are later scope |
| FR06–09 | Google auth, public browsing, authenticated cart, persistent cart, multiple wishlists and themes retained |
| FR11; D03/05 | Estimate uses admin material/design selling prices, separate from internal costs. Final quote follows feasibility review. Customer explicitly accepts immutable revision with shipping/tax/timing. Money/tax rules still need approval |
| FR12 | Receiver/address/contact/Google Maps location retained. India only agreed. Link-entry implementation recommended; address-only outage fallback, uploads and extra fields remain decisions |
| FR13/14 | Separate request, quote, money and fulfillment states. Pay 100% online after quote acceptance. Preserve snapshots; no paid/production claim from submission or browser success |
| FR15; D07 | Whole/partial customer changes/cancellation within four hours of original submission, unchanged by modifications/approval/acceptance/payment. Admin may cancel later. No procurement/production until full payment and original window expiry. Decline/expire unaccepted quote remains distinct. Strict exact boundary/evaluation timestamp still proposed |
| FR13/15 payment and refund rules | Payment due +4h from first acceptance with +2h/+3h reminders; neither clock resets after modification. Automatic cancellation for verified nonpayment after required reminders; missing reminders during downtime holds cancellation and triggers recovery notice. Full/partial refunds without fees agreed; cancelled items and tax refunded, admin recalculates shared shipping/design charges for retained quote acceptance |
| FR16/17/18 | Catalog/specification/options/users admin retained; archive history, version selling rules, restrict roles and internal costs. No stock editing assumption |
| FR19/20 | Sponsored placements and new-request/cancellation admin notices retained. Email/outbox recommended, commercial ad billing not implied |
| FR21/22 | Purposeful tracking with optional analytics/personalization choice recommended; recent views recommended launch; privacy/history limits and retention require approval |
| FR26 | Reporting retained. Basic launch reporting recommended; detailed acceptance scope needs approval. Add verified captures/refunds/fees and estimated/actual contribution; distinguish quote value, cash collection and accounting revenue |
| Sections 10–13 | Replace initial inventory inputs with supplier/material/design selling/cost/lead-time data. Reorder phases for launch payments. Apply updated acceptance scenarios and recovery requirements in design |
| All other requirements | Remain relevant unless explicitly superseded above. No implied removal of requested functionality, quality requirements or business-review decisions |

Review order: confirm AI suggestion scope, cancellation edge rule, quote/payment deadlines, refund policy, tax/shipping treatment, permissions and budget/recovery target. The design decision tables identify proposals and their dependent release gates.
