import {expect,test,type Page} from "@playwright/test";
import {signIn} from "./instruction-auth-helper";

/** A stand-in for the SDK's anchor client (local test server only). The real one is tested in the SDK and ran against Stellar's test anchor. */
const ID="anchor-tx-1",USDC="GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
async function withAnchor(page:Page,opts:{down?:boolean;publicUsdc?:string}={}){
 const reports:{status:string}[]=[];
 const items:Record<string,unknown>[]=[];
 await page.route("**/api/account/anchor-transfers",(r)=>{
  if(r.request().method()==="PUT"){const b=r.request().postDataJSON();reports.push(b);items.splice(0,items.length,{...b,organization_id:null,created_at_unix:1797770000,updated_at_unix:1797770000});}
  return r.fulfill({json:{schema_version:1,source:"reported_by_app",items}});
 });
 await page.route("https://horizon-testnet.stellar.org/accounts/*",(r)=>r.fulfill({json:{balances:[{asset_type:"credit_alphanum4",asset_code:"USDC",asset_issuer:USDC,balance:opts.publicUsdc??"10.0000000"}]},headers:{"access-control-allow-origin":"*"}}));
 await page.addInitScript(({down,ID})=>{
  const w=window as unknown as Record<string,unknown>&{__anchor:{status:string;paid:string[];asked:number}};
  w.__anchor={status:"started",paid:[],asked:0};
  const limits={enabled:true,min:"1",max:"10"};
  const record=(kind:string)=>({anchorDomain:"testanchor.stellar.org",anchorTransactionId:ID,kind,status:w.__anchor.status});
  w.__stealthbridgeAnchorClient={
   async assets(){if(down)throw Object.assign(new Error("Stellar test anchor didn't answer."),{code:"ANCHOR_UNAVAILABLE"});return [{code:"USDC",issuer:"GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",deposit:limits,withdrawal:limits}];},
   async start(kind:string){return {url:"https://testanchor.stellar.org/sep24/page",transfer:record(kind)};},
   async transfer(_id:string,kind:string){w.__anchor.asked++;return {record:record(kind),anchorStatus:"x",payment:kind==="withdrawal"&&w.__anchor.status==="needs_action"?{to:"G",amount:"5",memo:null}:null,moreInfoUrl:null,message:null,stellarTransactionId:null};},
   async pay(_id:string,_a:unknown,amount:string){w.__anchor.paid.push(amount);w.__anchor.status="completed";return {txHash:"ab".repeat(32)};},
  };
 },{down:!!opts.down,ID});
 return reports;
}
const setStatus=(page:Page,s:string)=>page.evaluate((s)=>{(window as unknown as {__anchor:{status:string}}).__anchor.status=s;},s);

test("cash out: what is public comes first, then the partner's page, then one payment, then the partner's own status",async({page})=>{
 const reports=await withAnchor(page);
 await signIn(page);
 await page.goto("/app/cash");
 await expect(page.getByTestId("cash-disclosure")).toContainText("The partner sees who you are");
 await page.getByLabel("How much USDC?").fill("50");
 await page.getByRole("button",{name:"Start cash out"}).click();
 await expect(page.getByText("The largest amount is 10 USDC.")).toBeVisible();
 await page.getByLabel("How much USDC?").fill("5");
 await page.getByRole("button",{name:"Start cash out"}).click();
 await expect(page.getByRole("link",{name:/Continue at the partner/})).toHaveAttribute("href","https://testanchor.stellar.org/sep24/page");
 await expect(page.getByTestId("cash-pay")).toHaveCount(0);
 // The partner is asked every few seconds, not in a loop.
 expect(await page.evaluate(()=>(window as unknown as {__anchor:{asked:number}}).__anchor.asked)).toBeLessThanOrEqual(3);
 await setStatus(page,"needs_action");
 await page.getByRole("button",{name:"Pay 5 USDC"}).click();
 await expect(page.getByText("Your payment to the partner is confirmed on Stellar Testnet.")).toBeVisible();
 await expect(page.getByText("The partner says your payout is done.")).toBeVisible();
 expect(await page.evaluate(()=>(window as unknown as {__anchor:{paid:string[]}}).__anchor.paid)).toEqual(["5"]);
 await expect.poll(()=>reports.map(r=>r.status)).toEqual(["started","needs_action","completed"]);
 expect(Object.keys(reports[0]!).sort()).toEqual(["anchor_domain","anchor_transaction_id","id","kind","status"]);
 await page.getByRole("button",{name:"Back to cash in and out"}).click();
 await expect(page.getByRole("list",{name:"Transfers"}).getByText("Completed")).toBeVisible();
});

test("cash out with too little public USDC asks for the missing amount from the private balance first",async({page})=>{
 await withAnchor(page,{publicUsdc:"1.5000000"});
 await signIn(page);
 await page.goto("/app/cash");
 await page.getByLabel("How much USDC?").fill("5");
 await page.getByRole("button",{name:"Start cash out"}).click();
 await expect(page.getByRole("link",{name:/Continue at the partner/})).toBeVisible();
 await setStatus(page,"needs_action");
 await expect(page.getByTestId("cash-move")).toContainText("Move 3.5 USDC to your public balance");
 await expect(page.getByTestId("cash-move")).toContainText("This move is public");
 await expect(page.getByTestId("cash-pay")).toHaveCount(0);
});

test("cash in follows the partner, and an unavailable partner is said plainly; both fit a phone",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await withAnchor(page);
 await signIn(page);
 await page.goto("/app/cash");
 await page.getByRole("button",{name:"Cash in",exact:true}).click();
 await page.getByLabel("How much USDC?").fill("5");
 await page.getByRole("button",{name:"Start cash in"}).click();
 await setStatus(page,"completed");
 await expect(page.getByText("The partner says it sent the USDC to your Stellar account.")).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
 await withAnchor(page,{down:true});
 await page.reload();
 await expect(page.getByText("Cash in and cash out aren't available right now.")).toBeVisible();
 await expect(page.getByRole("button",{name:"Try again"})).toBeVisible();
});
