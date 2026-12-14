# Customer journeys and screen plan

Version 0.1 | 26 October 2026 | Wireframe proposal for review

Visual direction revised 27 October after owner feedback: art-led editorial homepage, warm paper surfaces, cobalt actions, coral/ochre color moments, large framed artwork and expressive serif type. See [Redesign Review](Redesign%20Review%202026-10-27.md) and [Visual Direction and Dependency Policy](Visual%20Direction%20and%20Dependency%20Policy.md). The revised direction awaits review; approved logo and transaction policies remain intact. Later development uses current stable permissively licensed dependencies only.

Authority: System Design v0.2 and Business Decisions 2026-10-26. These screen layouts are proposals, not a built storefront. Example artwork, dates, contact placeholders and amounts are illustrative, not live catalog data or tax rates. The local companion `screen-review.html` allows switching between proposed screens, phone/desktop width and light/dark appearance without sending data or creating orders.

## 1. Navigation and shared layout

Use the approved original logo, home/gallery/customize, wishlists/cart, account/orders, theme switch and linked Instagram on every screen. Mobile navigation wraps into a compact header/menu; essential order actions stay visible. Public catalog browsing remains open. Add-to-cart invokes Google login before the cart changes. No AI controls at launch.

Public pages: home/curated collections, gallery, details, customization, delivery/terms/refund/privacy/help. Authenticated pages: cart, checkout, request confirmation, quote, payment status, order history/detail, amendment/cancellation, refund status, multiple wishlists and preferences. Admin pages: review queue, request/quote editor, materials/suppliers, procurement/fulfillment, catalog/options, promotions, users/roles, notifications, payments/refunds and reporting. These are logical screens; multiple related views may share a route.

## 2. Main customer journey

```mermaid
flowchart TD
  G[Public gallery and details] --> C[Manual configuration and estimate]
  C --> L[Google login before adding]
  L --> B[Persistent cart]
  B --> X[Receiver, India address and Maps link]
  X --> R[Submit request awaiting review]
  R --> Q[Admin checks feasibility and offers quote]
  Q --> A[Customer explicitly accepts current quote]
  Q --> D[Decline or let unaccepted quote expire]
  A --> P[Pay within four hours of first acceptance]
  P --> V[Verify captured payment]
  V --> F[Procure only when paid and original four hours elapsed]
  F --> S[Production, dispatch and delivery]
```

At every request detail show the original submission and change/cancellation deadline. After first acceptance also show the fixed payment deadline. User action timestamps do not reset either clock. Display explicit dates/times with IST; countdowns are supplemental, never the authority. The example in the wireframe uses submission at 10:00, changes until 14:00, first acceptance at 11:00 and payment due at 15:00 on 26 October 2026.

## 3. Screen specifications

