/**
 * The Business workspace on the live site with two throwaway Testnet accounts:
 * create a workspace, invite by link, accept, change the role, remove, API key
 * created and revoked, webhook added and tested. Run on demand from
 * live-browser-check.yml. Keys live only in this process; screenshots are
 * taken after secrets are dismissed, with addresses masked.
 */
import { createHash } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { Keypair } from "@stellar/stellar-sdk";

const BASE = process.env.LIVE_BASE || "https://stealthbridge.vercel.app";
const OUT = process.env.LIVE_CHECK_DIR || "live-check";
/** A public echo service: it answers 200 and gets only the test event. */
const HOOK = "https://postman-echo.com/post";
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();

async function person() {
  const key = Keypair.random(), address = key.publicKey();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const headers = { origin: BASE };
  await page.goto(`${BASE}/login`);
  const c = await page.request.post(`${BASE}/api/auth/challenge`, { data: { address }, headers });
  if (!c.ok()) throw new Error(`challenge ${c.status()}`);
  const { message } = await c.json();
  const signature = Buffer.from(key.sign(createHash("sha256").update(`Stellar Signed Message:\n${message}`).digest())).toString("base64");
  const v = await page.request.post(`${BASE}/api/auth/verify`, { data: { address, signature }, headers });
  if (!v.ok()) throw new Error(`verify ${v.status()}`);
  return { address, page };
}
let n = 0;
async function step(name, page, go) {
  try {
    await go();
    await page.screenshot({ path: `${OUT}/business-${String(++n).padStart(2, "0")}-${name.replace(/\W+/g, "-")}.png`, mask: [page.locator(".sb-mono"), page.getByText(/G[A-Z2-7]{3,}…/)] });
    console.log(`ok   ${new Date().toISOString()} ${name}`);
  } catch (e) { console.log(`FAIL ${name}: ${e.message.split("\n")[0].replace(/G[A-Z2-7]{55}/g, "G…")}`); throw e; }
}
const T = { timeout: 30_000 };
try {
  const owner = await person(), mate = await person(), p = owner.page, q = mate.page;
  const name = `Live check ${new Date().toISOString().slice(0, 16).replace("T", " ").replace(":", ".")}`;
  let org = "", link = "";
  await step("create a workspace", p, async () => {
    await p.goto(`${BASE}/app/business/new`);
    await p.getByLabel("Business name").fill(name);
    await p.getByRole("button", { name: "Create business" }).click();
    await expect(p.getByRole("heading", { level: 1, name })).toBeVisible(T);
    org = new URL(p.url()).pathname;
  });
  await step("create an invitation link", p, async () => {
    await p.goto(`${BASE}${org}/team`);
    await p.getByRole("button", { name: "Create a link" }).click(T);
    link = (await p.getByText(/\/join#sbinv_/).first().innerText(T)).trim();
    await p.reload(); // the link is shown once; don't photograph it
    await expect(p.getByRole("list", { name: "Invitations" })).toBeVisible(T);
  });
  await step("accept the invitation", q, async () => {
    await q.goto(new URL(link, BASE).href);
    await q.getByRole("button", { name: "Accept invitation" }).click(T);
    await expect(q.getByText(/You joined .* as a viewer/)).toBeVisible(T);
  });
  await step("change the teammate's role", p, async () => {
    await p.goto(`${BASE}${org}/team`);
    await p.getByRole("combobox", { name: /^Role for/ }).selectOption("approver", T);
    await expect(p.getByText(/is now approver/)).toBeVisible(T);
  });
  await step("the teammate sees the new role", q, async () => {
    await q.goto(`${BASE}${org}/approvals`);
    await expect(q.getByRole("heading", { level: 1, name: "Approvals" })).toBeVisible(T);
    await expect(q.getByText("Owners, admins and approvers can approve payouts.")).toHaveCount(0);
  });
  await step("remove the teammate", p, async () => {
    const members = p.getByRole("list", { name: "Team members" });
    await members.getByRole("button", { name: /^Remove G/ }).click(T);
    await members.getByRole("button", { name: "Remove", exact: true }).click(T);
    await expect(members.getByRole("listitem")).toHaveCount(1, T);
  });
  await step("the removed teammate has no access", q, async () => {
    await q.goto(`${BASE}${org}`);
    await expect(q.getByRole("heading", { name: "You're not a member of this business" })).toBeVisible(T);
  });
  const keys = p.getByRole("list", { name: "API keys" });
  await step("create an API key", p, async () => {
    await p.goto(`${BASE}${org}/developers`);
    await p.getByLabel("Key name").fill("Live check");
    await p.getByRole("button", { name: "Create key" }).click();
    await p.getByRole("button", { name: "I've saved it" }).click(T);
    await expect(keys.getByText("Live check")).toBeVisible(T);
  });
  await step("revoke the API key", p, async () => {
    await keys.getByRole("button", { name: "Revoke…" }).click(T);
    await keys.getByRole("button", { name: "Revoke", exact: true }).click(T);
    await expect(keys.getByText(/Revoked/)).toBeVisible(T);
  });
  const hooks = p.getByRole("list", { name: "Webhook endpoints" });
  await step("add a webhook", p, async () => {
    await p.getByLabel("Endpoint URL").fill(HOOK);
    await p.getByRole("button", { name: "Add endpoint" }).click();
    await p.getByRole("button", { name: "I've saved it" }).click(T);
    await expect(hooks.getByText(HOOK)).toBeVisible(T);
  });
  await step("send the test event", p, async () => {
    await hooks.getByRole("button", { name: "Send test event" }).click(T);
    await expect(p.getByText("Test event delivered (HTTP 200).")).toBeVisible(T);
  });
  await step("remove the webhook", p, async () => {
    await hooks.getByRole("button", { name: "Remove" }).click(T);
    await expect(p.getByText("Endpoint removed.")).toBeVisible(T);
  });
} finally { await browser.close(); }
