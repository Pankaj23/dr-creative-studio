# Art studio redesign — review notes

27 October 2026 | Proposed direction, not final visual approval

Open `screen-review.html`. The current local preview address is http://127.0.0.1:8765/design/screen-review.html while the local server is running. The original rejected layout is retained as `screen-review-v1.html` for comparison only. This remains a local design prototype; no production site, real payment or authentication is implemented.

## What changed and why

- Start with a studio homepage: an editorial headline, tactile studio mood image and two clear paths into the gallery or personalization. Review controls are collapsed so the website, rather than the testing controls, leads the experience.
- Use warm cream, ink, cobalt, coral and ochre. Bold blue anchors actions; artwork supplies richer color. Larger typographic contrast, fewer boxed panels and more breathing room make the storefront feel like an independent studio.
- Show artwork in frames instead of generic gradient placeholders. Cards prioritize the image, title, visible art number and estimate; quantity/cart controls are secondary. No fabricated testimonials, sales counts, studio-history claims or customer evidence.
- A small process section explains request → artist-reviewed quote → acceptance/payment → making. Policy details remain available in checkout/quote/order screens where needed.
- Details/customization is image-led; manual size/frame/quantity selections update an illustrative estimate. No AI customer preview or recommendation feature is activated.
- Keep all quote/cancellation/payment/refund/admin sample screens reachable through Review screens & appearance. The original logo renders black on light surfaces and white on dark ones, unchanged.

## Working local interactions

Home/gallery/detail navigation, three category filters, artwork title/type/art-number search, starting-price range, price sort, session-only saved inspiration, size/frame/quantity estimate calculation, Google-sign-in explanation on cart action, light/dark toggle and 390px phone preview.

Transactional controls remain explicit sample actions and cannot create requests, charge money or cancel orders. No external analytics, font loader or package dependency is added. A future production catalog will replace illustrative content and its sample prices.

## Assets and provenance

- `branding/Logo/dr-creative-studio-logo.png`: existing approved master, unchanged.
- `design/assets/botanical-study.svg`, `petal-study.svg`, `sun-study.svg`: original code-native illustrative artwork concepts for interface review, not supplied business products.
- `design/assets/studio-mood.png`: generated using the built-in image-generation tool; copied into the project. Concept mood photograph only, disclosed beside the hero image. Not a photograph of the actual studio or its products.

### Final image-generation prompt

Use case: photorealistic-natural. Asset type: art studio website hero mood image, portrait composition approximately 4:5. Editorial photograph of a sunlit independent handmade art studio with a warm cream plaster wall and tabletop, three leaning handcrafted wood frames containing expressive cobalt-blue botanical gouache, coral and ochre abstract flowers, small ceramic paint pots and brushes. One large vertical framed botanical print as focal point, smaller artwork leaning in front, small loose colorful paper cutout flowers on table. Tactile cotton paper, real brush texture, soft afternoon sunlight from left, crisp intriguing shadows, vibrant cobalt blue, terracotta coral, butter yellow, subtle lilac accents. Sophisticated independent art gallery editorial photography, curated and minimal rather than cluttered, close enough for tactile details. No people, no logos, no visible words, no UI, no watermark. This is an illustrative concept mood photo, not evidence of real business products.

## Validation performed

- Local preview returned HTTP 200. New JavaScript syntax check passed.
- Browser confirmed homepage, hero asset, SVG concepts, approved logo and navigation render. Desktop screenshot saved as `studio-home-v2.png`.
- Wall art filter reduced three concepts to two; searching “slow” reduced that selection to the matching one.
- Saved “Somewhere slow”; Saved view contained that item with active saved state.
- Detail estimate changed from ₹2,200 to ₹2,800 after size +₹400 and frame +₹200 selections, matching sample arithmetic.
- Inspected 390px phone container in dark mode with unchanged white logo, stacked detail layout and visible navigation. This is a prototype layout check, not full device/accessibility certification.

Full production compatibility, real catalog content, authentication, persistence, accessibility audit and financial workflow testing remain part of later development. Business decisions and the permissive-dependency policy are unchanged by the redesign.