| Screen | Layout and primary action | Important states |
| --- | --- | --- |
| Gallery | Search/filter/sort, count, art cards with image carousel/art number/starting estimate/quantity/Add to cart, filter-preserving pagination | Loading, no results, archived/unavailable, login required; sponsored slots labeled and excluded from organic count |
| Details/configure | Images, specifications/care, manual compatible choices, personalization, quantities, estimate breakdown; Add to cart | Invalid/missing option, changed estimate, no supplier feasibility guarantee; no AI preview |
| Cart | Separate configurations and quantities; estimate summary; receiver checkout | Invalidated material/price, empty cart, login recovery, changed items require review; does not reserve materials |
| Checkout | Receiver name/phone/address/postal code/India, Google Maps share link, editable review summary, cancellation policy; Submit request | Field errors, Maps recovery, duplicate click/retry protected, explicit estimated price and admin review explanation |
| Request confirmation/detail | Request number, original timestamps, immutable snapshot, awaiting-review timeline; view request | Submission is not production confirmation; supplier review pending; new-request admin notice |
| Final quote | Revision, artwork/config/quantity, item amounts/design/tax/shipping/total, expected timing, offer validity, cancellation deadline; Accept quote | Decline distinct from cancellation; offer expired/superseded; explicit acceptance before payment; show final quote vs original estimate |
| Payment | Current accepted revision, credited payments/balance, payment deadline, UPI/card hosted checkout action, reminder status | Pending verification disables duplicate pay, failure allows safe retry only after reconciliation, deadline passed/hold/cancelled clearly distinguished |
| Order history/detail | Current public label plus line-level status; both clocks; accepted terms/payment/refund timeline; tracking | Paid waiting for window, procurement, production, partial cancellation, refund pending/completed, admin cancellation; internal notes hidden |
| Modify/cancel | Choose whole request or specific lines/quantities; show original deadline and remaining quantities; submit change or confirm cancellation | Deadline closed, stale revision, invalid quantity, pending payment reconciliation; no “reset deadline” copy |
| Revised quote/refund | Old/new amounts and quantities, cancelled amounts and tax, shared shipping/design adjustment, credited funds/refund/top-up; Accept retained terms | Cancellation/refund not conditional on accepting remaining quote; unresolved shared allocation clearly pending |
| Wishlists/preferences | Multiple named private lists, move/remove/add; recent views opt-in, clear/remove, tracking choices | Logout cache isolation, archived items marked, no silent guest merge, optional tracking off does not block shopping |
| Admin review | Pending requests/holds/refunds queue; specifications, feasibility, supplier/effort/cost, selling/tax/shipping/timing; issue quote | Separate cost vs customer price; margin incomplete indicator; no procurement button until gates pass |
| Admin operations | Procurement and production gate evidence, line states, invoices/refunds and audit; controlled next actions | Late admin cancellation allowed with reason/refund; payment unknown blocks purchase; customer labels do not change gates |
| Downtime/recovery | Independent maintenance notice, support contact and pending-payment guidance | Do not repeat uncertain payment; no unsupported recovery ETA; missing reminders hold cancellation; after recovery notify and review |

## 4. Change and refund journey

Customer selects items/quantities during original four-hour window. Cancellation commits once and creates line-level refund obligations if paid; a modification creates an auditable amendment. Admin reviews changes and issues a revision for acceptance. Neither deadline moves. All paid amounts remain in the ledger; proposed implementation collects only any accepted difference and refunds decreases, rather than taking the full payment again.

For partial cancellation, display cancelled item amounts and attributable tax separately from retained lines. Admin recalculates shipping/shared design charges transparently. Never display a cancellation fee. If shared allocations need review, show that pending balance clearly; do not fabricate a final refund total. Whole cancellation shows the full paid amount as refundable. Payment/refund “completed” requires verified provider evidence.

If changes are still being reviewed at payment expiry, show exception hold; no arbitrary new payment deadline. Customer-facing notice explains that admin will confirm next steps. If a revised quote is declined after the original cancellation window, do not silently revive cancelled lines or impose a new charge; route remaining obligations to admin review. That resolution policy still needs approval before production use.

## 5. Payment reminders and recovery journey

Schedule reminder one at first acceptance +2h and reminder two at +3h. At +4h, auto-cancel only after checking full payment, unresolved attempts/amendments and required reminders. Unknown payment shows “We’re checking your payment. Please don’t pay again.” If downtime prevented reminders, show “Payment deadline under review” after recovery and notify customer; admin resolves it without resetting the original change deadline. Provider-delivery evidence and a replacement recovery payment period remain launch decisions.

## 6. Accessibility and interaction acceptance

- Test at 360, 768 and 1440 px, keyboard navigation, readable light/dark contrast, real labels/errors, useful focus order and 44px touch targets. No artwork color inversion.
- Every screen shows logo and Instagram; external auth/gateway screens are exceptions. Phone layout stacks summary and controls without clipping.
- Show a clear disabled reason where a deadline/gate prevents action; do not rely on color. Cancellation confirmation names exact lines/quantities and irreversible effect.
- Prototype controls change only local sample views. Real submission, payment, invoices, emails and admin changes require later implementation and acceptance.

## 7. Review checklist and next package

Review terminology (request vs order), mobile information order, both deadline labels, quote breakdown, partial cancellation summary and admin gate visibility. Once layout direction is accepted, develop detailed component/interaction specifications and final implementation backlog. Before live automation settle exact four-hour boundary, quote offer validity, reminder-send evidence, recovery hold resolution, amendment exceptions, accounting/tax/invoice rules, backup frequency and actual service budget. These do not block visual review.
