// The private payment on the live site with two real wallet extensions and
// throwaway Testnet accounts (run from live-browser-check.yml): both unlock
// and turn on private receiving, Varial adds funds, sends to xBull and moves
// some back to public. "Hide my address" stays on, so each private send and
// withdrawal must be submitted by a relay account: checked on Horizon.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { HORIZON, fund, newMnemonic, sep5Keypair } from "./accounts.mjs";

const dir = mkdtempSync(`${tmpdir()}/wallets-`);
const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const BASE = process.env.LIVE_BASE || "https://stealthbridge.vercel.app";
const accounts = {};
await Promise.all(["varial", "xbull"].map(async (w) => {
  const mnemonic = newMnemonic(), kp = sep5Keypair(mnemonic);
  console.log(`${w}: ${kp.publicKey()} funding ${(await fund(kp)).join(" ")}`);
  accounts[w] = { mnemonic, address: kp.publicKey() };
}));
writeFileSync(`${dir}/accounts.json`, JSON.stringify(accounts), { mode: 0o600 });
for (const w of ["varial", "xbull"]) console.log(execFileSync("node", [here("unpack.mjs"), w, `${dir}/${w}`], { encoding: "utf8" }).trim());

const run = (wallet, steps) => {
  console.log(`== ${wallet}: ${steps}`);
  const out = execFileSync("node", [here("wallet-e2e.mjs"), "--wallet", wallet, "--ext", `${dir}/${wallet}`, "--accounts", `${dir}/accounts.json`, "--base", BASE, "--steps", steps], { encoding: "utf8", timeout: 900_000, stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 24 });
  console.log(out);
  return JSON.parse(out.trim().split("\n").pop()).results;
};
run("xbull", "connect,unlock,register");
const results = run("varial", "connect,unlock,register,shield,send,withdraw");
run("xbull", "connect,unlock,scan");

const get = async (path) => { const r = await fetch(HORIZON + path); if (!r.ok) throw new Error(`Horizon ${r.status}`); return r.json(); };
const users = new Set(Object.values(accounts).map((a) => a.address));
for (const step of ["send", "withdraw"]) {
  const hash = results.find((r) => r.step === step).detail.split(" ")[0];
  const tx = await get(`/transactions/${hash}`);
  const [created] = (await get(`/accounts/${tx.source_account}/operations?order=asc&limit=1`))._embedded.records;
  const paidBy = (await get(`/accounts/${tx.source_account}/payments?order=desc&limit=200`))._embedded.records.map((o) => o.funder ?? o.from).filter(Boolean);
  const linked = [tx.source_account, tx.fee_account, created.funder, ...paidBy].some((a) => users.has(a));
  console.log(JSON.stringify({ step, hash, submittedBy: tx.source_account, feePaidBy: tx.fee_account, submitterCreatedBy: created.funder ?? null, linkedToUser: linked }));
  if (linked) throw new Error(`${step}: the submitting account is linked to a user`);
}
