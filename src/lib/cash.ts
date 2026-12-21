/**
 * Cash in and cash out through a Testnet anchor (`@stealthbridge/sdk/anchor`).
 * The anchor's answers stay in this tab. Our server keeps only the record
 * below, as this app reports it; what the app shows comes from the anchor.
 */
import type { AnchorClient, AnchorTransferRecord } from "@stealthbridge/sdk/anchor";

/** Circle's Testnet USDC: the asset our USDC pool and the test anchor share. */
export const CASH_ASSET = { code: "USDC", issuer: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5" } as const;
export const PARTNER_NAME = "Stellar test anchor";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const STATUSES = ["started", "needs_action", "processing", "completed", "failed"];
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const fields = (v: Record<string, unknown>) =>
  typeof v.id === "string" && UUID.test(v.id) && typeof v.anchor_domain === "string" && /^[a-z0-9.-]{4,253}$/.test(v.anchor_domain) &&
  typeof v.anchor_transaction_id === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(v.anchor_transaction_id) &&
  (v.kind === "deposit" || v.kind === "withdrawal") && STATUSES.includes(String(v.status));

export type AnchorReport = { id: string; anchor_domain: string; anchor_transaction_id: string; kind: AnchorTransferRecord["kind"]; status: AnchorTransferRecord["status"] };
export type SavedTransfer = AnchorReport & { created_at_unix: number };
export const validAnchorReport = (v: unknown): v is AnchorReport => isObj(v) && Object.keys(v).length === 5 && fields(v);
export const validAnchorList = (v: unknown): v is { items: SavedTransfer[] } =>
  isObj(v) && Array.isArray(v.items) && v.items.every((i) => isObj(i) && fields(i) && Number.isSafeInteger(i.created_at_unix));

export async function savedTransfers(signal?: AbortSignal): Promise<SavedTransfer[]> {
  const res = await fetch("/api/account/anchor-transfers", { cache: "no-store", credentials: "same-origin", signal });
  const body: unknown = res.ok ? await res.json() : null;
  if (!validAnchorList(body)) throw new Error("unavailable");
  return body.items;
}
/** True when our server has the record, so the transfer can be found again later. */
export async function saveTransfer(id: string, r: AnchorTransferRecord): Promise<boolean> {
  const body: AnchorReport = { id, anchor_domain: r.anchorDomain, anchor_transaction_id: r.anchorTransactionId, kind: r.kind, status: r.status };
  try {
    return (await fetch("/api/account/anchor-transfers", { method: "PUT", cache: "no-store", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })).ok;
  } catch { return false; }
}

/** Seven-decimal amounts as integers, so comparisons are exact. */
export function units(amount: string): bigint {
  const [whole = "0", part = ""] = amount.split(".");
  return BigInt(whole || "0") * BigInt(10_000_000) + BigInt(part.padEnd(7, "0").slice(0, 7) || "0");
}
export function fromUnits(n: bigint): string {
  const part = (n % BigInt(10_000_000)).toString().padStart(7, "0").replace(/0+$/, "");
  return `${n / BigInt(10_000_000)}${part ? `.${part}` : ""}`;
}

declare global {
  interface Window {
    /** Browser tests on a local server only: a stand-in for the anchor client. */
    __stealthbridgeAnchorClient?: AnchorClient;
  }
}
export async function cashClient(address: string): Promise<AnchorClient> {
  const local = location.hostname === "127.0.0.1" || location.hostname === "localhost";
  if (local && window.__stealthbridgeAnchorClient) return window.__stealthbridgeAnchorClient;
  const [sdk, wallets, app] = await Promise.all([import("@stealthbridge/sdk/anchor"), import("@/lib/stellar-wallets"), import("@/lib/private-payments")]);
  return sdk.createAnchorClient({ anchor: sdk.ANCHORS.testAnchor, signer: wallets.walletSigner(address).signer, networkPassphrase: app.TESTNET_PASSPHRASE, horizonUrl: app.TESTNET_HORIZON_URL });
}
