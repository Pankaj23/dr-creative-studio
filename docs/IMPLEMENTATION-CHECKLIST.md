# Prioritized implementation checklist

## Approved rules

- [x] P0 / Phase 1: self-contained local TypeScript storefront; unchanged approved logo, white only on dark surfaces; artwork colors unchanged. Revised art-led direction, responsive light/dark themes. No paid/restricted dependencies.
- [x] P0 / Phase 1: public home, searchable/filterable gallery, art numbers, details, manual configuration, itemized estimates and explicitly local demo cart. Production cart requires Google sign-in. Concept assets/sample prices disclosed.
- [x] P1 / local simulation: server-validated estimates and ownership/permission checks; persisted request → feasibility review → itemized quote → explicit acceptance → synthetic online payment → tracking. Tax, shipping and timing appear on immutable quotes and simulated invoices; no COD.
- [x] P1 / local simulation: selected-quantity/whole amendments and cancellations, separate original +4h and first-acceptance +4h clocks, later audited admin cancellation, no-fee refunds and retained-term review. Original snapshots/accepted terms preserved.
- [x] P1 / local simulation: +2h/+3h local reminder evidence, verified-nonpayment cancellation, outage/unknown/late-funds holds, idempotent financial events and payment/time/exception fulfillment gates. SQLite persistence and injectable clock tested.
- [ ] P1 / production identity/catalog: Google authentication and approved admin grants, persistent cart/private multiple wishlists, real catalog/options administration, approved commercial prices.
- [ ] P1 / production commerce: approved boundary, offer/recovery/amendment deadlines, payment reconciliation/allocation rules, fiscal invoice/tax/credit-note treatment and production storage/migrations. The synthetic path is not production authorization.
- [ ] P1 / production operations: live gateway integration, signed durable events/provider reconciliation, approved reminder delivery evidence, backups/restore, operational stop/support and disputes. No live service connected in this phase.
- [ ] P2: approved merchandising, reporting, privacy choices/recent history and launch qualification. All AI recommendations/suggestions/previews remain later scope.

## Proposed defaults (demo only, not approved commercial terms)

- INR, integer paise, additive sample material/design/size/frame selling prices; no tax/shipping rate assumed. Base prices ₹1,500/₹1,800/₹2,200, larger size +₹400, dark frame +₹200.
- Starting-price filter; URL-based discovery state; three sample artworks; quantity 1–10 as a demo capacity limit, never inventory. Local in-memory cart lasts until reload; theme saved in browser.
- System serif/sans fonts, native CSS and browser controls, no external font/icon/analytics services. One concept image per artwork; omit carousel controls until actual additional images exist.

## Open decisions / release gates

- Real catalog rights/photos, selling prices, compatible options, materials, quantities, production/delivery times and final visual approval.
- Currency, GST/invoice/rounding rules, serviceable shipping, shared-charge allocation and tax display: owner/accountant approval before production financial implementation. Local manual paise/tax assumptions are labeled.
- Exact four-hour equality/lock timestamp policy; offer expiry (48h only proposed), late capture handling, amendment exceptions, reminder delivery evidence and recovery-hold resolution.
- Auth/admin grants, suspension/support behavior, Maps-link/fallback, contact fields, customer upload policy, notification recipients and channels.
- Commercially permitted service plans/budget, backup frequency/data-loss tolerance, retention/privacy, launch reporting scope and operational owner.

## Validation / delivery

- [x] Verify current stable releases, official release/runtime evidence and exact installed direct/transitive licenses; pin versions with only npm lockfile and retain notices.
- [x] Type check, meaningful pricing/filter/cart tests, dependency audit and production build. Clean repository-only npm ci/check/build also passed.
- [x] Browser journey: search/filter → details → changed estimate → cart quantities/removal; filter preservation, dark logo/artwork, empty states and responsive overflow at 1440/768/390/360. Browser emulation, not physical-device certification.
- [x] Exact Windows-friendly README commands, test evidence, limitations and next-phase notes. No deployment, GitHub push, purchases or live credentials.
- [x] Local customer/admin journey demonstrated, including a partial refund before retained-terms acceptance and refund replay. 44 tests, strict typecheck, license check, build and desktop/phone theme checks passed; see [simulation verification](SIMULATION-VERIFICATION.md) and the independent review report.

## Implemented stack adaptation

Started by evaluating stable Next.js 16.4.6. Exact package inspection found bundled MPL-2.0 artwork-rendering code, conflicting with the approved permissive-only policy; the optional sharp/libvips tree also introduces LGPL. Selected current stable React 19.3.1, TypeScript 7.0.2, esbuild 0.28.2 and React Router 7.18.5 on Node 26.13.1 LTS instead. All installed npm package licenses are MIT/Apache-2.0; bundled attribution notices are retained. See [dependency review](DEPENDENCIES.md). The storefront is browser-rendered; a separate Node/SQLite server now owns simulated commerce. Production authentication and catalog SEO remain later work.

## Sources and precedence

Inspected the original User Requirements v1.2; System Design v0.3; Requirements Reconciliation; Business Decisions 2026-10-26 (overrides conflicting older proposals); Visual Direction and Dependency Policy; Redesign Review 2026-10-27; current screen-review HTML/JS/CSS and concept assets; approved logo record. No applicable AGENTS.md was found in the workspace or its ancestor chain. Existing code folder contained only README and .gitignore. Source policy snapshots and asset provenance are retained here so a clone does not need sibling folders.
