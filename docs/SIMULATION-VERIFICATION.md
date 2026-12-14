# Local simulation verification — 16 November 2026

## Automated checks

On Windows with checksum-verified Node 26.13.1 / npm 11, `npm.cmd run check` passed: strict TypeScript, **44/44 tests**, zero failed/skipped, and licenses for all **16** installed npm packages. `npm.cmd run build` passed, including the assertion that server modules do not enter the browser bundle. VS Code reported no source problems. No package was added in this phase; one npm lockfile remains. Production guard tests reject production/unspecified mode. A fresh repository-only copy also passed `npm.cmd ci`, `npm.cmd run check`, and `npm.cmd run build` with the documented Node 26 runtime; it did not read sibling folders.

| Area | Meaningful coverage |
| --- | --- |
| Storefront (6) | Exact paise display, changed size/frame/quantity, invalid configuration/quantity, cart merging/capacity, combined filters/stable sorting, safe preserved gallery return state |
| HTTP/access (5) | Missing session, identity allowlist, spoofed client role, CSRF (including malformed Unicode), foreign Origin, cross-owner list/read/cancel, admin read, malformed server estimate and price tampering, production refusal, stale identity-response suppression and unmount safety |
| Workflow/storage (33) | Server submission pricing/ownership/idempotency; per-action grants; explicit exact-terms acceptance and immutable itemized invoice; independent deadlines and equality edges; +2h/+3h/+4h jobs; skipped jobs/outage/recovery history; uncertainty/no duplicate pay; no COD/late payment start; full payment AND original window; complete tracking; selected quantities/configuration splits; amendments at deadline; whole admin cancellation; item/tax refund independent of retained acceptance; unchanged clocks; partial shared-charge decrease/top-up; paid-item allocation across revisions; capture-first/cancel-first races; late/out-of-order capture never reopens or double-credits; refund/mismatch replay; stale/concurrent mutations; invalid fulfillment transition; actual reopened SQLite history; two independent database connections racing same-key submission and partial cancellation |

Tests use in-memory SQLite or guarded temporary paths under ignored `.cache/`. Deadline tests inject time; they never wait hours. Cross-connection tests use independent workers/connections against the same file and exercise actual SQLite locking, not only a JavaScript mock. Restart verification reopens a database containing two quotes/acceptances/invoices, cancellation, capture, completed refund, command response and manual-clock history. Existing accepted terms stay unchanged.

## Browser walkthrough observed

Used the shared Chromium browser at `http://127.0.0.1:3000` with the loopback simulator. Interactions used visible labeled controls and keyboard navigation. The reviewed storefront/art assets/layout remained in place; a cart continuation opens a separate local simulation workspace.

1. Opened **Somewhere slow / ART-000003**, selected large/dark, quantity two, sample note. The displayed estimate changed from ₹2,200 to **₹5,600**. Added it to the cart and followed its simulation continuation.
2. Selected synthetic Ada and submitted. Server created `SIM-457aedf8-5a58-4706-825f-1f2cdc6ae27a`, awaiting review, immutable quantity two, no quote/payment authority.
3. Switched to synthetic Studio Owner. Reviewed feasibility and entered unit tax 9,000 paise, shared design 20,000 plus tax 1,200, shipping 30,000 plus tax 1,800. The final quote was **631,000 paise (₹6,310)**: 610,000 subtotal and 21,000 total tax; delivery timing was explicit.
4. Switched to Ada. Acceptance was disabled until the explicit terms checkbox was selected. Accepted once, ran a verified synthetic UPI payment. Server returned one acceptance/capture, **631,000** retained credit and matching invoice snapshot with tax/shipping. Only the original-window gate remained. No bank or payment credential UI appeared.
5. Switched to admin. Procurement button was disabled before the window ended. Advanced the server clock 240 minutes, ran jobs (fully paid request was not auto-cancelled), then progressed procurement → production → dispatch → delivery. Returned to Ada: status **fulfilled / delivered**, full credit, no gates. Reload retained this history with one acceptance and one capture.
6. Created another cart/request with **three A little wild / ART-000001** units. Admin's quote totaled **530,000 paise**. Ada accepted/paid, then cancelled **one** unit within the original window. Original quantity remained three; retained quantity became two. A **159,000 paise (₹1,590)** item/tax obligation appeared while shared terms still required review.
7. Admin completed that refund **before any retained quote acceptance**, then replayed confirmation. Refunded amount stayed 159,000 with one obligation. Admin reduced retained shipping to 20,000/tax 1,200 and issued quote revision two: **360,400 paise (₹3,604)**. Ada explicitly accepted it. Both original clocks remained unchanged; two quote/acceptance histories remained. Additional shared-charge refund was **10,600 paise (₹106)**. After admin completed it, total refunded was **169,600**, retained credit **360,400**, held funds zero.
8. Switched to synthetic Bea: no private request panel and an empty accessible request list. HTTP tests separately verified direct guessed-ID access and mutations are denied.

