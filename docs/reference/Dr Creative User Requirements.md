# Dr Creative Studio User Requirements Document

Version 1.2 | 17 October 2026 | Status: Proposed requirements for business review with brand and logo approved

Approved brand name: Dr Creative Studio  
Instagram: [@dr.creative.21](https://www.instagram.com/dr.creative.21/)  
Audience: Business owner, project manager, designers, developers, and testers

## 1 Purpose and intended outcome

Build a website through which visitors can discover handmade artwork, registered customers can configure and order artwork, and authorized administrators can manage products, customization choices, customers, promotions, and order fulfillment. The website must work on mobile phones and laptops, support light and dark themes, and maintain the business identity throughout the experience.

This document consolidates all 32 supplied features and defines the supporting requirements needed to make them usable and testable. Version 1.1 adds the six requested activity tracking, personalization, AI, and reporting features as FR21 through FR26 and updates the related scope, dependencies, and acceptance criteria. It is a basis for scope agreement, design, estimation, development, and user acceptance testing. It does not select a technology stack or authorize implementation or publication.

**Requirement classification:** “Requested” preserves the supplied scope. “Recommended” identifies supporting functionality proposed for launch. “Decision required” identifies a business policy that must be settled before the affected feature can be finalized. Recommended requirements and proposed defaults are not recorded as approved business commitments.

**Release assumption:** All requested features belong to the launch scope unless the owner explicitly approves a change. Online payment collection is deferred. Delivery dates, costs, vendors, and development effort require separate estimation.

**Approved brand decision:** The business owner selected Dr Creative Studio and finalized `branding/dr-creative-studio-logo.png` as the logo. Use the unchanged original on light surfaces and the identical mark rendered white on dark surfaces. See `branding/APPROVED-LOGO.md` and `branding/brand-logo.css`. Alternative logo concepts are not the approved identity. This decision approves branding only, not all proposed requirements.

## 2 Scope and release boundaries

### Launch scope

- Responsive storefront, gallery, artwork details, discovery filters, sorting, and pagination.
- Google account registration and login; public browsing with authenticated cart and ordering.
- Persistent customer cart, multiple wishlists, order submission, history, tracking, and time-limited cancellation.
- Artwork customization with administrator-managed options and calculated prices.
- Administrator tools for catalog, customization, users, orders, paid promotion placements, and notification recipients.
- Brand logo, Instagram presence, light and dark themes, and essential operational controls.
- User activity tracking, recently viewed artwork, AI recommendations, AI customization suggestions, an AI-generated customization viewer, and an administrator analytics dashboard.

### Deferred scope

Online payment pages, payment gateway integration, online payment collection, and automated payment refunds are excluded from launch. The design must allow these capabilities to be introduced later without replacing existing customer accounts or order history.

The following are not implied by the supplied scope: native mobile applications, multiple sellers, advertiser self-service or advertising billing, automatic Instagram content import, live courier integration, standalone AI artwork creation unrelated to customization, guaranteed photorealistic reproduction, 3D or augmented reality previews, reviews and ratings, loyalty points, and international or multilingual commerce. These may be separately approved enhancements. AI-generated customization previews are included through FR25; they do not guarantee the exact appearance of the finished handmade item.

### Proposed operation without online payment

A customer reviews the total and submits an order. The website creates an order with status “Submitted” and explains that business confirmation and any payment arrangement will follow. An administrator accepts or declines the order and records the agreed payment arrangement where relevant. The website must never report an order as paid merely because it was submitted.

Decision required: choose whether launch accepts binding orders with an offline payment arrangement, cash on delivery, or requests requiring approval. An inquiry-only model changes the requested ordering workflow and must be explicitly agreed. The four-hour cancellation clock is proposed to start at successful order submission, not at later administrator confirmation.

## 3 Users and permissions

| Role | Permitted activities | Restrictions |
| --- | --- | --- |
| Visitor | Browse gallery and artwork details; search and filter; view promotions; explore customization, calculated prices, and AI assistance subject to usage limits | Must sign in before adding to cart or placing an order; anonymous history is limited to the permitted browser or session |
| Customer | Visitor activities plus own cart, wishlists, profile, receiver details, orders, status, and eligible cancellations | May access only their own private information and records |
| Administrator | Manage authorized catalog, customization, promotion, customer, and order functions; receive configured notifications; access permitted analytics and AI controls | Administrative access must be explicitly granted and enforced for every operation; individual activity and data exports require separate permissions |
| Owner or super administrator — recommended | Assign and revoke administrator permissions; manage business settings and notification recipients | Ordinary customer registration must never grant these permissions |

Recommended: restrict customer suspension and role changes to designated administrators, prevent removal of the last active owner, and record sensitive administrative actions. Administrators must not be able to view a customer's Google password or impersonate the customer through ordinary management screens.

## 4 Customer experience requirements

### FR01 Responsive navigation and branding

**Requested.** Provide a website usable on phones and laptops, with the logo and linked Instagram handle on every page, including account, cart, order, customization, and administrative pages. Use shared page layouts to keep branding consistent. Google-hosted authentication screens are outside the website's control.

**Recommended.** Provide clear navigation to Home, Gallery, Customize, Wishlists, Cart, Account, and Orders. Include Contact, delivery information, cancellation information, privacy information, and terms before launch. The logo returns to the home page. Mobile navigation must remain usable without covering essential controls.

**Acceptance:** At representative widths of 360, 768, and 1440 pixels, core workflows have no unintended horizontal scrolling or inaccessible actions. Every website page displays the logo and working Instagram link.

### FR02 Artwork gallery cards

**Requested.** Display artwork in a responsive card grid. Every card shows an image carousel, artwork title, unique art number, concise specifications, price, quantity selector, and Add to Cart action. Show availability so customers can distinguish purchasable and unavailable artwork.

Card images must support touch and visible previous/next controls. Where there is one image, hide unnecessary carousel controls. Provide a fallback when an image is unavailable. Clicking the artwork title, image, or designated card area opens its details page. Carousel, quantity, wishlist, and cart controls must perform their own action without navigating away.

**Recommended.** Quantity must be a positive whole number and respect available stock or a configured made-to-order limit. For configurable artwork, distinguish a base or starting price from the final configured price. Require mandatory choices before an item can enter the cart.

**Acceptance:** A customer can select quantity three and add exactly three units from a card, subject to availability. Carousel actions do not open the details page. An unavailable item cannot be added.

### FR03 Artwork identity and details

**Requested.** Every artwork has a unique, visible art number. The details page presents the full image gallery, specifications, price, quantity, and Add to Cart action.

**Recommended.** Use a stable art number that cannot be reused after archival. Suggested format: ART-000001, subject to approval. Artwork variations may have separate internal identifiers while retaining their parent art number.

Specification fields include title, description, art type, item category, material, dimensions and unit, shape, color theme, finish, framing, care instructions, availability, and expected production time where relevant. Distinguish fixed specifications from choices the customer may configure. Show related artwork and provide a clear return to the gallery.

**Acceptance:** Duplicate art numbers are rejected. The same artwork has consistent identity, specifications, and pricing across gallery and details. An archived artwork is unavailable for new purchases but remains identifiable in historical orders.

### FR04 Search filters sorting and pagination

**Requested.** Filter artwork by art type, item category, price range, and other applicable attributes. Recommended additional filters are material, size, shape, color theme, availability, and customization eligibility. Only expose attributes supported by the catalog.

**Recommended.** Search by title, art number, and relevant keywords. Support newest first and price ascending or descending. Offer relevance when searching. Avoid a “best selling” sort until reliable sales data exists.

Filters combine across groups using AND; multiple selections within one group use OR unless clearly stated otherwise. Display active filters, Clear All, matching result count, and a helpful empty state. Decision required: confirm whether the price filter uses standard product prices or starting prices for configurable artwork; proposed default is the displayed base price with clear labeling.

Pagination must operate on the filtered and sorted result set. Preserve filters and sorting when changing pages and using browser Back. Reset to page one when filters, search, or sort change. Use a stable secondary sort so items do not repeat or disappear between pages of an unchanged result set. Proposed page size is 12 items, adjustable after design review.

**Acceptance:** Selecting a category and price band produces only matching results on every page; result count and page count agree. Opening details and returning restores the gallery state. A zero-result selection offers reset controls.

### FR05 Recommendations trends and promotional suggestions

**Requested.** Provide recommendations, latest trends, and promotional suggestions on suitable pages.

**Launch approach.** Include AI recommendations and behavioral personalization under FR23, alongside administrator-curated featured collections and newest published items for new arrivals. Use curated or category-based suggestions as a fallback when history or AI services are unavailable. Curated “Trending” labels must not imply independently measured popularity; measured trends must identify the metric and reporting period.

Hide archived or unavailable items from purchasable recommendation slots. Clearly identify paid placements as sponsored. Give normal content and sponsored content distinct administration controls.

**Acceptance:** Administrators can change featured selections and customers see valid destination links. Empty collections do not produce broken or blank interface sections.

### FR06 Registration login and access control

**Requested.** Support registration and login using the customer's Google account. First successful sign-in creates a customer account; subsequent sign-ins return to that same account. Visitors can browse without login, but adding to cart and purchasing require login.

**Recommended.** Launch with Google sign-in only; email/password login is a separate decision. After successful authentication, restore the intended page and requested cart action, revalidating quantity, configuration, availability, and price before completing it. A failed or cancelled login must not add an item. Avoid duplicate additions when authentication callbacks are repeated.

Provide logout, a basic profile, and access recovery guidance appropriate to Google-managed login. Obtain any additional required contact information during checkout. Suspended users cannot start new transactions. Define how suspended users can still obtain support about existing orders.

**Acceptance:** Direct unauthenticated requests to add to cart or submit orders are rejected, not just hidden in the interface. Customers cannot access another customer's cart, wishlists, addresses, or orders by changing an identifier.

### FR07 Cart management

**Requested.** Authenticated customers can add artwork from both gallery and details, with multiple quantities.

**Recommended.** Persist the cart to the customer account across sessions and devices. Allow quantity changes and item removal. Show art number, selected options, unit price, quantity, line total, subtotal, and estimated additional charges. Identical configurations may combine into one cart line; different configurations must remain separate.

Revalidate stock, valid options, and prices before order submission. Highlight any changes and require review of the revised total. A cart does not reserve stock unless a specific reservation policy is approved. Archived or invalid items remain clearly flagged until removed or reconfigured.

**Acceptance:** Cart totals update after quantity changes. Different sizes of the same artwork remain distinguishable. A changed price or unavailable customization cannot be silently accepted at checkout.

### FR08 Multiple wishlists

**Requested.** Customers can maintain multiple wishlists.

**Recommended.** Require login for persistent wishlists. Allow create, rename, delete, add, remove, and move artwork between lists. Avoid duplicate entries within a list. Allow a customer to add an available wishlist item to the cart after choosing required options. Wishlists are private by default; sharing is not part of launch.

**Acceptance:** Two wishlists retain independent contents across sign-ins. Deleting a wishlist does not delete the catalog artwork or any existing cart item. Archived artwork is marked unavailable in saved lists.

### FR09 Theme preferences

**Requested.** Provide light and dark themes across customer and administrative pages.

**Recommended.** Use the device preference on first visit, allow a manual override, and remember the selection. Preserve the original colors of artwork photographs rather than inverting images. Validate logo legibility, form controls, sponsored labels, and error messages in both themes.

**Acceptance:** Changing the theme persists across navigation and return visits and does not reset filters, configuration, or cart contents.

## 5 Artwork customization requirements

### FR10 Configuration experience

**Requested.** Provide a dedicated customization page supporting raw materials such as canvas and photo frames, shapes, color themes, and additional applicable choices.

**Recommended.** Structure choices around product or art type, base material, dimensions, shape, frame style and material, color theme, finish, personalization text, quantity, and optional instructions. Show only applicable choices and identify mandatory selections. Explain incompatible combinations and unavailable options before submission.

Customers can explore configurations and prices without login; saving a configuration to the cart requires login. Store a complete configuration summary with each cart line and order. Include AI customization suggestions under FR24 and an illustrative AI-generated preview under FR25. The configuration summary remains the authoritative specification even when a preview is generated.

Decision required: whether customers must upload reference photographs. If approved, define accepted formats, size limits, access restrictions, retention, and content handling before implementation. Uploads are not implicitly required by the reference to photo frames.

**Acceptance:** Selecting a canvas size updates the permitted frames and relevant options. An incomplete or incompatible configuration cannot be added to the cart. A completed selection survives sign-in and is shown correctly in the order summary.

### FR11 Configuration pricing

**Requested.** Calculate and display the artwork price based on the selected configuration. Administrators maintain the available options and their price effects.

**Proposed rule:** Configured unit price = base price + size adjustment + material adjustment + frame adjustment + finish adjustment + personalization adjustment. Line total = configured unit price multiplied by quantity. Order total = sum of line totals + shipping + applicable tax − approved discounts.

The exact calculation order, currency, tax-inclusive or exclusive display, size formula, rounding, and any percentage adjustments require business approval. If percentage rules are enabled, their basis and order must be explicit. Do not infer rates from this document. INR is a proposed default currency, not a confirmed business requirement.

Show a readable price breakdown and explain whether shipping and tax are included. Calculate an authoritative total when submitting the order; the customer cannot override the price through browser changes. Retain the pricing rule version and price snapshot used for each order. New prices must not alter existing submitted orders.

For selections that cannot be automatically priced, either prevent ordering until a quote is approved or introduce an explicitly approved quotation workflow. Never display a fabricated fixed price.

**Illustrative acceptance example, not a price list:** Base 1,000 + material 200 + frame 300 + personalization 100 = unit price 1,600. Quantity two gives 3,200 before shipping, tax, or discounts. A changed option produces the correct revised price and breakdown.

## 6 Checkout orders and fulfillment

### FR12 Receiver information and order review

**Requested.** Collect receiver details, delivery address, contact information, Google Maps location, and other information required to place an order. Support order configuration and visibility of placed-order status.

**Proposed interpretation of order configuration.** Customers review artwork options, quantities, recipient, delivery details, and instructions before submission; administrators configure supported fulfillment settings and update order status. Additional intended meanings require confirmation.

Required checkout fields are receiver name, contact phone, address lines, city, state or region, postal code, country, and a Google Maps pin or location link. A landmark, alternate contact, gift message, and delivery instructions are optional unless the business establishes a specific need. Customer email may come from the account; receiver and purchaser may be different people.

Provide manual location selection or link entry when device location permission is denied. Never require access to the customer's current location as the only method. Decision required: whether to allow address-only submission if Maps is unavailable; the supplied request includes a map location, so an exception needs approval.

**Recommended.** Check delivery serviceability and show shipping charges, estimated production and delivery timing, cancellation deadline policy, and the complete total before confirmation. Allow saved addresses, but changing an address later must not change historical orders. Define one receiver and delivery address per order at launch; multi-address orders require separate scope.

**Acceptance:** Missing required fields prevent submission with clear messages. Customers can review and correct details before confirming. Maps failure provides a clear recovery path without losing the form.

### FR13 Order creation and confirmation

**Requested.** Authenticated customers can place orders and view them afterward. Online payment is excluded for now.

**Recommended.** On successful submission, assign a unique order number, record the authoritative submission timestamp and cancellation deadline, retain product and price snapshots, and show an acknowledgement. Protect against duplicate orders caused by repeated clicks, retries, or page refreshes. Allocate or reserve available stock atomically so simultaneous orders cannot oversell a one-of-a-kind item.

Keep fulfillment status separate from payment status. An order confirmation must explain whether it is awaiting business acceptance and what happens next. Do not show a payment screen, collect card details, or display a nonfunctional payment button in the launch release.

Decision required: stock reservation duration for orders awaiting acceptance or offline payment, expiration behavior, and made-to-order capacity. Administrators must be able to reject unfulfillable orders with a reason and customer notification.

**Acceptance:** A successful submission creates one order with the correct customer, line items, total, receiver, location, timestamp, and deadline. Retrying the same submission does not create another order.

### FR14 Order history status and administration

**Requested.** Provide customer order history and current order status.

**Proposed lifecycle:** Submitted → Confirmed → In Production or Preparing → Ready to Dispatch → Dispatched → Delivered. Customer cancellation leads to Cancelled; administrator refusal leads to Rejected. Ready-made art may skip In Production. These states and permitted transitions require approval.

Show order number, placement date, items, selected options, quantities, totals, recipient, current status, and a dated status history. Include tracking details when an administrator enters them; automatic carrier tracking is not assumed. Reordering may recreate a cart using current availability and prices rather than copying an old price.

**Recommended.** Administrators can search orders, inspect configuration and delivery details, accept or reject orders, and move orders through permitted states. Record the actor, time, and reason for exceptional transitions. Unauthorized customers cannot change fulfillment status. Editing a submitted order's price, items, or address is outside the default customer workflow; define a controlled amendment process if required.

**Acceptance:** A status change appears in the correct customer's history and records who changed it. Invalid status transitions are rejected. Later catalog changes do not alter the original order's artwork description, configuration, or price.

### FR15 Four hour cancellation policy

**Requested.** Customers may cancel an order only within four hours of placing it.

**Proposed exact rule:** Customer cancellation is allowed when the authoritative request time is earlier than the submission timestamp plus four hours. At exactly four hours or later, reject the cancellation. Show the customer the local deadline and enforce it independently of the device clock. Confirm the treatment of the exact boundary before implementation.

Proposed launch policy is whole-order cancellation only. Partial cancellation is a separate decision. A cancelled or rejected order cannot be cancelled again. A cancellation must atomically change status, release reserved stock or capacity as applicable, preserve history, and trigger administrator notifications. Repeated requests must not repeat these side effects.

To preserve the promised four-hour window, the recommended operating rule is to defer irreversible production and dispatch until that window closes. If early production or dispatch must restrict cancellation, the owner must approve that exception explicitly; it must not be silently added to the customer's stated entitlement. Administrative cancellation after the window is a separate permission and business policy, not an extension of customer self-service.

**Acceptance:** Test cancellation immediately before, exactly at, and immediately after the deadline; concurrent cancellation and status changes; and repeated cancellation requests. Changing the customer's device clock must not change eligibility. Refund handling is deferred for online payments; any offline refund arrangement must be defined separately if money is collected at launch.

## 7 Administration and notifications

### FR16 Catalog and specification management

**Requested.** Administrators can add and remove artwork and change artwork specifications.

**Recommended.** Support draft, published, and archived states; image upload and ordering; art number validation; category and attribute management; price; stock; made-to-order settings; customization eligibility; and lead time. Require key fields and at least one valid image before publishing. Validate images and provide meaningful alternative text.

Remove artwork from sale by archiving when it is referenced by carts, wishlists, or orders. Preserve historical records. Record sensitive price, stock, and specification changes. Stock changes must be reflected in purchase validation.

**Acceptance:** Publishing valid artwork makes it discoverable. Archiving removes it from new sales without corrupting past orders. Existing cart items are revalidated after relevant catalog changes.

### FR17 Customization option management

**Requested.** Administrators can add, remove, and modify customization choices.

**Recommended.** Manage option groups, names, images where needed, availability, display order, mandatory status, compatible products, dependencies, price adjustments, and effective pricing versions. Preview and validate changes before publication. Deactivate options referenced in past orders rather than erasing their historical meaning.

**Acceptance:** A new valid option appears only for applicable products and affects the price as configured. Disabling an option prevents new purchases using it, flags affected carts, and leaves historical orders unchanged.

### FR18 Customer and administrator management

**Requested.** Administrators can manage users.

**Recommended.** Provide search, account status, authorized profile viewing, relevant order history, suspension and reactivation with reasons, and separate permission management for authorized owners. Define customer data correction, deletion requests, and record retention before launch. Account deletion must not silently erase records required for order operations; the retention policy needs business review.

**Acceptance:** Only authorized roles can suspend users or change permissions. Changes take effect for existing sessions within an agreed period. Every permission change has an audit record.

### FR19 Paid promotion placements

**Requested.** Provide multiple paid promotion locations controlled by administrators.

**Recommended.** Candidate locations include the home page, gallery banner, an explicitly separate gallery sponsored slot, and artwork details. Administrators manage creative content, alternative text, destination link, placement, start and end time, display priority, and active status. Preview the placement on mobile and desktop, label it Sponsored, and avoid overlays that obstruct purchase controls.

Define overlap rules, approved destinations, and behavior when no campaign is active. Sponsored gallery content must not alter the organic filtered count or imply that an unrelated promoted item matches the customer's filters. Include impression and click reporting under FR26 using approved measurement definitions and collection preferences. Advertising sales, invoicing, and advertiser login are outside scope.

**Acceptance:** A scheduled campaign appears only in its configured placement and active period, with a working link and sponsored label. Disabling it removes it without leaving a broken layout.

### FR20 Notifications and business settings

**Requested.** Notify configured administrators of new orders and cancellations.

**Recommended.** Configure recipients by event, enable or disable delivery, send a test notification, and record delivery attempts. Proposed launch channel is email; WhatsApp, SMS, and other channels require approval of providers, costs, and setup. Include order number, event, timestamp, and a secure link to details. Avoid unnecessarily copying full addresses or sensitive customization content into notifications.

Retry temporary delivery failures and surface persistent failures to administrators. Order creation or cancellation must remain successful even when notification delivery fails. Use event identifiers to reduce duplicate notices. A proposed operational target is the first delivery attempt within 60 seconds under normal conditions; external delivery cannot be guaranteed.

Customer acknowledgements, status updates, rejection messages, and cancellation confirmations are recommended. Transactional notifications and optional marketing messages require separate settings.

**Acceptance:** Creating or cancelling an order generates the correct event for every enabled recipient. Disabled recipients receive no new notices. Failed delivery is visible and retryable without creating a duplicate order or cancellation.

### FR21 User activity tracking

**Requested.** Track each user's website activity and collect comprehensive information useful for understanding usage, product interest, customer journeys, and business performance.

**Proposed collection boundary.** Interpret comprehensive tracking as a documented set of purposeful website events and attributes, rather than unrestricted collection of everything available on a device. Cover identified customers and, where permitted by their choices, pseudonymous visitor sessions. Do not promise identification of every anonymous visitor or complete visibility when collection is declined, blocked, or interrupted.

Track the following event groups with a defined business purpose:

| Event group | Events and permitted context |
| --- | --- |
| Discovery | Page views, artwork detail views, carousel interactions, category visits, searches, filters, sort and pagination selections; art numbers and category identifiers |
| Engagement | Active viewing time, scroll milestones, repeat views, wishlist changes, recommendation impressions and clicks; distinguish active time from an idle tab |
| Customization and AI | Configuration starts, option changes, completion, suggestion requests, suggestions applied or dismissed, preview generation, regeneration, failure, and selection |
| Commerce | Cart additions, changes and removals, checkout starts, validation failures by field name, order submission, cancellation, and fulfillment milestones |
| Acquisition and promotion | Allowlisted campaign tags, sanitized referral source, promotion placement, impressions, and clicks |
| Technical experience | Device class, browser family, operating system family, screen-size band, language, theme, page timing, and sanitized error category |
| Identity and preferences | Login and logout events, pseudonymous session identifier, internal account identifier after authentication, collection preferences and preference changes |

Each event should contain an event identifier, event name and schema version, occurrence and receipt timestamps, session identifier, account identifier where appropriate, relevant product or configuration identifiers, event source, and collection preference state. Deduplicate retries and identify delayed or incomplete data. Use trusted order records for completed order and cancellation counts; browser clicks alone do not establish a completed transaction.

**Recommended controls.** Separate essential transaction and security records from optional analytics and personalization. Provide clear collection information and controls for optional categories, withdrawal, history clearing, and relevant data requests. Proposed default is to enable optional tracking only after affirmative choice; confirm the final policy before launch. Declining optional collection must not prevent browsing or purchasing. Maintain a field-level event dictionary specifying purpose, sensitivity, access, retention, and deletion behavior.

Do not place passwords, authentication tokens, payment details, full delivery addresses, receiver contact details, precise Maps locations, or unrestricted form contents in behavioral analytics. Sanitize URLs and search text to remove inadvertent personal information. Raw AI prompts and uploaded photographs require separate content handling, not automatic copying into activity logs. Google sign-in does not authorize collection of Google browsing history or unrelated account information. Device fingerprinting, off-site tracking, keystroke recording, and session replay are not included in this scope.

Use account-based history only after authentication and the applicable preference check. Any merging of a visitor's prior session history into an account must be disclosed and permitted; never join people solely by IP address or silently merge histories on a shared device. Logout must prevent account-specific history from appearing to the next visitor. Exact collection fields, retention periods, and access permissions remain decisions to approve.

**Acceptance:** Verify representative events across all groups, retry deduplication, server-confirmed orders, withdrawal of optional collection, redaction of sensitive inputs, and separation of two accounts on one device. No optional events are sent when the relevant category is disabled. Missing coverage is reported honestly rather than treated as zero activity.

### FR22 Recently viewed artwork

**Requested.** Show previously viewed artwork so customers can return to items they have explored.

Display a “Recently viewed” section in suitable storefront locations. Record actual artwork detail views, not merely cards displayed in the gallery. Order items by most recent view and avoid duplicates; a repeat view moves the item to the beginning. Show the current art number, image, price, and availability, and open the normal details page when selected.

**Recommended.** Provide per-item removal and Clear History. Proposed display limit is 20 unique artworks, subject to approval. Use permitted browser-local history for guests and account history across devices for authenticated customers who enable the feature. History retention must have an approved duration. Hide unpublished items and clearly label unavailable items; do not expose another account's history after logout. When history is disabled or empty, use a distinct new-arrivals section rather than claiming it is recently viewed.

**Acceptance:** Viewing A, B, then A produces A followed by B. Clearing history removes it from the relevant storage and prevents it reappearing after refresh or synchronization. Account history remains private, and a price change is reflected when the artwork is shown again.

### FR23 AI artwork recommendations

**Requested.** Integrate AI to recommend artwork relevant to the visitor or customer.

Use catalog content and explicitly supplied preferences, and permitted behavioral signals such as viewed artwork, wishlists, applied customization choices, and past orders. Offer recommendations in home, details, and customization flows where useful. Provide short explanations such as “Similar to artwork you viewed,” only when supported by actual inputs. Allow customers to dismiss suggestions and reset personalization.

Recommendations must resolve to real, published catalog items and current prices and availability. Apply explicit budget, material, and other stated constraints before displaying suggestions. Keep sponsored results labeled and distinguish promotion ranking from organic relevance. Do not infer sensitive personal traits or use fulfillment contact details for recommendation prompts.

**Recommended.** Use catalog-based AI suggestions for users with no permitted history, with curated fallback on timeout, insufficient data, or provider failure. Administrators can exclude products, manage curated fallback, and disable AI temporarily. Record model or recommendation version, impression, click, dismissal, and downstream outcomes using FR21 preferences. AI must not autonomously add items to a cart or place an order.

**Acceptance:** Suggestions contain valid artwork identifiers and respect explicit constraints. With history disabled, no behavioral history is sent to the recommendation service. Tests cover new users, stale catalog data, dismissed results, unavailable stock, and provider failure. Agree a representative relevance test set and quality threshold before launch; measure click and order outcomes without promising a conversion increase.

### FR24 AI customization suggestions

**Requested.** Provide AI assistance that suggests customization choices based on the customer's desired artwork.

Accept a short brief and optional preferences such as occasion, budget, size, material, shape, color theme, and style. Return one or more understandable configurations using administrator-approved options, with an explanation and an itemized calculated price. Allow the customer to edit or explicitly apply a suggestion and continue through the normal configuration flow.

The AI proposes choices; the existing compatibility rules and pricing engine validate them and determine the price. Do not let AI invent a material, option identifier, discount, delivery promise, or price. If no valid combination meets the stated budget or dimensions, explain that and offer adjustable alternatives without silently relaxing the customer's constraints. Applying a suggestion must be reversible and must not submit an order.

**Recommended.** Guests may explore suggestions subject to reasonable limits; sign-in remains required for adding to the cart. Preserve manual customization when AI is unavailable. Prompt and output controls must prevent user text from changing catalog rules or accessing another customer's information. Retain full prompts only under an explicitly approved purpose and retention policy.

**Acceptance:** A budget-constrained request returns valid options with prices matching FR11. Unsupported requests produce a clear limitation. Applying and then editing a suggestion updates the actual configuration and price, and a provider failure leaves manual controls usable.

### FR25 AI viewer for customized artwork

**Requested.** Provide an AI viewer that generates a visual representation of the selected customized artwork.

**Proposed interpretation.** A two-dimensional image preview based on the current approved configuration, optionally using an authorized reference image. Interactive 3D, augmented reality room placement, or exact physical simulation requires separate definition. The viewer should allow opening a larger preview, zooming, regenerating, and comparing generated alternatives while retaining the selected configuration.

Generate from a configuration snapshot containing material, dimensions, shape, frame, colors, finish, and personalization as applicable. Label the result “AI-generated preview” and explain that handmade execution, texture, and colors may vary. Display the authoritative configuration beside the image. Generated text or dimensions must not override the actual specifications. Unsupported or visibly inconsistent results should be reported and regenerated rather than presented as guaranteed manufacturing output.

Bind each preview to its configuration version. Changing an option marks the old preview as outdated and offers regeneration. Prevent a late result from replacing the preview of a newer configuration. Show pending, completed, failed, and usage-limit states; allow retry without losing selections. Provide a textual configuration summary when generation fails.

**Recommended.** Let the customer select a preview as a visual reference and attach its identifier and configuration snapshot to the cart and order. The image is an illustrative reference, not the authoritative specification. Decide whether artist approval is required before production for AI-assisted custom orders. Preview generation never changes price or starts production automatically.

If reference uploads are enabled, define upload validation, customer authorization to use the image, private access, provider transfer disclosure, retention, deletion, and handling of unacceptable input or output. Avoid including receiver data or unnecessary account identity in generation requests. Proposed provider policy excludes customer content from provider model training unless separately authorized; verify available contractual and technical controls before choosing a provider.

**Acceptance:** A representative set of materials, shapes, frames, colors, and sizes is reviewed by the artist against an agreed visual-fidelity checklist. Tests cover stale results, changed configurations, timeout, regeneration limits, private image access, and order-reference preservation. AI output that fails review must have a usable correction or manual review path.

### FR26 Administrator reporting and usage dashboard

**Requested.** Provide an administrator dashboard for collected activity data, usage tracking, and business insights.

Include the following reporting areas with date-range filters, comparisons to a previous period, and useful breakdowns by artwork, category, device class, acquisition source, campaign, and permitted customer segment:

- Audience and usage: measured visitors, authenticated active customers, sessions, page and artwork views, active engagement, returning visits, device mix, and collection coverage.
- Discovery and demand: popular artwork, searches and zero-result searches, filter use, recently viewed engagement, wishlist additions, and customization selections.
- Conversion journey: artwork view → cart → checkout → submitted order, with explicit denominators and abandonment windows. Show cancellation and fulfillment outcomes separately.
- Commercial results: submitted and confirmed order values, quantities, average order value, and cancellations. Label these as order values, not money collected; report paid revenue only if verified payment records exist.
- Promotions: eligible impressions, clicks, click-through rate, campaign and placement performance, and attributed orders under a documented attribution window. Attribution does not establish causation.
- AI usage and quality: requests, successful responses, failures, latency, suggestions accepted or dismissed, preview regenerations, reported defects, quota usage, and estimated or provider-reported costs labeled accordingly.
- Operational health: failed notifications, application errors, data freshness, rejected events, and ingestion gaps.

**Recommended.** Allow authorized staff to inspect an individual customer's permitted activity timeline for a defined business purpose. Gate individual records and CSV exports with separate permissions, mask unnecessary identifying fields, audit access and export, and apply selected filters to exports. Aggregate reporting should be the default. Protect exported files and apply the approved retention policy.

Publish metric definitions: session timeout, unique-visitor identity basis, qualifying impressions, funnel identity and time window, bot and staff exclusion, timezone, attribution method, and treatment of cancelled orders. Do not equate a browser identifier with a unique person or double-count visitors after login. Use reconciled transaction records for orders and clearly show when optional tracking makes journey metrics incomplete. Proposed dashboard refresh target is within 15 minutes, subject to scale and cost approval; show the last refresh time and an explicit no-data state.

**Acceptance:** Reconcile a known dataset against order totals, funnel counts, distinct visitors, promotion rates, and AI usage. Confirm date boundaries, zero-denominator handling, late events, filters, export consistency, and duplicate exclusion. Users without the required reporting permission cannot view records or download exports. Withdrawn or deleted history is removed from individual reporting under the approved policy.

## 8 Information and business rules

| Record | Minimum information retained |
| --- | --- |
| Artwork | Art number, title, description, images, specifications, categories, price, availability, publication status, customization eligibility |
| Customization definition | Option groups, values, dependencies, applicability, availability, price rules, version |
| Customer | Account identity, display name, contact details, status, permissions, saved preferences |
| Wishlist | Owner, name, saved artwork references |
| Cart line | Customer, artwork or configuration, options, quantity, current validated price |
| Order | Order number, customer, immutable item and price snapshots, totals, receiver details, map location, timestamps, deadline, statuses |
| Promotion | Placement, creative, link, schedule, priority, active state, sponsored identification |
| Notification event | Event identifier, order, event type, recipients, channel, delivery and retry status |
| Audit event | Actor, action, affected record, timestamp, material change or reason |
| Activity event | Event identifier and schema, timestamps, permitted visitor or customer identifier, session, action, sanitized context, preference state |
| Collection preference | Subject or browser identifier, category choices, notice version, timestamp, withdrawal history |
| Recently viewed history | Permitted owner or session, art number, last viewed time, expiry and clearing state |
| AI interaction | Request identifier, feature, model version, permitted input references, validated suggestions, outcome, latency, usage and cost basis |
| Generated preview | Private asset reference, owner or session, configuration version, generation state, selected-reference status, retention policy |
| Reporting definition | Metric version, source records, identity basis, exclusions, attribution window, refresh timestamp |

Use consistent currency and units. Store timestamps consistently and display dates and deadlines in an identified local timezone. Recalculate totals using agreed monetary precision. Validate prices, quantities, access permissions, availability, and cancellation eligibility in the trusted application service, not solely in the browser.

Promotions, catalog edits, or deleted options must never rewrite the commercial details of a submitted order. Customer comments and administrative notes must be distinguishable; internal notes must not appear in the customer view.

## 9 Quality and operational requirements

The following are recommended launch requirements and proposed targets to confirm during planning.

- **Usability and accessibility:** Support keyboard use, visible focus, labeled inputs, readable contrast in both themes, image alternative text, usable touch controls, and errors that explain how to recover. Carousels must not force automatic motion. Agree a formal accessibility conformance target during design.
- **Browser coverage:** Test representative current Chrome, Safari, Edge, and Firefox environments, including Android and iOS. Record the exact supported versions before release.
- **Performance:** Optimize artwork images, load offscreen content progressively, and avoid loading full-resolution galleries unnecessarily. Proposed targets are useful main content within three seconds on an agreed mid-range phone and mobile network profile, and filter or price responses within one second under agreed load. Define catalog size, concurrent users, and test conditions before treating these as commitments.
- **Security:** Use encrypted transport, enforce role and record ownership checks, protect authentication sessions, limit abusive requests, validate uploads, protect administrative credentials, and keep service secrets out of client-visible code. Administrative changes must be auditable.
- **Privacy:** Restrict access to addresses, phone numbers, map locations, and reference images. Explain collection purposes and define retention, deletion, and backup handling. Business owners must approve policy text appropriate to their operating locations.
- **Reliability:** Preserve orders through refreshes and retries, handle concurrent stock changes, and recover gracefully from authentication, Maps, and notification failures. Monitor errors and notification delivery.
- **Backup and recovery:** Back up business records and uploaded assets, restrict backup access, and demonstrate recovery before launch. Proposed targets for review are no more than 24 hours of data loss and restoration within eight hours; hosting and budget must support the agreed targets.
- **Discoverability:** Provide useful titles and descriptions, stable artwork URLs, a sitemap, and clear unavailable-artwork behavior. Keep private account and administrative pages out of public indexing.
- **Maintainability:** Keep online payment activation configurable for a later release. Enabling it still requires implementation, provider setup, testing, and approval; a feature switch alone does not constitute a payment integration.
- **AI operation:** Configure per-session or account quotas, concurrency limits, request timeouts, and a business spending cap with administrator alerts. Enforce them before provider calls; retries must not create uncontrolled charges. Approve separate latency and quality targets for recommendations and image generation. AI outages must leave the ordinary catalog, manual customization, and ordering usable.
- **Analytics governance:** Version event and metric definitions, monitor missing and duplicate events, and restrict access to individual histories. Define retention separately for transaction records, raw activity, derived profiles, aggregate reports, prompts, and preview images. Preference withdrawal stops future optional collection; history clearing and deletion requests must also propagate to derived profiles and applicable provider stores. State which genuinely anonymized aggregate statistics may remain.

## 10 Dependencies and launch inputs

The business must provide the approved brand spelling, logo assets suitable for both themes, artwork photographs and rights to use them, specifications, categories, initial inventory, price list, customization compatibility and pricing rules, production lead times, delivery regions, and contact information.

Launch also needs a domain and hosting arrangement, configured Google sign-in credentials, the chosen Maps approach and any necessary account setup, notification delivery setup and recipients, initial administrator accounts, and approved customer-facing operating policies. Exact costs and service limits require vendor selection and verification during implementation.

Online payment provider selection is not a launch dependency under the agreed exclusion. Notification vendor failure or Maps configuration issues are launch risks for the features that rely on them and require defined recovery behavior.

The expanded scope also needs approved analytics event and metric dictionaries, collection controls, retention schedules, AI provider credentials and data-handling terms, image storage, a usage budget, and representative artist-reviewed examples for AI evaluation. Product metadata and accurate customization rules are prerequisites for useful suggestions. Identify an owner for AI quality and spending and an owner for reporting accuracy. AI and analytics services must be verified during implementation; this document makes no provider capability or pricing claims.

## 11 Decisions required before implementation is finalized

| ID | Decision | Proposed starting point | Decision owner |
| --- | --- | --- | --- |
| D01 — resolved | Brand name and final logo | Dr Creative Studio; original dr-creative-studio-logo.png, black on light surfaces and white on dark surfaces | Approved by business owner |
| D02 | Order commitment and payment arrangement without online payments | Submit order for administrator confirmation; no paid claim | Business owner |
| D03 | Currency, tax display, discounts, shipping charges, delivery regions | INR and domestic delivery only if approved; no invented rates | Business owner |
| D04 | One-of-a-kind stock, repeatable art, made-to-order capacity and reservation expiry | Explicit availability mode per artwork | Business and operations |
| D05 | Configuration choices, compatibility, pricing formula and quote exceptions | Versioned additive pricing where applicable | Artist and business owner |
| D06 | Google-only sign-in or additional account methods | Google-only at launch | Business owner |
| D07 | Exact cancellation boundary, partial cancellation, early production, administrative exceptions | Strictly before four hours; whole order; defer irreversible work | Business and operations |
| D08 | Required receiver fields and map entry; Maps outage exception | Address plus pin or link; manual map entry | Operations |
| D09 | Fulfillment statuses, lead times and tracking method | Proposed lifecycle with manual tracking entry | Operations |
| D10 | Administrator permission levels and user suspension policy | Owner-managed permissions with audit history | Business owner |
| D11 | Notification channel, recipients and customer updates | Email for admin events and customer confirmations | Business owner |
| D12 | Promotion slots, scheduling timezone, commercial rules and reporting | Administrator-managed sponsored placements | Business owner |
| D13 | Reference uploads, gift options, saved addresses and support process | Approve individually before estimation | Business owner |
| D14 | Data retention, operational targets and expected traffic | Confirm against hosting, operating needs and budget | Business and technical leads |
| D15 | Activity fields, collection choices, identity linking and retention periods | Purpose-specific event dictionary; optional collection by affirmative choice | Business and technical leads |
| D16 | Recently viewed scope, expiry and guest-to-account merging | 20 unique items; separate guest history unless permitted to merge | Product owner |
| D17 | AI provider, permitted inputs, training use, quotas and spending | Approve provider data controls and a capped usage budget | Business and technical leads |
| D18 | Recommendation and suggestion quality targets | Artist-reviewed examples; valid catalog options and deterministic prices | Artist and product owner |
| D19 | Viewer fidelity, reference uploads, preview retention and production approval | Illustrative 2D preview; specifications remain authoritative | Artist and operations |
| D20 | Dashboard metrics, reporting roles, export controls and freshness | Documented metrics; aggregate default; proposed 15-minute refresh | Business and reporting owner |

These decisions need not block design of unaffected features. They must be resolved before development or acceptance of the dependent business rules.

## 12 Delivery work packages

The following is an implementation sequence, not a reduction of the requested launch scope.

1. **Agree the business rules:** Confirm open decisions, approve catalog fields, activity events, metric definitions and AI evaluation criteria, gather brand assets, and establish acceptance scenarios.
2. **Build the foundation and catalog:** Deliver responsive layouts, themes, Google authentication, permissions, artwork administration, gallery, search, filters, and details.
3. **Build configuration and customer collections:** Deliver customization rules and pricing, persistent cart, multiple wishlists, collection preferences, activity instrumentation, and recently viewed history.
4. **Build ordering and operations:** Deliver receiver capture, order review and submission without online payment, stock controls, order administration, history, cancellation, and notifications.
5. **Build AI and reporting:** Deliver AI recommendations, customization suggestions, the customization viewer, usage and spending controls, and reporting dashboards. Validate data reconciliation, privacy preferences, artist-reviewed output quality, and service-failure fallbacks.
6. **Complete merchandising and launch readiness:** Deliver curated collections, sponsored placements, policy pages, accessibility and security checks, recovery testing, and business acceptance across the expanded scope.
7. **Future payment release:** Add the selected payment integration, payment states, failure recovery, reconciliation, and applicable refund workflows through a separately approved scope.

Estimate these packages after the business decisions and initial catalog complexity are known. No launch date or delivery budget is committed by this document.

## 13 End to end acceptance and release gate

The business owner should approve the following scenarios using representative artwork, a one-of-a-kind item, made-to-order art, and configurable products.

| Scenario | Required outcome |
| --- | --- |
| Guest discovers artwork | Browse, search, filter, paginate and view details without signing in; cart action prompts login |
| Login continues shopping | Successful Google sign-in restores the intended action without duplicate additions; failure leaves cart unchanged |
| Customer buys several units | Gallery and details both add the selected quantity, respect limits and calculate correct totals |
| Customer customizes artwork | Valid choices update price, invalid combinations are blocked and chosen options remain accurate through ordering |
| Catalog changes during shopping | Price and availability changes are explained and revalidated before order submission |
| Two customers order the last item | Only the allowed stock allocation succeeds; the other customer receives a clear message |
| Customer submits without online payment | One correctly recorded order, clear payment or confirmation instructions, history entry and administrator event |
| Customer cancels near deadline | Before-boundary cancellation succeeds; boundary and after-boundary requests follow the approved rule; stock is released once |
| Administrator fulfills an order | Permitted status changes appear in customer history with appropriate notifications and audit records |
| Administrator changes options or artwork | New purchases use the new state; historical order details remain unchanged |
| Administrator manages users and promotions | Permissions are enforced; suspended users follow policy; sponsored campaigns honor placement and schedule |
| Notification service fails | Order remains valid; delivery failure is recorded and can be retried without repeating the order action |
| Maps or login fails | Helpful recovery preserves entered information where safe; no invalid or unauthorized order is created |
| Customer returns on another device | Cart, wishlists and order history are retained for the same account |
| Mobile and dark theme use | Branding, controls, artwork colors, forms, galleries and order information remain readable and usable |
| Visitor declines or withdraws optional tracking | Optional collection stops, purchasing remains available, and collection coverage is reflected in reporting |
| Customer revisits or clears viewed artwork | History is deduplicated, correctly ordered, private, and removed from applicable devices or stores when cleared |
| AI recommends artwork | Only real eligible items appear, constraints are respected, and failure produces a usable fallback |
| AI proposes customization | Choices satisfy compatibility rules, prices come from the pricing engine, and applying changes requires customer action |
| Customer generates and changes a preview | Image is labeled illustrative, tied to the right configuration, marked stale after changes, and kept private |
| AI service fails or reaches its budget | Limits prevent further chargeable requests as configured while manual customization and ordering remain usable |
| Administrator analyzes data | Dashboard and exports reconcile with known records, distinguish order value from revenue, and enforce reporting permissions |

Release requires approved dependent business rules, successful acceptance scenarios, no unresolved critical ordering or authorization defects, working production configuration, verified backup recovery, and an agreed operational owner for orders and customer support. Business and technical owners record approval and any explicitly accepted limitations.

## 14 Traceability to the supplied feature list

| Original item | Requested capability | Requirement coverage |
| --- | --- | --- |
| 1 | Mobile and laptop website | FR01 and section 9 |
| 2 | Cards with carousel, specifications, price and multiple quantity | FR02 and FR07 |
| 3 | Visible unique art number | FR02 and FR03 |
| 4 | Card opens art details | FR02 and FR03 |
| 5 | Add from gallery and details | FR02, FR03 and FR07 |
| 6 | Payment deferred and enableable later | Section 2, FR13 and section 9 |
| 7 | Type, item, price and other filters | FR04 |
| 8 | Pagination respects filters | FR04 |
| 9 | Recommendations, trends and suggestions | FR05 |
| 10 | Customization page and material choices | FR10 |
| 11 | Calculated customization price | FR11 |
| 12 | Admin adds or removes artwork | FR16 |
| 13 | Admin maintains customization choices | FR17 |
| 14 | Admin changes artwork specifications | FR16 |
| 15 | Dark and light themes | FR09 |
| 16 | Registration and Google login | FR06 |
| 17 | Guest browsing and login for cart and purchase | FR06, FR07 and FR13 |
| 18 | Admin manages users | FR18 |
| 19 | Order history and multiple wishlists | FR08 and FR14 |
| 20 | Admin-controlled paid promotion locations | FR19 |
| 21 | Cancellation within four hours only | FR15 |
| 22 | Order configuration and status | FR12 and FR14 |
| 23 | Receiver, address, contact and Maps location | FR12 |
| 24 | Logo on every page | FR01 |
| 25 | Instagram handle on every page | FR01 |
| 26 | Configured admin notifications for orders and cancellations | FR20 |
| 27 — addition 1 | Comprehensive user activity tracking | FR21 |
| 28 — addition 2 | Previously viewed artwork suggestions | FR22 |
| 29 — addition 3 | AI artwork recommendations | FR23 and FR05 |
| 30 — addition 4 | AI customization suggestions | FR24 and FR11 |
| 31 — addition 5 | AI viewer for customized artwork | FR25 and FR10 |
| 32 — addition 6 | Admin reporting and usage dashboard | FR26 |

## 15 Approval record

Business owner: ____________________  
Product or project lead: ____________________  
Technical lead: ____________________  
Approved version and date: ____________________  
Approved exceptions or remaining decisions: ____________________

Approval establishes the agreed scope and business rules. Subsequent changes should identify affected requirements, acceptance criteria, cost, schedule, and operating impact before being included in the release.
