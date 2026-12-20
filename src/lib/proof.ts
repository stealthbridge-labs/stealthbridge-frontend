/**
 * What the Proof page shows, read on the server from public records at request
 * time (kept for 10 minutes): the contracts repo's privacy lock and ceremony
 * result, and the GitHub runs that check them. A source that can't be read, or
 * doesn't have the expected shape, is null and shown as Unknown.
 */
const CONTRACTS = "stealthbridge-labs/stealthbridge-contracts";
const raw = (path: string) => `https://raw.githubusercontent.com/${CONTRACTS}/main/integrations/${path}`;
export const LOCK_URL = raw("privacy-dependency-lock.v2.json");
export const CEREMONY_URL = raw("ceremony-status.v1.json");
/** The daily check runs once a day; a result older than two days is called old. */
export const STALE_MS = 48 * 3600_000;

const ROLE: Record<string, string> = {
  pool: "Private pool", "groth16-verifier": "Proof checker", "asp-membership": "Allowed deposits list", "asp-non-membership": "Blocked deposits list",
  "public-key-registry": "Private receiving directory", "public-key-registry-verifier": "Directory proof checker",
};
export type ProofContract = { name: string; id: string; hash: string; operator: "Nethermind" | "StealthBridge" };
export type Lock = { recordedAt: string; mainnetBlocked: boolean; unaudited: boolean; contracts: ProofContract[] };
export type Ceremony = { checkedAt: string; keysVerified: boolean; contributionsVerified: boolean };
export type Run = { ok: boolean; at: string; url: string };
export type Proof = { readAt: number; lock: Lock | null; ceremony: Ceremony | null; lockCheck: Run | null; browserCheck: Run | null };

type J = Record<string, unknown>;
const obj = (v: unknown): J => (v && typeof v === "object" && !Array.isArray(v) ? (v as J) : {});
const str = (v: unknown) => (typeof v === "string" ? v : "");
const day = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(str(v)) ? str(v) : null);

function contract(v: unknown, operator: ProofContract["operator"]): ProofContract | null {
  const c = obj(v);
  const role = ROLE[str(c.role)];
  if (!role || !/^C[A-Z2-7]{55}$/.test(str(c.id)) || !/^[0-9a-f]{64}$/.test(str(c.wasmSha256))) return null;
  const asset = str(c.asset).split(":")[0]?.replace("native", "XLM");
  const variant = str(c.gvk) && c.gvk !== "off" ? `, ${str(c.gvk) === "traceable" ? "traceable" : "view-only"} variant (not used by StealthBridge)` : str(c.key) && c.key !== "B" ? " for a variant StealthBridge doesn't use" : "";
  return { name: `${role}${asset ? ` for ${asset}` : ""}${variant}`, id: str(c.id), hash: str(c.wasmSha256), operator };
}
export function parseLock(body: unknown): Lock | null {
  const rail = obj(obj(obj(body).rails)["personal-shielded-pool"]);
  const theirs = obj(rail.testnetDeployment).contracts, ours = obj(rail.stealthbridgePools).contracts;
  const recordedAt = day(obj(body).recordedAt);
  if (!recordedAt || !Array.isArray(theirs) || !Array.isArray(ours)) return null;
  const contracts = [...theirs.map((c) => contract(c, "Nethermind")), ...ours.map((c) => contract(c, "StealthBridge"))];
  // One unreadable entry makes the list incomplete: show none rather than part of it.
  if (!contracts.length || contracts.some((c) => !c)) return null;
  return { recordedAt, mainnetBlocked: obj(rail.release).mainnet === "NO_GO", unaudited: obj(rail.audit).status === "unaudited", contracts: contracts as ProofContract[] };
}
export function parseCeremony(body: unknown): Ceremony | null {
  const c = obj(body), checkedAt = day(c.checkedAt);
  return checkedAt ? { checkedAt, keysVerified: obj(c.deployedKeys).status === "verified", contributionsVerified: obj(c.transcript).status === "verified" } : null;
}
export function parseRun(body: unknown, repo: string): Run | null {
  const runs = obj(body).workflow_runs;
  // Cancelled or unfinished runs say nothing either way.
  const run = Array.isArray(runs) ? runs.map(obj).find((r) => r.conclusion === "success" || r.conclusion === "failure") : undefined;
  if (!run || !Number.isSafeInteger(run.id) || Number.isNaN(Date.parse(str(run.updated_at)))) return null;
  return { ok: run.conclusion === "success", at: str(run.updated_at), url: `https://github.com/${repo}/actions/runs/${run.id}` };
}

async function json(url: string, fetchFn: typeof fetch): Promise<unknown> {
  try {
    const res = await fetchFn(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(6000), next: { revalidate: 600 } } as RequestInit);
    return res.ok ? await res.json() : null;
  } catch { return null; }
}
const FRONTEND = "stealthbridge-labs/stealthbridge-frontend";
/** Scheduled runs only: ones started by hand may test something else. */
const runs = (repo: string, file: string) => `https://api.github.com/repos/${repo}/actions/workflows/${file}/runs?branch=main&event=schedule&status=completed&per_page=5`;
export async function readProof(fetchFn: typeof fetch = fetch, now = Date.now()): Promise<Proof> {
  const [lock, ceremony, daily, browser] = await Promise.all([
    json(LOCK_URL, fetchFn), json(CEREMONY_URL, fetchFn), json(runs(CONTRACTS, "testnet-daily.yml"), fetchFn), json(runs(FRONTEND, "live-browser-check.yml"), fetchFn),
  ]);
  return { readAt: now, lock: parseLock(lock), ceremony: parseCeremony(ceremony), lockCheck: parseRun(daily, CONTRACTS), browserCheck: parseRun(browser, FRONTEND) };
}
