<div align="center">

<img src="public/brand/stealthbridge-logo.svg" alt="StealthBridge" width="520" />

# StealthBridge app

**Private cross-border stablecoin payments on Stellar.**

[Live app](https://stealthbridge.vercel.app) · [Product](PRODUCT.md) · [Design system](DESIGN.md) · [Architecture](ARCHITECTURE.md) · [Privacy model](PRIVACY-MODEL.md) · [Roadmap](ROADMAP.md)

![Network: Stellar Testnet](https://img.shields.io/badge/network-Stellar%20Testnet-0d7867)
![Next.js 16](https://img.shields.io/badge/Next.js-16-0f1c24)
![WCAG 2.2 AA](https://img.shields.io/badge/accessibility-WCAG%202.2%20AA-1f5ea6)
![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-0f1c24)

</div>

## Demo

[![StealthBridge demo: private stablecoin payments on Stellar Testnet](https://img.youtube.com/vi/QFb6yyijFn4/hqdefault.jpg)](https://www.youtube.com/watch?v=QFb6yyijFn4)

Watch the product demo on YouTube (Stellar Testnet, test assets only).

---

## Contents

- [Demo](#demo)
- [What this is](#what-this-is)
- [Status](#status)
- [What a private payment hides](#what-a-private-payment-hides)
- [Screens](#screens)
- [Signing in with any Stellar wallet](#signing-in-with-any-stellar-wallet)
- [How the app talks to the backend](#how-the-app-talks-to-the-backend)
- [Project layout](#project-layout)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Scripts and checks](#scripts-and-checks)
- [Tests](#tests)
- [Design system](#design-system)
- [Accessibility](#accessibility)
- [Deployment](#deployment)
- [Product rules](#product-rules)
- [Roadmap](#roadmap)
- [Contributing, security, license](#contributing-security-license)

---

## What this is

StealthBridge is open-source financial infrastructure on Stellar being built for privacy-preserving cross-border stablecoin payments. The product serves individuals, businesses and payment providers through one payment system and a shared TypeScript SDK. Its Personal rail integrates an upstream shielded pool; business controls and provider integrations build on that same product architecture. The current release is Testnet-only with test assets, and the complete customer payment journey must not be assumed available until the relevant SDK, backend and chain capabilities are verified.

This repository is the customer app: the public page, the signed-in app, and the server-side BFF (backend-for-frontend) route handlers that hold the session and call the [backend](https://github.com/stealthbridge-labs/stealthbridge-backend). Payment and cryptographic logic does not live here. It comes from [`@stealthbridge/sdk`](https://github.com/stealthbridge-labs/stealthbridge-sdk) (pinned to `0.5.0-beta.3`), and proofs are generated in the browser through that SDK.

## Status

| Area | Status |
| --- | --- |
| Public page explaining private payments, what's hidden and what's public | **Live** |
| Sign in with a Stellar wallet (SEP-53 message, or a challenge transaction that can never execute) | **Live** |
| Balance (public from Horizon, private from this device's notes), Receive (your address, private address, private receiving), Activity and receipts, Settings (privacy, key backup and restore, sessions) | **Live**, real data only |
| Organisations, team, invitations, API keys and webhooks, saved recipients, profile settings | **Live** (the backend reports what is enabled; the frontend has no feature flags) |
| Shield, Send privately, scan, Withdraw, receipts (EURC and USDC) | **Live on Testnet** through `@stealthbridge/sdk/private`: proofs are built in the browser, and a receipt appears only after Stellar confirms the transaction. Verified end to end through the app UI (`scripts/testnet-app-e2e.mjs`). |
| Passkey accounts: create one without a wallet seed (`/app/passkey/new`), sign in with it (`/login/passkey`), recover on a new device (`/recovery`) | **Built, Testnet only.** Checked in automated browser tests; a pass on real phones and laptops hasn't been done yet |
| Business: payouts with maker-checker approval, a team treasury that needs several approvals, files for an auditor (`/app/business/[id]/payouts/auditor`, opened at `/disclosure`) | **Built, Testnet only.** A full live-site run (create a workspace, invite, approve and pay one payout) hasn't been recorded yet |
| Cash in and out through Stellar's test anchor (`/app/cash`) | **Built, Testnet only.** Not private: the anchor knows who you are |
| Hide my address: private sends and withdrawals submitted by a shared relay account | **Live on Testnet** |

Everything runs on **Stellar Testnet with test assets.** No real money moves. The shielded pools are Nethermind's Stellar Private Payments (upstream's EURC pool, and StealthBridge's own USDC pool running upstream's pool code on upstream's verifier): unaudited, with a small trusted-setup ceremony.

## What a private payment hides

| Step | Public on the ledger | Hidden |
| --- | --- | --- |
| Shield (deposit) | Your account, the amount, the time | Which note was created for whom |
| Private send | The submitting address (yours, or a shared relay account with Hide my address), the time, fee payer and pool | **Recipient and amount** (and the spent-note details) |
| Withdraw | The receiving account, the amount, the time | Which deposit paid for it |

The app must say this, and nothing stronger, wherever it talks about privacy. The full model is in [PRIVACY-MODEL.md](PRIVACY-MODEL.md) and the canonical [contracts model](https://github.com/stealthbridge-labs/stealthbridge-contracts/blob/main/PRIVACY-MODEL.md).

## Screens

| Route | Who | What it shows |
| --- | --- | --- |
| `/` | Everyone | Home: how a private payment works, what the network can see, who it's for |
| `/send`, `/business`, `/developers` | Everyone | Product pages for people, businesses and developers |
| `/privacy` | Everyone | What a private payment hides and what stays public |
| `/proof` | Everyone | Which Testnet contracts the app uses, whether their code matches the checked version, and the latest public check results |
| `/status` | Everyone | Live status of the API, private payments, the history service, the relay and Stellar Testnet RPC |
| `/docs` | Everyone | Guides for Testnet payments, recovery, approving a payout and the SDK |
| `/login`, `/login/passkey` | Everyone | Sign in with a Stellar wallet, or with a passkey |
| `/recovery` | Everyone | Open your private balance on a new device |
| `/join` | Everyone (sign-in asked on the page) | Accept an invitation to a business |
| `/disclosure` | Everyone | Open a payments file a business chose to show you |
| `/app` | Signed in | Balance: private (after you unlock it on this device) and public (read from Stellar Testnet) |
| `/app/send`, `/app/shield`, `/app/withdraw` | Signed in | Send privately, add funds, move funds to your public balance (EURC or USDC): review of what is private and public, honest proof progress, receipt after confirmation |
| `/app/receive` | Signed in | Your Stellar address, your private address, and turning on private receiving (a public registration) |
| `/app/activity`, `/app/activity/[id]` | Signed in | Private payments and receipts, only after the chain confirms them |
| `/app/cash` | Signed in | Cash in and out through Stellar's test anchor (public, not private) |
| `/app/move` | Signed in | Move funds from a previous pool deployment to the current one (public steps shown first) |
| `/app/passkey/new` | Signed in | Create a passkey account, with your wallet or a recovery key as guardian |
| `/app/recipients` | Signed in | Saved recipients (address checked against the network, never claimed as ownership) |
| `/app/business`, `/app/business/new` | Signed in | Your businesses; create one |
| `/app/business/[id]` | Member | Business overview |
| `/app/business/[id]/payouts`, `/app/business/[id]/payouts/auditor` | Member | Payout requests (also from a CSV file); a file of chosen payments for an auditor |
| `/app/business/[id]/approvals` | Member (approving needs the approver role) | Approve or reject payouts and pay approved ones; the team treasury |
| `/app/business/[id]/team`, `/app/business/[id]/profile`, `/app/business/[id]/developers` | Member | Team and invitations; business profile; API keys and webhooks |
| `/app/settings`, `/app/settings/security`, `/app/settings/privacy`, `/app/settings/sessions` | Signed in | Account, Security and recovery, Privacy, Sessions |
| `/app/privacy` | Signed in | Redirects to `/app/settings/privacy` |

The Personal workspace navigation holds only **Balance, Send, Receive, Activity** and Settings. Saved recipients are reached from Send. Once the wallet belongs to a business, a workspace switcher offers Personal and each business (Overview, Payouts, Approvals, Team, Business profile, Developers). On phones the bottom tab bar shows the first four and a More menu.

If private payments can't run on this device (for example, its history is older than the public RPC keeps and no history service is set), Balance and Activity say **Private balance unavailable** / **Activity unavailable** with the reason and a Try again button, instead of offering Unlock again or showing an empty balance. Every `/app` page has a loading state (`src/app/app/loading.tsx`) and an error boundary (`src/app/app/error.tsx`) that never suggests repeating a payment blindly.

## Signing in with any Stellar wallet

The login screen opens the [Stellar Wallets Kit](https://stellarwalletskit.dev) modal (`@creit-tech/stellar-wallets-kit` 2.8.0) with these modules enabled: Varial (formerly Freighter), xBull, Albedo, LOBSTR, Rabet, Hana, Klever, OneKey, Bitget, Fordefi, CactusLink, D'CENT, Scopuly and Ghostsig. MetaMask's Stellar snap is left out until an upstream packaging bug is fixed. HOT, Ledger, Trezor and WalletConnect mobile wallets are not offered yet: the SDK supports them, and they join when the login moves onto the SDK's wallet list (Trezor and WalletConnect also need app identity settings).

Proving you control the account, without moving money:

1. `POST /api/auth/challenge` returns a message naming the account, the network (`Test SDF Network ; September 2015`) and a five-minute expiry, and says that no transaction, payment, approval or transfer is authorised.
2. If the wallet supports **SEP-53** message signing, it signs that message.
3. If it doesn't (some hardware and WalletConnect wallets), it signs a **challenge transaction** instead: source is your own account with sequence number 0, so the network always rejects it; its only operation is a `manage_data` entry inside the five-minute window. It can never execute or charge a fee.
4. `POST /api/auth/verify` checks the signature against the account key and sets a **two-hour session** in an HTTP-only, `SameSite=Strict`, secure cookie (`sb_user_session`). Cross-origin requests are refused.

### Wallet matrix (Testnet)

What each wallet has done in the app, through its real extension and popups. Automated runs use `scripts/wallets/wallet-e2e.mjs` (Playwright Chromium, unpacked extension, disposable account, production build on `localhost` with Document-Isolation-Policy). "Manual" rows wait for a person to run the checklist in the workspace `PROGRESS.md`.

| Wallet | Sign in | Private keys from | Add funds | Send privately | Move to public | Receive | How verified |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Varial 5.53.1 | yes | wallet message (SEP-53) | yes `5e4c61c7…` | yes `b213379d…` | yes `4fa15c55…` | yes (fresh browser) | automated, 2026-12-07/08 |
| xBull 1.40.0 | yes | wallet message (SEP-53) | yes `c0ae0440…` | yes `db1ad08d…` (fresh browser) | yes `2a5023b2…` | not run | automated, 2026-12-07/08 |
| LOBSTR (extension) | not run | expected: wallet message | not run | not run | not run | not run | manual |
| Albedo | not run | expected: device key (no SEP-53) | not run | not run | not run | not run | manual |
| Hana, Rabet | not run | Hana: wallet message; Rabet: device key (expected) | not run | not run | not run | not run | manual |
| WalletConnect (LOBSTR mobile), HOT, Ledger, Trezor | not offered yet | | | | | | see above |

Fresh-browser runs need pool history older than the RPC's ~7 days, so they used the history service (`NEXT_PUBLIC_STEALTHBRIDGE_BOOTNODE_URL`, `stealthbridge-backend/indexer`). Funds are Testnet USDC; the Testnet DEX has no EURC path to buy test funds from.

## How the app talks to the backend

```mermaid
sequenceDiagram
    participant B as Browser
    participant F as Next.js BFF (/api/*)
    participant A as Backend (/v1/*)
    B->>F: Request with session cookie
    F->>F: Check session and Origin
    F->>A: Same request, signed with HMAC (account, method, path, body hash, timestamp, nonce)
    A->>A: Verify signature, freshness, single-use nonce
    A-->>F: JSON
    F-->>B: Validated JSON (no-store)
```

- Browser code never calls the backend directly and never sees the bridge secret.
- Each account call carries `x-stealthbridge-account`, `x-stealthbridge-issued-at`, `x-stealthbridge-nonce` and `x-stealthbridge-signature`, signed with `STEALTHBRIDGE_ACCOUNT_BRIDGE_SECRET` (`src/lib/bff.ts`).
- Responses are validated with strict shape checks before they reach a component.

BFF routes in `src/app/api/`:

| Route | Purpose |
| --- | --- |
| `auth/challenge`, `auth/verify`, `auth/session`, `auth/logout` | Wallet sign-in and session |
| `account/profile`, `account/directory`, `account/sessions` | Profile preferences; organisations you belong to; signed-in sessions |
| `account/business-onboarding`, `account/team-invites`, `account/organizations/[id]/team` | Business registration, invitations, team |
| `account/beneficiaries` | Saved recipients |
| `account/anchor-transfers` | Cash-in and cash-out ids and statuses |
| `business/payouts` | Payout requests, approvals and the paying claim |
| `business/api-credentials`, `business/webhooks`, `business/webhooks/deliveries`, `business/webhooks/test` | API keys and webhooks |
| `relay/tokens` | Anonymous tokens for the relays, which the page then calls without its session |
| `diagnostics/features` | What the backend can run |
| `public/classic-recipient/[address]` | Does this Stellar account exist? Never ownership |

## Project layout

```text
src/
  app/
    page.tsx                home page (components/home.tsx)
    send/, business/, developers/, privacy/, proof/, status/, docs/   public pages
    login/, recovery/, join/, disclosure/   sign-in (wallet or passkey), recovery, invitations, auditor files
    app/                    signed-in screens: balance, send, shield, withdraw, receive, activity, cash, move,
                            passkey, recipients, business (overview, payouts, approvals, team, profile, developers), settings
    api/                    BFF route handlers
    design-system.css       tokens and component styles (DESIGN.md)
    globals.css                  Tailwind 4 @theme tokens and the sb-* component layer
  components/
    app/                    balance, payment flows (send, shield, withdraw, cash, move), receive, activity, recipients
    business/               business workspace: payouts, approvals, treasury, auditor files, team, developers
    passkey/                passkey onboarding and recovery
    settings/               account, security, privacy, sessions
    site/                   public header, footer, sections, hero motion
    ui/                     local shadcn-compatible primitives
  lib/                      session, BFF signing, validators for backend responses, wallet kit wiring
tests/
  *.test.mjs                node tests (validators, BFF contracts, navigation, copy rules)
  browser/*.spec.ts         Playwright (public page, sign-in, app screens, recipients, motion)
scripts/                    landing and SEO checks, customer smoke, Testnet app and wallet runs, live-site checks
```

## Getting started

Prerequisites: Node 22+, npm, and a running [backend](https://github.com/stealthbridge-labs/stealthbridge-backend) for signed-in screens (the public page and login work without one).

```bash
git clone https://github.com/stealthbridge-labs/stealthbridge-frontend
cd stealthbridge-frontend
npm ci --ignore-scripts

export STEALTHBRIDGE_WEB_SESSION_SECRET=$(openssl rand -hex 48)
export STEALTHBRIDGE_API_URL=http://127.0.0.1:8080          # local backend
export STEALTHBRIDGE_ACCOUNT_BRIDGE_SECRET=…                 # same value the backend uses
npm run dev                                                   # http://localhost:3000
```

Install any Stellar wallet extension (Varial, formerly Freighter, xBull, LOBSTR, …; the full list is under [Signing in](#signing-in-with-any-stellar-wallet)), switch it to **Testnet**, fund the account with [Friendbot](https://laboratory.stellar.org/#account-creator?network=test) if you like, and sign in.

## Configuration and feature flags

The frontend has **no feature flags**: released features are on, and the backend decides what can run (`/api/diagnostics/features`, shown under Settings → Network). Names only below; never commit values.

| Variable | Read by | Required | Default | What it gates |
| --- | --- | --- | --- | --- |
| `STEALTHBRIDGE_WEB_SESSION_SECRET` | server (`src/lib/wallet-auth.ts`) | yes | none | Signing of the sign-in challenge and session cookies. Without it nobody can sign in |
| `STEALTHBRIDGE_API_URL` | server (BFF routes, `src/lib/bff.ts`) | no | the production backend | Which backend the BFF calls. Empty string means no backend (used by tests) |
| `STEALTHBRIDGE_ACCOUNT_BRIDGE_SECRET` | server (BFF routes) | for signed-in data | none | HMAC secret shared with the backend (at least 32 bytes). Without it, account, business, team and recipient screens show an error state |
| `NODE_ENV` | server (`src/lib/wallet-auth.ts`, `src/proxy.ts`) | set by Next.js | by command | Marks the session cookie `Secure` in production; in development the Content-Security-Policy also allows `'unsafe-eval'` and `ws:` for React's dev tooling |
| `NEXT_PUBLIC_STEALTHBRIDGE_BOOTNODE_URL` | browser, inlined at build (`src/lib/private-payments.ts`); its origin is added to the Content-Security-Policy's `connect-src` (`src/proxy.ts`, `next.config.ts`) | for new devices once pool history is older than ~7 days | none (RPC only) | The history service the private client uses for ledgers the public RPC no longer keeps: `https://stealthbridge-backend.vercel.app/v1/history` in Production and Preview (the backend's SPP bootnode route, `stealthbridge-backend/indexer/DEPLOY.md`; the Docker bootnode there is the self-host option). It serves public pool events only and sees the visitor's IP and timing, never keys or notes. Without it a device that must rebuild older history gets "history service isn't available" and nothing is sent |
| `NEXT_PUBLIC_APP_VERSION` | browser, set by `next.config.ts` from `package.json` | never set by hand | the app version | Sent with privacy-safe error reports (`src/lib/error-report.ts`). |
| `NEXT_PUBLIC_SDK_VERSION` | browser, set by `next.config.ts` from the `@stealthbridge/sdk` dependency | never set by hand | the pinned SDK version | Sent with privacy-safe error reports. |
| `DEBUG_POPUPS`, `DEBUG_DIR`, `HEADED` | `scripts/wallets/wallet-e2e.mjs` | no | off; OS temp folder; headless | Log each wallet popup's buttons and save screenshots (to `DEBUG_DIR`) when a step fails; `HEADED=1` shows the browser |
| `STEALTHBRIDGE_SMOKE_ORIGIN` | `scripts/smoke-customer-journey.mjs` | no | production URL | Which deployment the smoke script visits |
| `LIVE_BASE` | `scripts/live-business-flow.mjs`, `scripts/wallets/live-run.mjs` | no | production URL | Which deployment the on-demand live flows use |
| `LIVE_CHECK_DIR` | `scripts/live-browser-check.mjs` | no | `live-check` | Where the live-site Chromium check (CI workflow `live-browser-check.yml`) writes its screenshots and `result.json` |

CI and Vercel install with `npm ci` against the committed lockfile.


## Scripts and checks

| Command | Does |
| --- | --- |
| `npm run dev` / `npm run build` / `npm run start` | Develop, build, serve |
| `npm run typecheck` | TypeScript, no emit |
| `npm run lint` | ESLint |
| `npm run test:landing` | Starts the production build and checks the public page, login, and that removed routes return 404 |
| `node scripts/verify-seo.mjs` | Metadata, sitemap and robots rules |
| `node --test --test-concurrency=1 tests/*.test.mjs` | Unit and contract tests |
| `npm run test:browser` (`npx playwright test`) | Browser tests on desktop, phone and reduced-motion profiles |
| `npm run smoke:customer` | Read-only signed-in smoke against a deployment you name |
| `node scripts/spp-assets.mjs` | Copies the pinned Stellar Private Payments client and the circuits the app uses into `public/spp/` (checked against `circuits.json`); runs before `dev` and `build` |
| `live-browser-check.yml`, started by hand with `flow: business` or `flow: wallets` | From a GitHub runner against the live site, with throwaway Testnet accounts: the Business workspace end to end, or a private payment with the real Varial and xBull extensions, checking on Horizon that a relay account submitted it |
| `node scripts/wallets/wallet-e2e.mjs --wallet varial\|xbull --ext <unpacked extension> --accounts <accounts.json>` | A private payment through the app with a **real wallet extension** and its own popups: connect, unlock, register, shield, send, withdraw, scan (`--steps`). Accounts are disposable Testnet keys (`scripts/wallets/accounts.mjs` makes and funds them); never use a real wallet. Needs `npm run start` on `localhost:3200` |
| `node scripts/testnet-app-e2e.mjs` | Shield, private send and withdraw through the app UI on Stellar Testnet against a local production server, with disposable keys in `SENDER_SECRET` and `RECIPIENT_SECRET` (a key stands in for a wallet extension on localhost only) |

The full gate, also run in CI: typecheck, lint, build, landing, SEO, node tests, Playwright.

## Tests

- **Node (`tests/*.test.mjs`):** response validators for every backend shape, BFF signing and refusal rules, navigation limited to the MVP screens, removed screens stay removed, and customer copy never says payments are public-only or privacy is permanently unavailable.
- **Playwright (`tests/browser/*.spec.ts`):** the public page's privacy statements and keyboard-operable questions; removed pages return 404; sign-in with a real Ed25519 key over SEP-53 and over the challenge transaction (forged and cross-origin attempts fail); signed-in screens show only session data; recipients validation; phone layouts without horizontal scroll; reduced motion.

Browser tests mock backend responses with fixtures that live only in tests. No runtime screen uses fake data.

## Design system

The original dark StealthBridge brand: deep teal canvas `#031419`, mint `#80f6db` for what is private, amber `#f5cf86` for what is public, blue `#8cc8f5` for in progress, and the ribbon logo. Inter Tight for display, Inter for UI with tabular figures, JetBrains Mono for addresses and hashes, all self-hosted through `next/font`. Motion is GSAP: one hero intro, reveal-once sections, one ambient loop paused off-screen, and the final state under reduced motion. The signature surface is the **private payment receipt**, where every row says who can see it. Tokens, type scale and components: [DESIGN.md](DESIGN.md).

## Accessibility

Target: **WCAG 2.2 AA**.

- Visible focus on every control, full keyboard use, skip link to the main content.
- 44px minimum touch targets on controls, meaningful labels, live regions for copy confirmations.
- AA contrast on the dark theme; status colours are never the only signal.
- `prefers-reduced-motion` shows the final state: no intro, no reveals, no ambient loop. Hero text renders without JavaScript.
- Mobile-first layouts, tested at 390px wide.
- Plain language: no XDR, nullifier, Soroban or Groth16 on customer screens.

Found a barrier? [Open an issue](https://github.com/stealthbridge-labs/stealthbridge-frontend/issues).

## Deployment

Every push to `main` deploys to Vercel production at [stealthbridge.vercel.app](https://stealthbridge.vercel.app). There is no branch protection, so the full gate runs before every push, and the deployment and live page are checked after it.

## Product rules

- Real SDK and backend data only: no mocks, demo balances or simulated success in runtime screens.
- Nothing is "sent" or "confirmed" until the chain confirms it; status comes from observed chain state.
- A private payment never falls back silently to a public one.
- Every privacy statement is true, including that deposits, withdrawals and the submitting address are public (with Hide my address, a shared relay account is the submitter instead).
- Shielded keys, notes, witnesses and proofs stay in the browser.
- Proof generation shows honest progress.

More in [PRODUCT.md](PRODUCT.md) and [AGENTS.md](AGENTS.md).

## Roadmap

The Personal journey (wallet connection, shielded identity, deposit, private in-pool send, receive and scan, withdrawal, activity and receipts) runs on Testnet. Each screen must reflect an implemented SDK and backend capability and observed chain evidence, and must say that the submitting address, time, fee payer and pool are public while the in-pool recipient and amount are hidden. Mainnet needs an audited pool, a larger trusted setup and an owner decision first. See [ROADMAP.md](ROADMAP.md).

## Contributing, security, license

- [CONTRIBUTING.md](CONTRIBUTING.md): checks and rules.
- [SECURITY.md](SECURITY.md): report vulnerabilities privately through GitHub security advisories.
- [Code of Conduct](CODE_OF_CONDUCT.md).
- [Apache-2.0 license](LICENSE).

Related: [SDK](https://github.com/stealthbridge-labs/stealthbridge-sdk) · [Backend](https://github.com/stealthbridge-labs/stealthbridge-backend) · [Contracts](https://github.com/stealthbridge-labs/stealthbridge-contracts) · [Organisation](https://github.com/stealthbridge-labs)
