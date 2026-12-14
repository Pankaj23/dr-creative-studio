# Visual direction and dependency policy

Updated 27 October 2026 | User requirements for design and later development

## Modern, elegant and colorful

The initial lavender/form-heavy preview was rejected by the owner. The revised proposal uses an editorial art-studio aesthetic: warm paper surfaces, deep ink text, confident serif headings, cobalt-blue actions, coral/ochre accents and lilac supporting artwork stages. Color comes primarily from artwork and a few purposeful sections rather than washed-out gradients across every card. The homepage introduces the studio emotionally before presenting shopping controls. The revised direction is for review, not claimed as approved.

Use elegant editorial headings with readable system body text initially. Rounded controls, clear focus states and subtle elevation should make the interface feel current without excessive animation. Responsive cards, uncluttered quote breakdowns and consistent spacing connect browsing to ordering. Maintain equivalent light/dark themes with readable contrast; never encode payment or cancellation state through color alone. Respect reduced-motion preferences.

The approved logo remains unchanged: original black on light surfaces; the exact same image rendered white on dark surfaces. Color belongs to the interface, not a redrawn logo. Palette and typography are proposed implementation choices within the user's agreed visual direction, not a replacement for brand approval.

The local screen review now includes a studio homepage, gallery, artwork details/customization and saved inspiration alongside the existing quote/order/admin samples. Three original vector artwork concepts and one generated studio mood photograph are clearly illustrative, not real catalog/production claims. The approved logo is unchanged. The preview uses local assets and native CSS/JavaScript, no paid fonts or third-party runtime dependency. See Redesign Review 2026-10-27 for asset provenance, prompt and validation.

## Dependency requirements

**Agreed:** use current stable libraries and avoid paid or restricted libraries/dependencies. Interpret “restricted” as excluding non-commercial-only, trial, evaluation, source-available-with-use-limits, mandatory paid-license/key and similar packages. Prefer permissive MIT, ISC, BSD or Apache-2.0 components that permit commercial use, retaining their required notices. Do not claim that open source means there are no obligations. Avoid copyleft or ambiguous/custom licenses unless the owner explicitly changes this policy.

- Resolve the newest stable, security-patched and mutually compatible releases when development starts. Do not use beta, release-candidate or canary packages merely to be newer. For the server runtime, use the latest supported LTS compatible with the framework.
- Verify official release notes, supported runtime/peer dependencies and the exact downloaded package license; then pin resolved versions and commit a lockfile. Do not leave floating `latest` tags as the reproducibility strategy.
- Review direct and transitive dependencies, bundled icons/fonts/assets, optional add-ons and development/test tools. No paid component packs, premium themes, paid fonts, restricted chart/editor packages or obligatory subscription SDK functionality.
- Maintain a dependency inventory with package/version, SPDX/license evidence, required notices and purpose. Unknown or disallowed licenses fail the dependency review. Review version/security changes before updating and test meaningful commerce behavior after upgrades.
- Prefer native browser features and lightweight libraries over adding packages for simple UI behavior. Keep development runnable locally with synthetic data/test modes; do not require a paid service subscription just to build and review the app.

## Proposed foundation and verified license sources

Candidates checked against official project sources on 26 October 2026; exact installed versions and transitive licenses must be checked again during setup. No production dependency has been installed by this design change.

| Candidate | License evidence | Intended use |
| --- | --- | --- |
| Next.js | [Official MIT license](https://github.com/vercel/next.js/blob/canary/license.md) | Proposed web/server framework; inspect license of selected stable release, not a canary install |
| React | [Official MIT license](https://github.com/react/react/blob/main/LICENSE) | UI foundation |
| TypeScript | [Official Apache-2.0 license](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt) | Typed application code |
| Tailwind CSS core (optional) | [Official MIT license](https://github.com/tailwindlabs/tailwindcss/blob/main/LICENSE) | Styling; paid Tailwind component/template products are excluded |
| Lucide (optional) | [Official ISC license](https://github.com/lucide-icons/lucide/blob/main/LICENSE) | Icons if needed; retain applicable notices |

Version authority: [React versions](https://react.dev/versions), [Next.js releases](https://github.com/vercel/next.js/releases), [Tailwind releases](https://github.com/tailwindlabs/tailwindcss/releases), [Node.js release lifecycle](https://nodejs.org/en/about/previous-releases). Avoid recording an exact patch as permanently “latest.”

## Dependencies versus services

The no-paid/restricted-dependency requirement does not make hosting, domains, email delivery, managed databases or payment processing free. These are separate service costs and terms, not licenses for the framework. Earlier Vercel/Supabase suggestions remain options, not selected purchases or mandatory platforms. A framework must remain deployable without buying its vendor's hosting. Choose a commercially permitted, lowest-practical-cost hosting arrangement before launch; a free plan that excludes commercial use is unsuitable for this business. Gateway onboarding and transaction costs remain separate decisions.

## Verification before implementation and launch

Check the exact dependency inventory and notices, production build and security advisories; confirm no runtime license key/subscription is required. Test 360/768/1440 layouts, keyboard/focus and contrast in both themes, reduced motion, approved logo rendering and unchanged artwork colors. Recheck provider fees/terms only when selecting services; this document commits no cost or provider contract.
