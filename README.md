# Dr Creative Studio

Self-contained art storefront plus a **local, simulated customer/admin journey**. The reviewed homepage, gallery, artwork details, customization, demo cart and light/dark themes are preserved. Requests now have server-owned pricing/workflow and durable local history. Nothing connects to a live account, payment gateway, email service or AI.

## Run on Windows (PowerShell)

Install **Node.js 26.13.1 LTS** from [Node.js](https://nodejs.org/), then open a new PowerShell terminal. From this workspace:

```powershell
cd 'C:\Users\panka\Desktop\Dr Creative\dr-creative-studio'
node --version
npm.cmd ci
npm.cmd run sim
```

Open [the storefront](http://127.0.0.1:3000/) or [the simulation workspace](http://127.0.0.1:3000/simulation). From a fresh clone, change into that cloned repository instead. All assets, source and policy references are here; sibling folders are unnecessary. Internet is needed for the first install, not for demo data/fonts/services. Keep npm optional dependencies enabled for the compiler binaries. `npm.cmd` avoids PowerShell execution-policy problems.

Stop with **Ctrl+C**. Use one command on port 3000 at a time. The simulation command builds once before starting; stop/restart it after source changes. Synthetic records and the manual clock survive restart in ignored `.local-simulation/studio.sqlite` (WAL sidecars may appear while running). No credentials are needed. Never enter real personal/payment information.

On this machine only, global Node may still be v24. This session's ignored checksum-verified portable runtime can be selected for the current terminal:

```powershell
$env:PATH = "$PWD\.tools\node-v26.13.1-win-x64;$env:PATH"
node --version
npm.cmd run sim
```

The portable runtime is not part of a fresh clone; install the documented LTS normally. No other shell setup or environment file is required.

Storefront-only development, without the simulation API:

```powershell
npm.cmd run dev
```

Source/CSS rebuild automatically; refresh the browser. Restart after public asset/HTML changes. For a compiled storefront-only preview:

```powershell
npm.cmd run build
npm.cmd run start
```

Those commands do not enable synthetic identities/payments. `npm.cmd run sim` uses a separate loopback-only server and refuses `NODE_ENV=production` or `DR_CREATIVE_ENV=production`. A minified local build is not authorization to deploy the simulator.

## Rehearse the journey

1. Configure artwork and quantity, add to the demo cart, then choose **Continue with a simulated request**. The cart draft is in memory until reload; submitted requests are stored on the server.
2. Choose **Ada Example · synthetic customer**, click **Use synthetic identity**, then submit. The server revalidates the provisional estimate and creates a made-to-order request awaiting review.
3. Switch to **Studio Owner · synthetic admin**. Review feasibility; enter selling components, tax and shared shipping/design in **integer paise**, delivery timing and an explanation. Issue the itemized final quote.
4. Switch to Ada. Read the quote, explicitly check acceptance and accept it. Run a **simulated** UPI/card payment. No COD or real instrument details. An uncertain result holds further payment until admin verification.
5. Switch to admin. Full payment alone cannot start work: advance the manual clock past the original four-hour change window. Progress through simulated procurement, production, dispatch and delivery; return to Ada to see tracking/history.

For unpaid-reminder drills, advance 120 minutes/run jobs, then 60/run jobs, then 60/run jobs. Both reminders and verified nonpayment are required for auto-cancellation. Skipping reminders or an outage produces a visible hold and one recovery notice; no replacement deadline is invented. Clocks never reset on revision.

During the original window Ada can modify the whole request/selected units or cancel selected quantities. Admin can cancel later with an audited reason. Cancelled paid items/tax create an immediate no-fee refund obligation, independent of retained quote acceptance. Admin reviews revised shared charges and completes/replays synthetic refunds in adapter controls. Bea's customer identity cannot see Ada's records; the catalog editor has no commerce permission.

See [simulation guide](docs/SIMULATION.md) for assumptions, command boundaries, storage/retry behavior, partial-refund examples and safe demo archiving. **Local role selection is deliberately synthetic; it is not production authentication.**

## Checks and results

```powershell
npm.cmd run check
npm.cmd run build
npm.cmd audit
```

Verified this phase: **72/72 tests**, strict typecheck, license checks for **16 installed packages**, build, and no VS Code source errors. Tests cover ownership/admin grants, stale identity reads, both deadlines, missed reminders/recovery, selected quantities, persistence after reopen, independent SQLite connections racing commands, late/uncertain/out-of-order payment, cancellation races, paid-item refund allocation and refund replay. Auth tests cover register, login, logout, session, change password, update name, CSRF, admin role and rate-limiting. The build rejects server/adapter modules in browser assets.

Browser demonstrations completed configured cart → request → itemized quote → explicit acceptance → simulated payment → delivered tracking, and paid partial cancellation/refund before retained acceptance. Customer/admin layouts had no page overflow at 1440/768/390/360 CSS widths; light/dark and reload persistence were checked. See [phase results and known gaps](docs/SIMULATION-VERIFICATION.md). Earlier storefront-only evidence is retained in [Phase 1 verification](docs/VERIFICATION.md). Browser emulation is not physical-device certification.

## Engineering and dependency notes

The pinned stack remains React 19.3.1, React Router 7.18.5, TypeScript 7.0.2 and esbuild 0.28.2 on Node 26.13.1. No npm dependency was added this phase. Node's built-in HTTP/crypto/SQLite implement the local server; one npm lockfile controls installation. The original Next.js recommendation was evaluated and adapted because its exact bundled licenses conflicted with the approved permissive dependency policy. Evidence and retained notices are in [dependency review](docs/DEPENDENCIES.md), [inventory](docs/DEPENDENCY-INVENTORY.md) and [third-party notices](docs/THIRD-PARTY-NOTICES.txt). System fonts are referenced, not bundled.

[Storefront routes](src/main.tsx) and [storefront UI](src/components/studio.tsx) retain the art-led experience; [simulation UI](src/simulation/workspace.tsx) is separate. [Server workflow](src/server/workflow.ts), [SQLite store](src/server/store.ts) and [HTTP boundary](src/server/http.ts) enforce authority. All committed monetary amounts are integer paise; no browser-submitted price/payment/refund amount is trusted. Quote revisions, acceptances, simulated invoices and financial events are immutable snapshots. Transaction locks, version checks and payload-bound retry keys protect mutations.

Artwork/prices are disclosed concepts and sample selling amounts. Email/password registration and sign-in are implemented; the production cart persists in memory until reload (server-side cart storage is a later work item). Tax rates, fiscal invoice treatment, exact boundaries, offer expiry and recovery/amendment deadlines are open; their [demo assumptions](docs/SIMULATION.md) remain labeled and production behavior is disabled/held. Noindex metadata remains appropriate for this review build.

**Data directories:** Auth accounts are stored in `.local-simulation/auth.sqlite` (simulation mode) or `.data/auth.sqlite` (production preview). Both directories are gitignored. If you clone this repository, add `.data/` to `.gitignore` manually if it is not already present.

## Next phase

Resolve owner/accountant/operations decisions first, then implement production Google identity/grants, real catalog and persistent cart, approved storage/migrations/backups, gateway reconciliation, notification evidence and operational support. Live payment/notification work needs separate authorization; the local simulator is not launch qualification. AI remains deferred.

Follow the [prioritized checklist](docs/IMPLEMENTATION-CHECKLIST.md) and completed [local simulation plan](docs/SIMULATION-PLAN.md). Later [26 October business decisions](docs/reference/Business%20Decisions%202026-10-26.md) override conflicting older proposals. [Asset provenance](docs/ASSETS.md) records the unchanged approved logo and concept disclosures. Sibling branding/design originals remain unchanged. Nothing was deployed, pushed to GitHub, purchased or connected to a live provider.
