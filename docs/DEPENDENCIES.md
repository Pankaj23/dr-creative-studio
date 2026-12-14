# Dependency and runtime review

Verified 15 November 2026 using the npm registry, official stable release tags, downloaded package manifests and notice files. Exact versions are in package.json; package-lock.json is the only lockfile. No paid accounts, SDK features, templates, fonts or icon packs are needed.

| Component | Selected version | License | Purpose / runtime compatibility |
| --- | --- | --- | --- |
| Node.js | 26.13.1 LTS (Lithium) | MIT with bundled third-party notices | Latest LTS in official index; Windows archive SHA-256 verified |
| React / React DOM | 19.3.1 | MIT | UI; DOM peer React ^19.3.1 |
| React Router DOM | 7.18.5 | MIT | Browser navigation; Node >=20; React >=18 |
| TypeScript | 7.0.2 | Apache-2.0 | Current stable compiler CLI; Node >=16.20; native platform packages included |
| esbuild | 0.28.2 | MIT | Current stable bundler/dev server; Node >=18; host binary installed by npm |
| React / DOM typings | 19.3.0 | MIT | React 19 types |
| Node typings | 26.6.6 | MIT | Runtime major 26; undici-types reviewed transitively |

## Verified reason to adapt the Next.js recommendation

Next.js 16.4.6 was evaluated first: stable release dated 9 November, MIT top-level license, Node >=20.9, compatible React peers. Exact downloaded contents also include MPL-2.0 licensed code under `next/dist/compiled/@vercel/og/LICENSE` and its satori bundle. The approved project policy excludes copyleft dependencies unless separately approved. The optional sharp/libvips tree also introduces LGPL libraries on supported platforms. Disabling a feature does not remove a bundled license from the distribution. We therefore rejected Next for this implementation rather than patching or silently redistributing it.

Vite 8.3.8 was checked as an alternative; its lightningcss dependency also conflicts with the policy. The selected esbuild + React + TypeScript application uses a small, audited permissive dependency tree. A built-in Node HTTP server provides local production preview and SPA deep-link fallback. The visible Phase 1 routes and interactions are preserved. This adapts the build/runtime, not the approved business workflows.

The storefront is browser-rendered. It intentionally has noindex metadata. The local simulation now has authoritative server pricing/workflow and persistent SQLite storage; production authentication, catalog SEO and live commerce remain later scope. Re-evaluate a suitable commercially permitted framework for those services; never trust client calculations as payable amounts.

TypeScript 7 works here through its CLI. During the Next evaluation, TypeScript 6.0.3 was considered because Next needs the older JavaScript compiler API; this is not a dependency of the final app.

## Exact dependency review and notices

`npm.cmd run licenses` checks every installed package's declared SPDX license against a narrow commercial-use allowlist and verifies notice files. Unknown/disallowed/missing evidence fails. It generates DEPENDENCY-INVENTORY.md and THIRD-PARTY-NOTICES.txt. The installed native esbuild and TypeScript platform packages are included. Other platforms' optional binaries are also pinned in the lockfile with declared MIT/Apache-2.0 licenses; npm selects the matching host package. No license keys, trials, use-limited packages or runtime subscriptions are used. The esbuild production bundle retains linked legal comments; full third-party notices are also kept in docs.

Bundled notice review: TypeScript retains MIT DefinitelyTyped, permissive Unicode data terms, W3C software/specification grants and CC-BY-4.0 WHATWG material. Commercial use is permitted with the retained attribution notices. Its generic notice about debugging any LGPL libraries does not identify an included LGPL component; no LGPL license grant/component appears in its listed notices. The esbuild platform binary declares MIT and inherits the exact esbuild release's LICENSE.md, which is retained by the inventory script. The audit covers notice contents as well as package SPDX fields.

System Georgia/Times New Roman and Segoe UI/Arial are referenced by CSS; no font binaries are distributed. All runtime assets are local and business-supplied or original concept work; see ASSETS.md. License permissions do not make hosting, payment processing, domains or email free. No provider is selected or purchased.

## Official evidence

- Node release index: https://nodejs.org/dist/index.json
- Archive checksum: https://nodejs.org/dist/v26.13.1/SHASUMS256.txt
- Verified Windows archive SHA-256: e2edda75bfb089654705cf65a13b58933bfd5f57148e8ebda916f58a2474f1f7
- React: https://github.com/facebook/react/releases/tag/v19.3.1
- TypeScript: https://github.com/microsoft/TypeScript/releases/tag/v7.0.2
- esbuild: https://github.com/evanw/esbuild/releases/tag/v0.28.2
- Exact package metadata: https://registry.npmjs.org/esbuild/0.28.2 and https://registry.npmjs.org/react-router-dom/7.18.5
- Evaluated Next: https://github.com/vercel/next.js/releases/tag/v16.4.6
- Bundled MPL evidence: https://unpkg.com/next@16.4.6/dist/compiled/@vercel/og/LICENSE (downloaded contents inspected)

Recheck stable releases, licenses and advisories on every update. This is a dated review, not a permanent claim about latest releases.

## Local simulation addition — 16 November 2026

No new npm dependency or lockfile was added. The server uses Node 26.13.1 built-ins: HTTP, crypto and SQLite (`DatabaseSync`), verified against the installed runtime and [official Node SQLite documentation](https://nodejs.org/api/sqlite.html). No native SQLite addon, payment SDK or authentication package is installed. The installed SQLite reports 3.54.1. Node's [exact-release license and bundled notices](https://github.com/nodejs/node/blob/v26.13.1/LICENSE) remain with the runtime; SQLite's deliverable code is public domain and explicitly permits commercial use according to its [official copyright statement](https://www.sqlite.org/copyright.html). No commercial SQLite support product is required or used. The runtime is installed separately and is not redistributed in the repository.
