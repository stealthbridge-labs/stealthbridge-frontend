/**
 * How many deposits each private pool has, from the history service's public
 * count (`GET /v1/history/pools`). A payment hides among the pool's other
 * payments, so the number is the plainest honest measure of how much there is
 * to hide among. A count that is missing or still being caught up is null
 * ("Unknown"), never an estimate.
 */
import { API_BASE } from "./status.ts";

export type PoolAsset = "EURC" | "USDC" | "XLM";
/** Testnet pools, as pinned in the contracts repo's privacy lock. */
export const POOL_IDS: Record<PoolAsset, string> = {
  EURC: "CC3ON5MXB3BC6GIOUG55XKGZWOI6J7D62FROSO7ELUNPP6R2AQMJHLXZ",
  USDC: "CAUNYGM7IKHPSSORJ2Z5WJMN27PWDTCXVLOWJIS4PVS7UXX3CF27O2QC",
  XLM: "CCVQ542UHTVJ7IMRH4A4X5IPPY5FTOHONQLFXBKRAOTSQBIIBW7RR3ZI",
};
/**
 * Below this many deposits we say the pool is small. There is no number that
 * makes a pool "anonymous": one person can make many deposits, and timing and
 * amounts still link payments. 100 is our own line for when a warning is
 * clearly due; above it we only stop calling the pool small.
 */
export const SMALL_POOL_DEPOSITS = 100;

export type PoolSizes = { readAt: number; deposits: Record<PoolAsset, number | null> };

export function parsePoolSizes(body: unknown): PoolSizes | null {
  const b = body as { asOf?: unknown; pools?: unknown } | null;
  const readAt = typeof b?.asOf === "string" ? Date.parse(b.asOf) : NaN;
  if (!Number.isFinite(readAt) || !Array.isArray(b?.pools)) return null;
  const rows = b.pools as { contractId?: unknown; deposits?: unknown; complete?: unknown }[];
  const count = (id: string) => {
    const row = rows.find((r) => r?.contractId === id);
    return row?.complete === true && Number.isSafeInteger(row.deposits) && (row.deposits as number) >= 0 ? (row.deposits as number) : null;
  };
  return { readAt, deposits: { EURC: count(POOL_IDS.EURC), USDC: count(POOL_IDS.USDC), XLM: count(POOL_IDS.XLM) } };
}

export async function readPoolSizes(fetchFn: typeof fetch = fetch): Promise<PoolSizes | null> {
  try {
    const res = await fetchFn(`${API_BASE}/v1/history/pools`, { credentials: "omit", signal: AbortSignal.timeout(8000) });
    return res.ok ? parsePoolSizes(await res.json()) : null;
  } catch { return null; }
}

/** What the number means for the person about to rely on the pool. */
export function poolNote(deposits: number | null): string {
  if (deposits === null) return "We couldn't read how many deposits this pool has, so we can't say how well it hides a payment.";
  if (deposits < SMALL_POOL_DEPOSITS) return "Few deposits so far, so privacy is weaker here: there is little to hide among.";
  return "More deposits give a payment more to hide among. It is not a guarantee: timing and amounts can still connect payments.";
}
