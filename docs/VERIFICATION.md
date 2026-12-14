# Phase 1 verification

15 November 2026 · Windows x64 · Node 26.13.1 LTS · npm 11.19.0 · integrated Chromium browser. This records local review, not production release certification.

## Automated and reproducibility checks

- `npm.cmd run typecheck`: passed with TypeScript 7.0.2, strict checking.
- `npm.cmd test`: 5 tests passed. Changed per-unit/line estimates, invalid quantities/options, immutable cart merging/configuration separation/limits, combined filters/stable sorting, and safe filter-preserving return links.
- `npm.cmd run licenses`: 16 installed packages passed; package versions/SPDX evidence and complete notices retained. Runtime and development tools included. Other OS compiler packages are locked with MIT/Apache-2.0 declarations; only Windows execution was tested.
- `npm.cmd run build`: passed. Production JS approximately 291 KB before compression, CSS approximately 20 KB. No remote font/image/content service is required.
- Installation audit: zero known vulnerabilities at the time of review.
- Clean-copy check: copied only repository source/assets/scripts/tests/docs/config/lockfile into ignored `.cache/clone-check`; `npm.cmd ci`, `npm.cmd run check`, and `npm.cmd run build` passed. Neither sibling folder exists in that copy. No `.env`, credentials or paid account supplied.
- Documented `npm.cmd run dev` and production `npm.cmd run start` both served successfully on loopback port 3000. Static asset paths and SPA deep links worked. HTML/JS/CSS are not cached by the production preview server, avoiding stale unversioned builds.
- Approved logo source/copy SHA-256 match: `2EC28EDD5E3E9F7BCFE20CDAB247341E91ADFA694CFB77E2E7D781AF31A1418A`.

## Browser journey evidence

| Scenario | Observed outcome |
| --- | --- |
| Home | Hero, concept image disclosure, 3 artwork cards, process, shared logo/Instagram and navigation rendered; all images loaded |
| Search/category/price/sort | Wall art + search `slow` + starting price up to ₹2,500 + descending price showed exactly Somewhere slow / ART-000003 |
| Filter-preserving navigation | Detail/cart return restored the complete filtered URL. Header, customization return link and footer also retained search after the final fix |
| Changed estimate | Somewhere slow ₹2,200 + larger size ₹400 + dark frame ₹200 = ₹2,800/unit; quantity 2 showed ₹5,600 in detail and cart |
| Cart quantity | Increasing that configured cart line to 3 recalculated to ₹8,400 |
| Gallery quantity / removal | A little wild quantity 3 added exactly 3 with subtotal ₹4,500; removal displayed the empty cart state |
| Empty search | Unmatched search displayed helpful reset state; resetting restored all 3 concepts |
| Invalid quantity | Fractional detail quantity disabled Add to demo cart; pure-logic tests independently reject invalid quantities and options |
| Manual customization | Switched starting concepts, size/frame and quantity; calculated estimate updated. Artwork remained an explicitly static reference |
| Phone cart | At exactly 390 CSS pixels: document scroll width 390, dark theme, correct ₹5,600 total, accessible labeled controls |
| Dark mode | Root theme dark, only logo filter `brightness(0) invert(1)`; artwork computed filter `none`. Selection persisted after reload |
| Responsive detail | At 1440/768/390/360 CSS pixels, scroll widths were respectively 1425/753/390/360 (desktop scrollbar accounts for 15px). No horizontal overflow. Phone customization appeared before long specifications |

The integrated browser's normal screenshot method scales to its host panel. Exact responsive checks used Chromium device-metrics emulation and DOM measurements, separate from the scaled captures under `qa/`. Desktop home and phone dark detail were visually inspected. These are emulated CSS widths, not physical Android/iOS tests. Keyboard activation was used for part of the final journey; labels, visible focus and skip navigation are implemented, but a formal accessibility audit is outstanding.

## Material limits and next phase

This is a browser-rendered, noindex local demonstration. The three original SVG concepts, generated mood photograph, prices, sizes and quantity cap are sample content; real catalog rights/specifications/prices and artist feasibility still need approval. Artwork images do not preview changed frames, text or size. Hero PNG remains a full concept asset; production image optimization and measured mobile performance are future launch work.

Cart lives in memory and resets on reload. Theme is the only saved browser preference. No Google identity, persisted account cart, customer data, tracking, admin, order submission, quote acceptance, checkout, payment, notification or refund service exists. Tax/shipping are explicitly unquoted. There are no buttons that simulate submission or charging.

Next phase: real catalog and options, trusted server pricing, Google authentication/ownership, persistent cart and private wishlists, then administration and the approved commerce workflow. Resolve the business/accounting/operational gates in IMPLEMENTATION-CHECKLIST.md before the dependent production work. Revisit server rendering and catalog SEO with that architecture. Online payments remain mandatory for eventual launch; all AI remains deferred.

No deployment, GitHub push, service purchase or live credential request occurred. All new app/test/development documents are inside this repository; sibling branding/design inputs were read only.
