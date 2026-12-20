import {test} from "node:test";
import assert from "node:assert/strict";
import {parsePoolSizes,poolNote,POOL_IDS,SMALL_POOL_DEPOSITS} from "../src/lib/pool-sizes.ts";
import {parts,reportText,scrub} from "../src/lib/problem-report.ts";
import {parseLock,parseRun,readProof} from "../src/lib/proof.ts";
import {DOCS} from "../src/lib/docs.ts";

test("pool sizes: a missing or incomplete count is unknown, and a small pool says so",()=>{
 const read=parsePoolSizes({asOf:"2026-12-20T12:00:00.000Z",pools:[{contractId:POOL_IDS.EURC,deposits:3,complete:true},{contractId:POOL_IDS.USDC,deposits:9,complete:false}]});
 assert.deepEqual(read.deposits,{EURC:3,USDC:null,XLM:null});
 assert.equal(parsePoolSizes({pools:[]}),null);
 assert.match(poolNote(SMALL_POOL_DEPOSITS-1),/privacy is weaker/);
 assert.doesNotMatch(poolNote(SMALL_POOL_DEPOSITS),/weaker/);
 assert.match(poolNote(null),/couldn't read/);
});

test("problem reports lose addresses, keys, hashes and amounts before they are sent",()=>{
 const G="GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO",S="S"+"A".repeat(55);
 const out=reportText({step:"Sending",errorCode:"NETWORK",contact:"tester@example.org",text:`I sent 20 EURC and 12.50 to ${G} (GB3Q…ZTVO) key ${S} sbz1:ab12:cd34 hash ${"ab".repeat(32)} at https://x.test/p?k=secret`});
 for(const bad of [G,S,"GB3Q","20 EURC","12.50","sbz1","abab","secret"])assert.ok(!out.includes(bad),bad+" in "+out);
 assert.match(out,/^Step: Sending\. Error code: NETWORK\. Contact: tester@example\.org\. I sent/);
 const long=parts(scrub("The page stopped. ".repeat(40)));
 assert.ok(long.length>1&&long.every(p=>p.length<=300));
});

const run=(conclusion)=>({workflow_runs:[{id:1,conclusion:"cancelled",updated_at:"2026-12-20T12:00:00Z"},{id:2,conclusion,updated_at:"2026-12-19T12:00:00Z"}]});
const contract={role:"pool",asset:"native",gvk:"off",id:POOL_IDS.XLM,wasmSha256:"ab".repeat(32)};
const lock=(c)=>({recordedAt:"2026-12-01",rails:{"personal-shielded-pool":{release:{mainnet:"NO_GO"},audit:{status:"unaudited"},testnetDeployment:{contracts:[c]},stealthbridgePools:{contracts:[]}}}});
test("proof: reads real shapes, and anything unreadable is unknown rather than partial",async()=>{
 assert.equal(parseLock(lock(contract)).contracts[0].name,"Private pool for XLM");
 assert.equal(parseLock(lock({...contract,wasmSha256:"?"})),null);
 assert.deepEqual(parseRun(run("failure"),"o/r"),{ok:false,at:"2026-12-19T12:00:00Z",url:"https://github.com/o/r/actions/runs/2"});
 const none=await readProof(async()=>{throw new Error("offline")},5);
 assert.deepEqual(none,{readAt:5,lock:null,ceremony:null,lockCheck:null,browserCheck:null});
});

test("docs: every page has sections and its own address",()=>{
 assert.equal(new Set(DOCS.map(d=>d.slug)).size,5);
 for(const d of DOCS)assert.ok(d.sections.length>=4&&d.description.length>40,d.slug);
});
