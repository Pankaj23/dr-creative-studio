# Dr Creative Studio — System Design Document

Version 0.3 | Updated 26 October 2026 | Design draft incorporating approved business rules and development constraints

**Visual and development requirements:** Modern, elegant and themed colorful interface; latest stable compatible releases; no paid/restricted libraries or dependencies. See [Visual Direction and Dependency Policy](Visual%20Direction%20and%20Dependency%20Policy.md) for palette, commercial-use license checks, version pinning and separation of software licenses from service costs. Previous hosting suggestions remain unselected options.

**Policy update, 26 October 2026:** Read [Business Decisions 2026-10-26](Business%20Decisions%202026-10-26.md) first. It supersedes conflicting policies below: all AI deferred; whole/partial changes within the original four hours; admin cancellation later; payment within four hours of quote acceptance with two reminders; full or partial refunds without deductions; admin tax/shipping; cost-first operations with graceful downtime and payment reconciliation. Earlier unresolved proposals remain proposals only where the addendum has not settled them.

This is a design proposal, not approval to implement, buy services, or deploy. It reconciles User Requirements v1.2 with the later business decisions supplied for this chat. Those decisions take precedence wherever the two conflict. The original requirements remain preserved; the companion reconciliation identifies changed interpretations. All technology selections, operating targets and policy defaults below are recommendations unless explicitly marked **Agreed**.

## 1. Business outcome and release boundary

Enable a small handmade art business to receive feasible requests, agree clear quotes, collect payment and fulfill made-to-order artwork with an auditable history. Keep artist review central and recurring costs proportionate to actual demand. Margin visibility supports decisions; it cannot guarantee maximum profit.

