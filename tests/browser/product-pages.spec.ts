import {expect,test} from "@playwright/test";
const API="https://stealthbridge-backend.vercel.app";
const cors={"access-control-allow-origin":"*","access-control-allow-headers":"content-type"};
const noOverflow=(page:import("@playwright/test").Page)=>page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);

test("docs and proof pages render on a phone without sideways scrolling",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 for(const path of ["/docs","/docs/getting-started","/docs/privacy","/docs/recovery","/docs/business","/docs/developers","/proof"]){
  expect((await page.goto(path))?.status(),path).toBe(200);
  await expect(page.getByRole("heading",{level:1}),path).toHaveCount(1);
  expect(await noOverflow(page),path).toBeLessThanOrEqual(0);
 }
 await expect(page.getByTestId("proof-payments")).toContainText("Not running yet");
 expect((await page.goto("/docs/nothing"))?.status()).toBe(404);
});

test("Privacy shows real pool counts, and Unknown when one can't be read",async({page})=>{
 await page.route(`${API}/v1/history/pools`,r=>r.fulfill({json:{asOf:"2026-12-20T12:00:00.000Z",pools:[{contractId:"CC3ON5MXB3BC6GIOUG55XKGZWOI6J7D62FROSO7ELUNPP6R2AQMJHLXZ",deposits:250,complete:true},{contractId:"CAUNYGM7IKHPSSORJ2Z5WJMN27PWDTCXVLOWJIS4PVS7UXX3CF27O2QC",deposits:4,complete:true}]},headers:cors}));
 await page.goto("/privacy");
 await expect(page.getByTestId("pool-EURC")).toContainText("250 deposits");
 await expect(page.getByTestId("pool-USDC")).toContainText("privacy is weaker");
 await expect(page.getByTestId("pool-XLM")).toContainText("Unknown");
});

test("a problem report shows and sends only scrubbed text, then a code",async({page})=>{
 const bodies:string[]=[];
 await page.route(`${API}/v1/client-errors`,r=>{if(r.request().method()==="POST")bodies.push(r.request().postData()??"");return r.fulfill({status:204,headers:cors});});
 await page.goto("/status");
 await page.getByRole("button",{name:"Report a problem"}).click();
 await page.getByRole("button",{name:"Send report"}).click();
 await expect(page.getByText("Choose the step.")).toBeVisible();
 await page.getByLabel("Which step?").selectOption("Sending");
 const G="GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO";
 await page.getByLabel("What happened?").fill(`I sent 20 EURC to ${G} and it stopped.`);
 await expect(page.getByTestId("report-preview")).toHaveText("Step: Sending. I sent [amount] to [key] and it stopped.");
 await page.getByRole("button",{name:"Send report"}).click();
 await expect(page.getByText(/Its code is/)).toBeVisible();
 expect(bodies).toHaveLength(1);
 expect(bodies[0]).not.toContain(G);
 expect(JSON.parse(bodies[0]!).code).toMatch(/^USER_REPORT\.[A-Z]{8}\.A$/);
});
