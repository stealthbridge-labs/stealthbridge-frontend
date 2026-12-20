// Downloads a wallet extension from the Chrome Web Store and unpacks it:
//   node scripts/wallets/unpack.mjs varial|xbull <new folder>
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const IDS = { varial: "bcacfldlkkdogcmkkibnjlakofdplcbk", xbull: "omajpeaffjgmlpmhbfdjepdejoemifpe" };
const [wallet, dir] = process.argv.slice(2);
if (!IDS[wallet] || !dir) throw new Error("usage: unpack.mjs varial|xbull <new folder>");
const res = await fetch(`https://clients2.google.com/service/update2/crx?response=redirect&prodversion=146.0&acceptformat=crx2,crx3&x=id%3D${IDS[wallet]}%26uc`);
const crx = Buffer.from(await res.arrayBuffer());
if (!res.ok || crx.toString("latin1", 0, 4) !== "Cr24") throw new Error(`no extension (${res.status})`);
mkdirSync(dir); // fails if it exists
writeFileSync(`${dir}.zip`, crx.subarray(12 + crx.readUInt32LE(8)));
execFileSync("unzip", ["-q", `${dir}.zip`, "-d", dir]);
const { version } = JSON.parse(readFileSync(`${dir}/manifest.json`, "utf8"));
console.log(`${wallet} ${version}`);