The second request ID is `SIM-cb9ca627-49e6-43c5-81b2-437c8f9318e3`. These are local synthetic fixtures, not IDs expected in a fresh clone. The dedicated ignored database retains both examples for review on this machine.

Stopped the simulator and launched the ordinary compiled storefront with `npm.cmd run start`: `/api/sim/status` returned HTML rather than a commerce API, the workspace showed its startup instructions and there were zero submission buttons. Stopped that preview and restarted `npm.cmd run sim`; both database fixtures, quote/acceptance history, financial totals and the manual clock survived. Production mode guards were also exercised in automated tests. The simulator is left running on loopback for local review.

## Responsive/theme verification

Exact CSS viewport measurements used Chromium device-metrics overrides, separate from the browser host's screenshot dimensions:

| Viewport | Customer dark scroll width | Admin light scroll width |
| --- | --- | --- |
| 1440 | 1425 | 1425 |
| 768 | 753 | 753 |
| 390 | 390 | 390 |
| 360 | 360 | 360 |

No page-level horizontal overflow. Desktop/tablet values exclude the vertical scrollbar. Quote tables intentionally scroll inside their labeled container on small widths. At 390, both light/dark customer quote/financial panels measured 390/390; the admin feasibility checkbox worked by keyboard. Theme changes persisted. The approved local logo still hashes to `2EC28EDD5E3E9F7BCFE20CDAB247341E91ADFA694CFB77E2E7D781AF31A1418A`; artwork never receives a theme filter.

Local review captures are [dark workspace](qa/simulation-desktop-dark.png), [dark phone-width financial panel](qa/simulation-phone-dark.png) and [light phone-width financial panel](qa/simulation-phone-light.png). The integrated browser scales/reframes capture output, so image pixel dimensions are **not** viewport evidence; the measured values above are. These were visually inspected for readable controls/contrast. Pointer automation in that host intermittently hit its viewport scaling boundary; the journey completed with keyboard controls. This is Chromium emulation, not physical touch-device or cross-browser certification.

## Known gaps / next release gates

- Local role selection is intentional, not production authentication. Demo cart drafts remain in memory; submitted requests are durable. No persistent production cart, real customer data, catalog admin, wishlists, AI or live service exists.
- Manual clock/jobs model deadlines and outages; no real scheduler or reminder delivery runs. Local SQLite has no migration/backups/restore qualification, encryption, multi-host operation or tamper-proof audit against a database-file owner.
- All monetary values are integer paise, but tax applicability, invoice/credit-note timing/rounding, offer expiry, equality/network delay, recovery and amendment replacement deadlines still need approval. The documented [demo assumptions and holds](SIMULATION.md) keep those cases disabled or safely held.
- Quantity increases use a new request; selected-unit modifications and reductions are supported. Fulfillment holds are conservatively whole-request. Post-procurement partial commercial revision/disputes require an approved exception process.
- Resolve business/accounting decisions before production identity/storage/gateway/notification integration. Never deploy the synthetic launcher. No deployment, push, real reminder, purchase or live payment occurred. The independent review and regression evidence are recorded in [INDEPENDENT-REVIEW.md](INDEPENDENT-REVIEW.md).
