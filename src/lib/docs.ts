import { GITHUB_ORG, NPM_PACKAGE_URL } from "./site-links.ts";

/**
 * The docs pages. How-to only: anything the repositories already document
 * (API, architecture, the full privacy model) is linked, not copied.
 */
export type DocLink = { label: string; href: string };
export type DocSection = { title: string; steps?: readonly string[]; text?: readonly string[]; code?: string; links?: readonly DocLink[]; details?: string };
export type Doc = { slug: string; title: string; description: string; sections: readonly DocSection[] };

const SDK = `${GITHUB_ORG}/stealthbridge-sdk`;
const PRIVACY_PAGE = { label: "How privacy works", href: "/privacy" };

export const DOCS: readonly Doc[] = [
  {
    slug: "getting-started", title: "Getting started",
    description: "Sign in, add test stablecoins, send privately, receive and move money back to a public balance on StealthBridge.",
    sections: [
      { title: "Before you start", text: ["StealthBridge runs on Stellar Testnet with test EURC and test USDC. They have no value, and real money is switched off.", "You need a Stellar wallet set to Testnet, or a passkey on your phone or computer."] },
      { title: "Sign in and open your private balance", steps: ["Open the app and connect your wallet, or create a passkey account.", "On Balance, unlock your private balance. Your wallet signs a message. It can't move funds.", "The first time takes longer, because your browser downloads the files that build payments on your device."] },
      { title: "Add funds", steps: ["Get test EURC or USDC into your public balance.", "Choose Add funds privately, then a stablecoin and an amount.", "Approve in your wallet or with your passkey. This step is public: anyone can see your address and the amount."] },
      { title: "Send", steps: ["Choose Send and enter the recipient's private address, or their Stellar address if they turned on private receiving.", "Check the review. A private payment can't be undone.", "Approve. Your device builds the proof, then the payment goes to Stellar.", "The payment is done when Stellar confirms it. The app shows a receipt."] },
      { title: "Receive", steps: ["Choose Receive and unlock your private balance.", "Share your private address. It starts with sbz1.", "To let people pay your Stellar address instead, turn on private receiving. That step is public, but it never shows what you receive."] },
      { title: "Move to a public balance", text: ["Choose Move to public on the Balance page. The receiving address and the amount are public. Taking out the amount you just put in makes the two easy to connect."], links: [PRIVACY_PAGE] },
    ],
  },
  {
    slug: "privacy", title: "What is private and what is public",
    description: "A short guide to what a StealthBridge payment hides, what stays public, what the relay sees and why pool size matters.",
    sections: [
      { title: "Private", text: ["Inside the pool, the public ledger doesn't show who a payment went to or how much it was. Only the sender and the recipient can read that.", "Your private keys stay on your device. We never have them."] },
      { title: "Public", text: ["Adding funds shows your account and the amount. Moving money out shows the receiving account and the amount.", "A private payment itself is visible as a transaction, with its time and the address that submitted it."] },
      { title: "Hide my address", text: ["When this is on, a shared StealthBridge address submits the payment instead of yours. Our relay sees the transaction and your device's IP address while it handles the request. It doesn't get your sign-in, your keys, the recipient or the amount."] },
      { title: "Pool size matters", text: ["Your payment hides among other payments in the same pool. With few of them, there is little to hide among. The Privacy page shows how many deposits each pool has."], links: [{ label: "See pool sizes", href: "/privacy#pools" }] },
      { title: "Not audited yet", text: ["The pool is an early version built by Nethermind and has not been audited. That is why only test assets work here."], links: [{ label: "Check what runs on Testnet", href: "/proof" }, { label: "Full privacy model", href: `${SDK}/blob/main/PRIVACY-MODEL.md` }], details: "Private payments use Stellar Private Payments: Groth16 proofs over commitments and nullifiers in a shared pool contract on Stellar." },
    ],
  },
  {
    slug: "recovery", title: "Recovery",
    description: "What to back up, how to open your private balance on a new device and what can't be recovered on StealthBridge.",
    sections: [
      { title: "Wallets that sign messages", text: ["Your private keys come from your wallet's signature. Sign in with the same wallet account on a new device and unlock: the same keys are created again."] },
      { title: "Other wallets", text: ["If your wallet can't sign messages, the keys exist only on the device where they were made. Without a backup, losing that device means losing your private balance."] },
      { title: "Make a backup", steps: ["Open Settings, then Security and recovery.", "Unlock your private balance and choose Download backup.", "Choose a passphrase of at least 12 characters. Nobody can open the file without it, including us.", "Keep the file and the passphrase in different places."] },
      { title: "Passkey accounts", text: ["A passkey account has a recovery key: your Stellar wallet, or a separate key you saved. It lets you replace a lost passkey. Back up your private keys too, because a new passkey can't create the old ones."] },
      { title: "What we can't do", text: ["We can't reset your keys, open your backup or bring back a lost private balance, because we never have them."], links: [{ label: "Recover your account", href: "/recovery" }] },
    ],
  },
  {
    slug: "business", title: "Business basics",
    description: "Set up a StealthBridge workspace, give teammates roles, ask for and approve payouts, and show payments to an auditor.",
    sections: [
      { title: "Set up a workspace", steps: ["In the app, create a business.", "Invite teammates from Team by account or by link. They join as viewers.", "Give each person a role once they have joined."] },
      { title: "Roles", text: ["Owners and admins manage the team, API keys and webhooks. They can also ask for and approve payouts.", "Operators ask for payouts. Approvers approve them. Viewers can only look."] },
      { title: "Pay someone", steps: ["Someone asks for a payout, one at a time or from a CSV file.", "A different teammate approves it. Nobody can approve their own request.", "The person who approves it sends it from their own private balance."] },
      { title: "Who sees what", text: ["The public ledger doesn't show who was paid or how much. Your team and StealthBridge's server do see the payout details, because approvals need them."] },
      { title: "Treasury", text: ["A treasury is a shared account that needs several approvals to move money. Its balance, its members and its transfers are public on Stellar. The app can use a treasury but can't create one yet."] },
      { title: "Show payments to an auditor", text: ["Choose exactly which payments to share and download a file. The auditor opens it without an account. You can't take a file back once it is shared."], links: [{ label: "Open a shared file", href: "/disclosure" }] },
    ],
  },
  {
    slug: "developers", title: "Developers",
    description: "Install the StealthBridge SDK, make a first private payment on Stellar Testnet, and find the reference, examples and webhooks.",
    sections: [
      { title: "Install", text: ["You need Node 22 or later, or a modern browser. The stable release covers private payments. Business, anchor and Node features are in the beta."], code: "npm i @stealthbridge/sdk\nnpm i @stealthbridge/sdk@beta", links: [{ label: "Versions on npm", href: NPM_PACKAGE_URL }] },
      { title: "Quick start", text: ["The README has a working example for each part: adding funds, sending, syncing and withdrawing, plus business payouts and the treasury."], links: [{ label: "SDK README", href: `${SDK}#quick-start` }] },
      { title: "API reference", text: ["The reference is generated from the code with npm run docs. It isn't hosted on the web yet. Every error code and what to do about it is on the errors page."], links: [{ label: "Error codes", href: `${SDK}/blob/main/docs/errors.md` }, { label: "REST API (OpenAPI)", href: `${SDK}/blob/main/specs/backend-openapi.v0.3.yaml` }] },
      { title: "Examples", text: ["A Next.js starter app and a Node script, both for Testnet."], links: [{ label: "Examples", href: `${SDK}/tree/main/examples` }] },
      { title: "React and command line", text: ["React hooks and a command-line tool are in the SDK repository. They aren't on npm yet."], links: [{ label: "Packages", href: `${SDK}/tree/main/packages` }] },
      { title: "API keys and webhooks", steps: ["Create a business workspace and open its Developers page.", "Create an API key. The full key is shown once.", "Add an HTTPS address for webhooks and keep its signing secret.", "Send a test event, and check the signature before you trust a request."] },
    ],
  },
];