**Agreed:** Brand is Dr Creative Studio, Instagram [@dr.creative.21](https://www.instagram.com/dr.creative.21/). Use `branding/Logo/dr-creative-studio-logo.png` unchanged on light surfaces and the same image rendered white on dark surfaces using the supplied CSS treatment. Do not substitute rejected concepts. Shared layouts show logo and Instagram on all site pages, including administration. External Google and gateway screens are outside that layout. Honest pricing, personal craftsmanship and thoughtful resource use follow the Brand Foundations.

**Agreed:** Public browsing; Google authentication before adding to cart or submitting. Submission creates a request awaiting admin review, not a confirmed production order. Estimate from admin-defined material and design selling prices. Admin confirms feasibility, final price, shipping and expected delivery timing. Customer explicitly accepts that quote and pays 100% online by UPI or debit/credit card. No COD. No procurement or production before full verified payment AND expiry of the original four-hour cancellation window. No stocked raw materials or finished goods. India delivery initially; architecture permits future countries.

**Agreed scope change:** AI artwork recommendations, AI previews and FR24 AI customization suggestions are all deferred. Manual customization, recently viewed and basic reporting remain recommended launch features. Other original scope remains relevant; detailed reporting can follow incrementally only with owner approval of its launch acceptance scope.

Recommended launch includes gallery carousels, unique art numbers, details, quantities, filters/search/sort/pagination, themes, persistent cart, multiple private wishlists, manual customization and estimates, checkout receiver/address/contact/Maps location, request/quote/payment/history/cancellation, administration, sponsored slots, email notifications, purposeful activity tracking and reporting. Curated featured collections and new arrivals replace AI recommendations; label curated trends honestly. No automatic Instagram import, courier integration, advertising billing or reference uploads is implied.

## 2. Architecture and stack recommendation

Use one modular application, one relational database and a durable background worker. These are logical boundaries, not microservices. Keep business transactions together and avoid queues, search clusters, warehouses or AI infrastructure that launch does not need.

```mermaid
flowchart LR
  U[Customer or administrator browser] --> A[Web application and server APIs]
  A --> D[(PostgreSQL)]
  A --> S[Object storage and image CDN]
  A --> G[Google sign in]
  A --> P[Hosted payment checkout]
  P --> W[Signed webhook inbox]
  W --> D
  D --> B[Scheduled worker: outbox and reconciliation]
  B --> E[Transactional email]
  B --> P
  A --> M[Google Maps location link]
```

| Layer | Proposed choice and reason | Alternative / decision trigger |
| --- | --- | --- |
| Web and server | TypeScript, Next.js, responsive shared components; server-render public catalog and keep mutations on trusted server | Django with PostgreSQL if the maintainer is more comfortable with Python; workflow design is unchanged |
| Data, Google auth, images | Managed Supabase PostgreSQL/Auth/Storage to reduce operations; SQL transactions implement workflow gates | Separate managed PostgreSQL, OAuth library and S3-compatible storage reduce vendor coupling but increase integration work |
| Hosting | Commercial Vercel plan for simplest Next.js operation, subject to approved recurring budget | Commercial managed Node host/container with scheduled worker; compare total operations effort and measured spend, not headline free tiers |
| Payments | Razorpay hosted checkout as first evaluation candidate for Indian UPI/cards; server adapter hides provider specifics | Evaluate another Indian gateway if onboarding, support, refund terms or fees fit better; no provider contract selected |
| Jobs | PostgreSQL inbox/outbox plus a scheduled worker, bounded batches, leases and retries | Managed queue once backlog/throughput warrants it |
| Email | Provider-neutral transactional adapter; evaluate deliverability, Indian recipient delivery, domain setup and cost before choosing vendor | In-app admin inbox always available as source of truth |
| Search/reporting | Indexed SQL search, filters and rollups | Dedicated search or analytics system only after measured need |

Use supported stable framework/runtime versions at implementation time; pin dependencies and lockfile. No current version number is assumed here. Keep database migrations and business logic portable. Managed service convenience does not remove backup, privacy or authorization responsibilities.

Official documentation checked 18 October 2026: Vercel Hobby is limited to personal/non-commercial use [S1]. Supabase plans and included usage are published on its pricing page [S2]; production budget must include backups and separate environments. Its database backups do not back up Storage objects [S3]. Cost controls have exclusions, so a spend cap must not be presented as a total invoice ceiling [S4]. No exact monthly total or gateway fee is committed in this design.

## 3. Module responsibilities

| Module | Owns | Must not do |
| --- | --- | --- |
| Identity/access | Google identity mapped by provider subject, session, customer status, roles, consent/preferences | Grant admin from public signup, use email alone to merge identities |
| Catalog/discovery | Stable unique art number, draft/published/archived artwork, images/specifications, filters, curated collections, sponsored slots | Rewrite historical order items or count sponsored slots as organic matches |
| Configuration/pricing | Versioned compatibility rules, material/design selling components, estimates, validation | Reveal supplier costs, invent unpriced options or let browser choose amount |
| Customer collections | Account cart, private multiple wishlists, permitted recent history | Treat cart as supply reservation |
| Requests/quotes | Submission snapshots, immutable cancellation deadline, feasibility review, versioned quotes and explicit acceptance | Mark submission as payment or production approval |
| Payment/refunds | Attempts, gateway binding, verified captured funds, refunds, disputes, reconciliation | Start production based on browser success alone |
| Operations/procurement | Supplier feasibility, order-specific purchasing, receipts/costs, production, dispatch, delivery | Reserve fictional stock or bypass payment/time gate through status labels |
| Notifications | Durable events, configured admin recipients, customer messages, retries and delivery evidence | Roll back a valid request when email fails |
| Reporting/privacy | Essential commercial rollups, optional event dictionary, retention jobs, restricted history/exports | Collect unrestricted form content or claim complete visitor measurement |
| Future AI adapter | Feature-specific input/output contracts and catalog validation, disabled at launch | Change price, accept a quote, spend money or start an order autonomously |

## 4. Customer and administrator journeys

Gallery cards show carousel, visible art number, key specs, estimate/starting-price label, quantity and Add to Cart. Required options open configuration before addition. Restore intended action after login with a single-use action key; revalidate before adding. Carousels and cart controls do not trigger card navigation. Images retain original colors in dark mode.

Use URL query parameters for search, filters, sorting and page. AND across groups, OR within groups; reset page on changed criteria; stable sort includes artwork ID. Suggested page size 12. Filter on displayed starting price, clearly labeled, pending owner approval. Availability means option feasibility and studio capacity, never stocked quantity. Admin can temporarily close requests or impose quantity/capacity limits; feasibility remains provisional until review.

Cart persists by account; configurations with different options stay separate. Revalidate prices/options before submission and require review after changes. Server snapshots each submitted line, quantity, config, selling estimate, rule version, recipient, address and Maps reference. Keep original request permanently identifiable even when a quote changes. One address per request proposed; India country enforced server-side. Use a Google Maps share-link field initially; validate allowed Google Maps host formats, never fetch arbitrary submitted URLs. Manual link entry supports denied geolocation. Do not collect live location continuously. Address-only fallback during Maps outage remains a business decision because original scope requires Maps location.

Admin reviews material/supplier availability, cost, effort, capacity, shipping and timing, then issues a versioned final quote. Customer sees all line prices, tax treatment, shipping, total, expected dispatch/delivery range, expiry and cancellation deadline before explicitly accepting. Acceptance is recorded separately from starting checkout. Customer can decline an unaccepted quote or let it expire after four hours; this is distinct from customer cancellation. Customer-facing wording must make that distinction clear.

## 5. State model and invariants

Do not encode everything in one editable status string. Store independent request, quote, funds and fulfillment states with a derived customer summary. Admin chooses display labels mapped to controlled internal states. Renaming a label never grants a transition.

| Dimension | Proposed states |
| --- | --- |
| Request | awaiting_review, active, partially_cancelled, customer_cancelled, admin_cancelled, cancelled_unpaid, rejected, closed_without_acceptance, exception_hold, fulfilled |
| Amendment | requested, under_review, revised_quote_offered, accepted, declined, resolved, exception_hold; per-line quantity/configuration diffs and immutable parent revision |
| Quote revision | draft, offered, accepted, declined, expired, superseded, withdrawn |
| Payment attempt | created, pending, authorized, captured, failed, expired_or_abandoned, reconciliation_required |
| Refund obligation | pending, submitted, processing, succeeded, failed, manual_review |
| Fulfillment | not_started, ready_for_procurement, procuring, materials_received, in_production, ready_to_dispatch, dispatched, delivered, exception_hold |

Authorized payment is not captured payment. Funds summary is derived from immutable captured transactions, confirmed refunds and unresolved disputes. A pending refund or dispute blocks production. Payment settlement into the merchant bank account is a separate reconciliation metric, not the production gate proposed here.

**Hard invariants:**

1. `submitted_at` and `cancel_deadline = submitted_at + 4 hours` are immutable server timestamps. Quote revision, admin approval, acceptance, payment and retries never reset them.
2. Customer cancellation uses the approved four-hour entitlement. Proposed exact technical policy is `db_now < cancel_deadline`; at equality reject. This strict boundary is not yet confirmed. Proposed timestamp is database time after acquiring the request lock, not client click or untrusted arrival time; explicitly approve this edge policy and communicate connection-delay risk.
3. Procurement/production requires request active, current accepted quote, exact verified full captured payable amount in matching currency, no refund/dispute/exception hold, and `db_now >= cancel_deadline`. Recheck in the same locked transaction for each first procurement/production action. A worker's prior “ready” flag is insufficient authorization.
4. Whole or partial customer cancellation/modification within the original window is allowed even after approval, acceptance or payment. A cancellation atomically disables affected line/quantity actions. Captured funds attributable to cancellation produce a no-fee refund obligation; refund completion never revives cancelled quantities. Admin may also cancel after the window with an audited reason. Partial actions preserve the retained lines and original timestamps.
5. New quote amount/configuration/shipping/timing requires a new immutable revision and explicit fresh acceptance. Never mutate an accepted quote or transfer its acceptance to another revision.
6. Provider funds that cannot be safely allocated to the accepted quote go to exception/refund handling; never infer consent or revive cancelled, rejected, expired or declined requests.

| Trigger | Preconditions and atomic result |
| --- | --- |
| Submit | Authenticated, valid cart/contact/location, India; create awaiting_review request, original snapshots/deadline, event and idempotency result |
| Admin issues quote | Review recorded; awaiting_review/active, no cancellation; offer revision, set active; notify customer; no payment yet |
| Accept | Customer owner, latest offered quote, before quote expiry, exact revision/version; record accepted terms/time; first acceptance fixes payment deadline at +4h; later acceptance preserves it; no implicit payment |
| Decline | Customer owner, offered and unaccepted; record declined, close without acceptance; allowed regardless of four-hour deadline |
| Quote expires | Offered and unaccepted at expiry; expire and close without acceptance; acceptance uses time guard even if worker is late |
| Start payment | Current accepted quote, request active, within payment deadline, no unresolved payable attempt; bind exact quote/amount/currency |
| Captured verified | Record money once; allocate only to valid accepted revision within approved deadline policy; otherwise hold and create proposed refund obligation |
| Customer cancels/modifies | Owner, eligible original clock and valid line quantities; append cancellation/amendment; preserve both clocks; reconcile pending money; cancellation creates refund obligation; revised retained terms need acceptance |
| Reminder / unpaid expiry | At first acceptance +2h/+3h issue distinct reminders. At +4h reconcile/lock; full payment suppresses cancellation, unknown funds or unresolved amendment hold; verified nonpayment after both reminders leads to cancelled_unpaid. Downtime missing reminders creates reminder hold and recovery notification, not immediate cancellation |
| Admin cancellation | Separate permission, whole/partial, reason/audit; may occur after four hours; stop affected procurement/production work and create no-fee full/partial refund obligation |
| Procurement starts | Full invariant 3 gate; record buyer, supplier, quantities, expected costs and external purchase commitment |
| Production starts | Same payment/time/hold gate plus sufficient received materials or approved operational readiness; record actor/time |
| Dispatch/delivery | Permitted predecessor, audit, tracking and timestamps; no customer ability to edit |
| Admin rejects | Proposed only before acceptance/payment; after either, use exception hold and approved resolution/refund process |

Repeated terminal commands return original outcome where appropriate. Admin cancellation after four hours is approved; it cannot bypass audit/refund obligations. Returns, replacements and unresolved address/amendment exceptions remain separate policy questions. Holds must be visible and owned by an administrator.

### Quote and payment deadlines — approved payment rule and proposed offer validity

Offer validity of 48 hours from issue remains proposed. Payment is due four hours from first acceptance of the final quote, with reminders at +2h/+3h. Revisions preserve the payment deadline and original cancellation/modification deadline. Offer expiry no longer expires an accepted quote. At payment expiry, verify nonpayment and reminder evidence before automatic cancellation. During downtime, missing required reminders puts cancellation on hold; notify on recovery and route for review. No recovery extension duration is approved. Unknown payments and unresolved amendments must be reconciled/held rather than automatically treated as unpaid.

Proposed conservative late-payment policy: if capture cannot be verified and allocated while the payment remains eligible, hold and refund rather than automatically fulfill, including a provider capture reported after the local deadline. This can refund a legitimately timely payment whose callback was delayed; owner must approve whether authenticated provider capture time plus reconciliation should instead permit allocation. Until approved, never purchase materials against uncertain funds.

To revise a quote after an eligible amendment: stop affected checkout and reconcile pending attempts, preserve earlier acceptance/snapshots, then offer a new revision for explicit acceptance without resetting either clock. A capture during revision enters reconciliation hold. Captured amounts remain credited once. Proposed adjustment mechanism refunds decreases and collects accepted increases through separate attempts. No procurement against an unresolved amendment. Partial cancellation refunds cancelled items and their tax; admin recalculates shipping/shared design charges for acceptance of retained terms. That acceptance must not delay an already valid cancellation/refund.

## 6. Payment reliability and race handling

Razorpay documents asynchronous delivery, retries, duplicates and potentially out-of-order webhooks [S5]. Verify signatures against raw bytes with a controlled rotation overlap [S6]. Use provider-hosted payment entry; do not collect/store PAN, CVV, UPI PIN or credentials. Methods and merchant enablement must be validated during onboarding [S7]. Refund completion is an asynchronous financial outcome, tracked separately from cancellation [S8].

**Local transaction protocol:** serialize request-changing commands by locking its row, then related quote/attempt rows in a consistent order. Use optimistic version checks for stale admin/customer forms. Keep gateway HTTP calls outside database locks. First commit a local payment intent with unique request/quote key; worker or server creates provider order with correlation reference and saves response. If response is lost, mark unknown and reconcile; never blindly create or charge again. Provider order creation is not assumed idempotent. Permit only one unresolved payable attempt per quote using a unique constrained active slot. A second attempt needs verified closure/reconciliation of the first.

Webhook endpoint validates body size, signature and expected environment, durably inserts `(provider, event_id)` inbox row, then acknowledges. If durable insert fails, return failure for retry. Worker fetches authenticated provider state as necessary and verifies merchant/account, provider order, payment ID, amount, currency and captured status before allocation. Unique provider payment ID prevents duplicate credit even across different event IDs. Out-of-order failure/authorized events cannot downgrade captured funds. Unknown references are quarantined and alerted, not attached by amount alone. Browser return is a prompt to verify with gateway API, never evidence of payment by itself.

Cancellation and payment handler share the request lock. If capture commits first, cancellation creates refund obligation. If cancellation commits first, later capture creates refund obligation against the cancelled request. Neither path enables production. Cancellation itself must succeed despite gateway outage. An attempt created just before cancellation may complete externally; record it and reconcile/refund. At the deadline, cancellation and procurement serialize; the same authoritative clock policy determines eligibility. No scheduler timing dependency is allowed.

Use unique operation IDs for submission, acceptance, cancellation, payment creation, refund and production commands. Idempotency key scope includes actor and endpoint; store payload hash/result, reject key reuse with different content. Keep financial deduplication records as long as relevant financial history. An external refund timeout is unknown, not failure: reconcile provider refunds before retry. Store desired refund, provider reference, attempts and immutable completed refund entries; total refunds cannot exceed capture. Do not promise exactly-once external delivery; aim for effectively-once local business effects with reconciliation.

**Approved refund rule:** whole cancellation refunds the full paid amount including shipping/tax with no customer fees. Partial cancellation refunds cancelled items and their tax; admin recalculates shared shipping/design charges in a revised retained quote for acceptance. No hidden deduction or retrospective charge increase. Merchant gateway costs are internal costs. Record refund obligations immediately; customer sees pending until verified completion. Refund timing, failed refund operations, tax correction documents and disputes still need review. Refunding duplicate/unallocatable captures to the original payment source is the recommended safe mechanism; never revive a cancelled request.

Run bounded reconciliation every five minutes for pending/unknown payments and refunds, plus daily ledger-to-provider checks of captures, refunds, settlements and fees. These intervals are targets, not provider guarantees. Alert on old unresolved attempts, disabled webhook, mismatches and duplicate captures. Abandoned checkout receives no paid status, procurement or automatic retry charge; preserve history, expire per approved policy and offer a safe retry after reconciliation.

## 7. Data model

Use UUID primary keys internally; separate human-readable request and art numbers with database uniqueness. Foreign keys, check constraints and unique indexes enforce core rules. Store monetary values as integer minor units with currency; avoid binary floats. Proposed launch INR only and Asia/Kolkata display; store UTC timestamps. Future currencies require separate quotes/payment providers, not conversion of historical values.

| Entities | Key contents / relationships |
| --- | --- |
| user, external_identity, role_grant | Provider subject unique, status, preferences; grants with actor and audit; no Google password |
| artwork, artwork_image, category, specification | Unique permanent art number; publication state; ordered images/alt text; archived items retain identity |
| option_group, option_value, compatibility_rule, pricing_version | Applicable combinations, units, selling component prices, effective versions; version activation atomic |
| material_option, supplier, supplier_offer | Internal cost basis, lead time, last availability check, supplier reference, minimum purchase quantity; restricted internal access; no on-hand stock field |
| cart, cart_line | User FK; config JSON and hash, quantity, last validated version; one cart per user |
| wishlist, wishlist_item | Owner, name; unique list/artwork pair |
| request, request_line, delivery_snapshot | Customer, immutable original submission/deadline, state/version; immutable art/config/estimate snapshots and quantity; receiver/address/Maps held privately |
| quote, quote_line, quote_acceptance | Unique request/revision; immutable terms/line breakdown, selling subtotal, tax basis/amount, shipping, discount, grand total, delivery range, expiry; acceptance user/time/terms digest |
| amendment, amendment_line, line_cancellation | Original and revised line IDs/quantities/configuration, actor/time/reason, feasibility and acceptance, cancelled quantities, immutable reference to original request deadline; no destructive edits |
| payment_schedule, reminder_delivery, recovery_hold | First acceptance and fixed +4h deadline; unique request/reminder number, +2h/+3h due time, channel delivery evidence, holds/recovery notices; separate from cancellation deadline |
| payment_attempt, payment_transaction, allocation | Accepted quote FK, local intent, provider order/payment IDs, amount/currency/status; unique provider IDs; immutable funds ledger |
| refund_obligation, refund_attempt, refund_transaction, dispute | Reason, linked capture, requested/confirmed amounts and status; no silent deletion |
| procurement, procurement_line, cost_entry | Request FK, supplier, planned/committed/received state, purchase receipt, shipping/material/labor/packaging/fees, estimated vs actual cost, actor; gate before external commitment |
| fulfillment, status_event | Controlled state, tracking, expected and actual times, public label mapping; append-only actor/reason/history |
| inbox_event, outbox_event, job_attempt | Dedup IDs, schema, minimal payload, retry time, lease expiry, processed result and dead-letter state |
| promotion, placement, collection | Creative, allowlisted destination, sponsored flag, schedule UTC, priority; separate from organic pagination/count |
| preference_receipt, recent_view, activity_event | Purpose and notice version, opt-in state; limited sanitized fields, TTL/clear generation; unique recent owner/artwork |
| audit_event, report_rollup | Sensitive admin actions/access; metric version and refresh time, aggregate facts |

Snapshots include readable labels, measurements, thumbnails/asset version and price components so archived options cannot erase meaning. Restrict snapshot edits; corrections append amendments without overwriting original evidence. Assets referenced by retained orders cannot be garbage-collected until their retention rule allows it. Store internal costs separately from customer-selling snapshots and public responses. Save final quote display/terms version and acceptance evidence; do not log sensitive raw payloads indiscriminately.

### Pricing and margin

Proposed estimate: quantity × (admin-defined material selling components + design selling component + applicable option selling adjustments). Each component states whether per unit or per request; charge a per-request design fee only once when configured that way. Server rejects missing prices instead of treating them as zero. Store calculation version and rounding rule. Proposed rounding is final minor-unit component arithmetic; percentage/tax ordering requires approval. Final quote may differ after review and must explain the new total.

Keep procurement costs, artist labor (hours × internal rate), packaging, supplier freight, customer shipping cost, gateway fees, refunds and rework separately. Expected contribution = net selling proceeds excluding tax − expected variable costs. Actual contribution uses actual costs and fees; show incomplete-cost indicator. Contribution margin % uses net selling proceeds as denominator, null for zero. This is not net profit: allocated overhead, owner compensation and accounting treatment need separate definitions. Report cancellations and refund liabilities separately; do not count submitted or accepted quote value as collected revenue. Recommend warning on quotes below a configurable margin floor; owner may approve with a reason, but this never overrides customer/payment rules.

No initial inventory or reservation workflow. Supplier availability is a timestamped indication, not a guarantee. Admin confirms feasibility before quoting; after funds/time gate procure per request. Minimum-order surplus, unavailable materials or supplier substitutions need owner handling. Never substitute agreed materials without customer approval. Until a surplus policy is approved, record attributable purchase cost without making surplus purchasable stock.

## 8. API and integration boundaries

Version server endpoints `/api/v1`. All mutations require authorization, validation and idempotency where effects can repeat. Return stable machine error code, readable recovery guidance and correlation ID; never expose internal cost or secret payloads. State conflicts return 409; invalid config 422; cancellation ineligibility includes the immutable deadline.

| Boundary | Example operations |
| --- | --- |
| Public catalog | GET artworks with canonical filters/page/sort; GET artwork by art number; GET collections/promotions |
| Configuration | POST estimate with artwork/options/quantity; returns validated selling breakdown and version, never procurement costs |
| Collections | GET/POST/PATCH/DELETE own cart and wishlists; permitted recent-view/clear endpoints |
| Request | POST requests from validated cart with idempotency key; GET own requests/detail/history; POST cancel |
| Quote | GET current quote; POST accept or decline with quote ID/revision/terms digest; no generic customer price-edit endpoint |
| Payment | POST quote payment-attempt; GET own attempt verified status; POST provider webhook with signature instead of customer session |
| Admin | Separate catalog/options/pricing, review/quote, procurement, controlled status-transition, notification-recipient and reporting endpoints |
| Privacy/reporting | PATCH preferences; DELETE recent history; privacy request workflow; permission-gated aggregate reports/exports |

Payment adapter: create/retrieve provider order, retrieve capture, request/retrieve refund, verify webhook and normalize event. Never take arbitrary amount/currency from browser. Auth adapter supports Google only initially with minimum profile/email scopes. Maps adapter initially stores validated link; optional interactive Google Maps APIs require separate billing/key restrictions and review before activation. Email adapter consumes outbox events with deterministic message key, avoiding full address/contact in email. Manual courier tracking uses validated links; no promised delivery integrations.

Future AI contracts receive only approved catalog/configuration IDs and permitted preference context, return candidate IDs/options or private illustrative asset references. Revalidate compatibility and prices outside AI; version prompts/model, bind images to config digest, expire stale results, cap spending and support deletion. No AI credentials, provider calls or preview storage are needed at launch. FR24 activation requires a scope decision and its own evaluation/security tests.

## 9. Permissions, security and privacy

| Role proposal | Access |
| --- | --- |
| Visitor/customer | Public catalog; authenticated customers only their own collections, requests, quotes, payment summaries and preferences |
| Catalog editor | Catalog/specifications/options/curated and sponsored content; no customer addresses, supplier costs or financial records by default |
| Operations | Review, quote and fulfill; necessary contact/location; supplier costs as explicitly granted |
| Finance | Reconciliation/refunds/margin and restricted export; no role management |
| Reporting | Aggregate reports; individual histories and export are separate grants |
| Owner | Grants/revocation, settings and sensitive finance permissions; no invariant bypass |

For a single owner, combine grants in one account; retain permission boundaries for later staff. Require strong admin authentication/MFA supported by the selected auth setup, reauthentication for sensitive finance/grant actions, last-owner protection and audit. Proposed role revocation effective on the next privileged request through database grant checks. A suspension blocks new shopping mutations but preserve access to existing order support and eligible cancellation/refund actions; exact suspension policy needs owner approval.

Enforce ownership and permission on every server path, database row policies as defense in depth, private storage for sensitive assets, short-lived signed URLs, restricted service keys, HTTPS, secure HttpOnly SameSite cookies, CSRF protection, CSP and rate limits. Validate admin image uploads by decoded format/size, strip metadata, generate safe derivatives; customer reference uploads remain unapproved. Redact tokens, contacts, precise location, payment credentials and free text from logs. Restrict outbound link schemes/hosts and prevent server-side arbitrary URL fetching.

Essential transaction/security records are necessary for ordering and safe operation. Optional analytics and personalization are separately off until affirmative choice (proposed). Declining does not block purchase. Use a field-level dictionary with event purpose, consent category, access, retention and schema. Optional launch events: artwork detail view, filter/search category (sanitized or allowlisted), cart/checkout funnel, configuration completion, promotion impression/click and preference change. Avoid session replay, keystrokes, fingerprinting, off-site history, unrestricted search/form text and precise GPS analytics. Use authoritative server facts for submission, acceptance, captures, refunds and fulfillment.

Recently viewed proposal: 20 unique actual detail views, most recent first, 30-day expiry, per-item delete and clear. Guest history browser-local only after preference; account history private and opt-in for cross-device use. No silent guest/account merge. Logout clears account-specific client caches. History clear increments a generation token so delayed events cannot resurrect it. Use current catalog details for display while hiding unpublished items.

Proposed retention for review: optional raw activity 90 days, recent views 30 days, sanitized application logs 30 days; derived personal profiles expire with their source and withdrawal/clear. Transaction, invoice, finance/audit and backup retention must be approved after accounting/legal review; do not invent statutory durations. Separate receiver data from purchaser profile; collect only delivery needs. Privacy requests follow a tracked export/correction/deletion workflow, retain only approved required transaction fields and document exceptions. Backups have defined expiry and restoration tombstones to reapply deletions. No compliance certification is claimed.

Reporting defaults to aggregates. Individual histories require purpose, explicit grant and audited access; exports are permission-gated, masked and time-limited. Define measured sessions (proposed 30-minute inactivity), bot/staff exclusions, opt-in coverage, timezone, funnel windows and attribution before release. Sponsored impressions proposed as at least 50% visible for one second only when analytics permitted; report this chosen definition. No behavioral attribution without choice; distinguish correlation from causation. Dashboard freshness target 15 minutes with visible last-refresh time. Essential commercial reporting works without optional behavior tracking.

## 10. Deployment, recovery and observability

No deployment is performed by this document. Proposed environments: local development, isolated staging with synthetic data/test gateway keys, production with separate database/storage/secrets. Preview builds must not access production records. Automated pipeline performs type/build checks, selected tests, migration validation and dependency/security checks; reviewed migrations are additive first, destructive cleanup later. Back up before migrations and rehearse rollback/forward repair; application rollback must remain compatible with the migrated schema.

Keep business-owned domain, Google/gateway/email/provider accounts, admin access and billing records. Configure OAuth redirect allowlists, domain TLS, email SPF/DKIM/DMARC, production webhook secrets and alert recipients. No secrets in repository/browser. Before opening orders, validate real merchant enablement of required methods and perform a controlled live payment/refund test with owner authorization. Publish reviewed quote/cancellation/refund/shipping/privacy terms and support contact.

Backups: managed database backups plus encrypted independent export, and separate versioned asset backup/manifest. Supabase database backups alone do not recover Storage binaries [S3]. Proposed baseline RPO 24 hours/RTO eight hours is insufficient to assume all recent payments are safe after failure: replay gateway records and compare accepted quotes/allocations before resuming procurement. Recommend funding tighter transaction recovery/PITR if loss tolerance requires it. Store essential acceptance and transaction evidence in durable recovery exports; payment provider evidence alone cannot reconstruct lost customer consent/configuration. Approve recovery target/budget before launch. Test a full isolated restore including objects, access policies, tombstones, jobs and provider reconciliation; pause outgoing financial jobs during restore to prevent duplicate refunds. Re-enable only after checking inbox/outbox watermarks and external effects.

Instrument sanitized structured logs and request/job correlation IDs. Monitor failed webhooks, oldest inbox/outbox item, reconciliation age, mismatches/refund liabilities, invalid procurement attempts, job leases, notification delivery, database capacity, uptime and provider usage. Alert owner on unresolved funds, failed refunds, missing backup and persistent job failures. Dashboard shows operations queue even if email is unavailable. Dead-letter jobs require reviewed replay with original idempotency keys. Maintain runbooks for gateway outage, delayed callback, refund failure, supplier failure, compromised admin, restore and role revocation.

## 11. Scale and operating cost assumptions

Planning envelope, not business forecast: 500 published artworks, four optimized images each, 10,000 visits/month, 100 requests/month, two staff, peak 20 concurrent visitors. Verify with actual business expectations. Test initial safety at 50 concurrent browsing sessions and bursts of ten commerce commands/second with synthetic gateway responses; adjust before committing latency targets. Proposed p95 server read/estimate under one second and useful mobile main content within three seconds under a documented device/network test profile. Third-party checkout latency excluded and reported separately.

Optimize images and CDN caching; private pages uncached, public cache invalidated on publication/pricing changes, checkout always revalidates. Index art number, searchable fields, filter join keys, request owner/date, quote revision, provider IDs and job readiness. Bound query/page sizes and upload size; pool connections; purge expired raw events and job payloads. Increase capacity when measured latency, connection pressure or queue age breaches targets. Split worker/search/reporting only when evidence warrants it.

Monthly cost model = commercial application hosting + managed database/auth/storage + image bandwidth + scheduled compute + email + domain/DNS + backups/monitoring + payment fees/taxes/refund costs. Include staging compute and restore testing. AI/Maps API spend is zero by design only while no such API is activated; Maps share links avoid an embedded API integration. Fees and bank/merchant eligibility must be checked in the selected contract, not assumed from payment method. Review actual invoice and margin monthly; usage alerts at proposed 50/80/100% of approved budget. Limit optional events, image sizes and expensive queries; never disable financial safety or backups simply to meet spend targets. Cost caps may stop optional functions but must preserve payment/refund ingestion and safety. No numeric total is stated without current selected-plan/region/usage evidence.

## 12. Delivery phases and acceptance

These phases sequence work; they do not silently remove original requirements or authorize implementation.

1. **Policy and design approval:** Confirm open decisions below, sample catalog/configurations, costing, final quote content, mapped labels, permissions, operating/recovery budget and AI suggestion scope.
2. **Foundation/discovery:** Brand layouts, themes, responsive gallery/details, Google auth/permissions, admin catalog/options, filters and pagination.
3. **Configuration/collections:** Authoritative estimates, cart, wishlists, manual customization, preferences/recent views and approved event dictionary.
4. **Commerce and operations:** Request/quote acceptance, hosted payments, cancellation/refunds/reconciliation, supplier/procurement records, fulfillment and durable notifications. This is mandatory launch work.
5. **Merchandising/reporting:** Curated content, sponsored placements, approved FR26 reports including funds/margin, retention/export controls. Confirm detailed reporting acceptance scope rather than automatically postponing it.
6. **Launch qualification:** Recovery/security/accessibility/payment checks, business acceptance and operating handover. AI recommendations, previews and FR24 customization suggestions are separate later releases.

| Acceptance group | Required evidence |
| --- | --- |
| Original storefront | 360/768/1440 widths, keyboard and touch, both themes, exact logo/Instagram across pages; card carousel/quantity controls; unique art number; filter-preserving pagination/back; login restored once |
| Collections/configuration | Cross-device cart and multiple private wishlists; compatibility and quantity validation; changed prices explained; versioned estimates and snapshots; recent A/B/A yields A/B and clear survives delayed sync |
| Request and quote | Retry creates one request; estimate labeled provisional; original clock unchanged after review/acceptance/payment/revision; only current revision accepted; shipping/tax/timing visible; quote decline/expiry after four hours works |
| Clock/concurrency | Fake clock and database integration tests at deadline minus epsilon/equality/plus epsilon; cancellation vs payment/procurement in both commit orders; scheduler delayed; client clock tampering; policy-specific timestamp tests |
| Payment safety | Sandbox UPI/card success/failure/pending/authorized-not-captured; browser forgery; wrong amount/currency/order/account; raw signature verification; duplicate/out-of-order events; webhook outage and API reconciliation |
| Financial edge cases | Cancellation before/after capture; delayed capture for cancelled/expired/superseded quote; duplicate captures; unknown create/refund timeout; partial/mismatched payment held; abandoned checkout; refund retries/reconciliation and no double refund |
| Production/procurement | Cannot purchase or start before BOTH gates; cancelled request never revived; recheck under lock; supplier failure holds workflow; price/config edits leave historical records intact; no inventory reservation assumption |
| Access/privacy | Cross-account access denied at server/database/storage; admin grants enforced; revocation/suspension policy; internal costs hidden; tracking opt-out/withdrawal; no sensitive payloads; audited individual history/export |
| Notifications/promotions | Submission/cancellation notify configured admins; failures/retries do not repeat business effects; sponsored label/schedule and organic counts correct; malicious links rejected |
| Reporting/recovery | Known dataset reconciles quotes/captures/refunds/fees/margin, incomplete costs flagged; no submitted-value-as-revenue; timezone/duplicates/zero-denominator/coverage; database+asset restore and financial replay rehearsed |

Automate meaningful money/time/state/authorization tests; supplement with artist review and end-to-end business scenarios. Release gate: approved dependent policies, no critical money/access/state defects, merchant live readiness, successful restore, trained operations owner and documented support/refund process. Do not enable ordering while mandatory rules remain unresolved.

## 13. Concise decision log

| ID | Decision / status | Consequence |
| --- | --- | --- |
| A01 | Agreed brand and master logo | Use relocated actual master, never rejected variants |
| A02 | Agreed request → review → accepted final quote → full online payment | Supersedes offline/no-payment launch model |
| A03 | Agreed four hours from original submission; quote decline distinct | Separate cancellation and offer lifecycle |
| A04 | Agreed payment + elapsed window before procurement/production | Hard transaction gate, no admin label override |
| A05 | Agreed made-to-order/no held stock; India initially | Supplier/procurement model, no stock reservations |
| A06 | Agreed AI recommendations/previews deferred | Future boundaries only |
| A07 | Agreed defer AI customization suggestions | All AI features later; manual launch configuration |
| A08 | Agreed whole/partial changes within original window, admin cancellation later | Line amendment/cancellation records; no reset of original clock |
| A09 | Agreed payment +4h after first quote acceptance; reminders +2h/+3h | Preserve payment deadline through revisions; downtime missing reminders holds cancellation |
| A10 | Agreed full/partial refunds with no fees | Cancelled items/tax refunded; admin revises shared shipping/design charges for retained quote acceptance |
| A11 | Agreed admin tax/shipping and cost-first operations | Quote/invoice breakdown; shipping automation later; graceful downtime and financial reconciliation |
| T01 | Recommended modular app/PostgreSQL/outbox | Routine design choice reduces complexity; vendor selection pending budget |
| T02 | Recommended immutable snapshots, minor-unit money, UTC | Safe historical and calculation defaults |
| P02 | Recommended recently viewed/manual customization/basic reporting | Retain with explicit acceptance; detailed reporting scope needs review |

## 14. Business decisions still required

| Priority / owner | Question and proposed default | Needed before |
| --- | --- | --- |
| High — owner | Confirm exact `< four hours` boundary and database evaluation time after lock; whole/partial entitlement is agreed | Cancellation implementation |
| High — owner/finance | Refund completion/support handling, duplicate/late money, disputes and amendment exceptions; refund entitlement/no fees are agreed | Payment/refund operations and launch |
| High — owner | Quote offer expiry (48h proposed), reminder delivery evidence, recovery hold resolution, late-capture/reopening and unresolved amendment rules; +4h payment with +2h/+3h reminders agreed | Quote/payment implementation |
| High — accountant/owner | GST applicability, tax-inclusive/exclusive display, invoicing, rounding, fees/discount ordering and record retention; no rates assumed | Final quote calculation and launch |
| High — operations | Admin-entered India shipping, serviceability checks, production/delivery ranges, cost attribution, supplier failure/substitution and minimum-purchase surplus | Quoting/procurement |
| High — owner | Admin grants, suspension/support behavior, refund approval authority, customer-facing status labels | Admin rollout |
| High — owner/technical | Lowest practical recurring cost agreed; select providers, backup frequency and acceptable data loss. Fast recovery not a priority; no exact cost/restore commitment | Purchasing services/launch |
| Medium — owner | Confirm Maps link entry and outage fallback, required contact fields, address amendments, reference uploads (off proposed), gift/saved-address extras | Checkout scope |
| Medium — owner | Approve activity choices, 20-item/30-day recent history, 90-day raw analytics, transaction/audit retention, individual access/export rules | Tracking rollout |
| Medium — owner | Confirm FR26 detailed launch reports, promotion slots/schedules, email recipients, quantity/capacity and price-filter conventions | Acceptance scope |

Unresolved rules are configuration or release gates, not permission to guess production behavior. Safe design defaults can be implemented later after approval; this draft records them for review.

## 15. Sources and evidence limits

Local inputs: `Dr Creative User Requirements.md` v1.2 (read in full across sections); `branding/Logo/APPROVED-LOGO.md`; `branding/Foundation/Dr Creative Studio Brand Foundations.pdf`; later agreed business decisions supplied in this chat. Older paths in requirements/logo example are historical integration examples; actual approved asset is in `branding/Logo`.

Official provider sources checked 18 October 2026. Provider terms, prices, capabilities and merchant availability must be checked again at selection and launch. Sources support the limited claims cited, not a compliance or cost guarantee.

- **S1:** [Vercel Hobby plan](https://vercel.com/docs/plans/hobby) — non-commercial limitation.
- **S2:** [Supabase pricing](https://supabase.com/pricing) — plan and usage comparison, no total budget assumed.
- **S3:** [Supabase database backups](https://supabase.com/docs/guides/platform/backups) — plan-dependent recovery and Storage object exclusion.
- **S4:** [Supabase cost controls](https://supabase.com/docs/guides/platform/cost-control) — budget controls and limitations.
- **S5:** [Razorpay webhook best practices](https://razorpay.com/docs/webhooks/best-practices/) — async, retry, duplicate/out-of-order handling.
- **S6:** [Razorpay webhook validation](https://razorpay.com/docs/webhooks/validate-test/) — signature/raw-body validation and secret rotation.
- **S7:** [Razorpay payment methods](https://razorpay.com/docs/payments/payment-methods/) — method evaluation; merchant activation still required.
- **S8:** [Razorpay refunds](https://razorpay.com/docs/payments/refunds/) — refund integration; business refund entitlement remains undecided.
