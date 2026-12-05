"use client";
import { useState } from "react";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { validAmountInput } from "@/lib/amount-input";
import { AmountInput } from "@/components/ui/amount-input";
import { AssetSelect } from "@/components/ui/asset-select";
import type { PrivateAsset } from "@/lib/private-payments";
import { Receipt } from "@/components/ui/receipt";
import { Stepper } from "@/components/ui/stepper";
import { RailNotice } from "@/components/app/rail-notice";
import { shortAddress } from "@/components/app-shell";

/** Add funds privately (shield): the deposit itself is public; everything after it is private. */
export function ShieldFlow({ address }: { address: string }) {
  const [step, setStep] = useState(0);
  const [amount, setAmount] = useState("");
  const [asset, setAsset] = useState<PrivateAsset>("EURC");
  const [touched, setTouched] = useState(false);
  const error = !amount ? "Enter an amount." : !validAmountInput(amount) ? "Use a positive amount with up to 7 decimals." : "";
  return (
    <section className="sb-panel grid gap-7 md:!p-8" aria-labelledby="shield-step">
      <Stepper steps={["Amount", "Review"]} current={step} />
      <div key={step} className="sb-step-in">
      {step === 0 ? (
        <form className="grid gap-6" noValidate onSubmit={(e) => { e.preventDefault(); setTouched(true); if (!error) { setTouched(false); setStep(1); } }}>
          <AssetSelect value={asset} onChange={setAsset} />
          <div className="sb-field">
            <label id="shield-step" htmlFor="shield-amount" className="sb-label">How much test {asset} do you want to make private?</label>
            <AmountInput id="shield-amount" value={amount} onChange={setAmount} asset={asset} invalid={touched && !!error} describedBy="shield-hint" />
            <p id="shield-hint" className={touched && error ? "sb-field-error" : "sb-field-hint"}>{touched && error ? error : `From your public ${asset} balance into the shielded pool.`}</p>
          </div>
          <div className="flex justify-end"><button type="submit" className="sb-btn sb-btn-primary">Continue <ArrowRight size={16} aria-hidden /></button></div>
        </form>
      ) : (
        <div className="grid gap-5">
          <h2 id="shield-step" className="sb-h3">Review</h2>
          <Receipt rows={[
            { label: "From your address", value: <span className="sb-mono">{shortAddress(address)}</span>, visibility: "public" },
            { label: "Amount added", value: `${amount} ${asset}`, visibility: "public" },
          ]} />
          <p className="text-[14px] text-ink-2">Adding funds is a public Stellar transaction. Once inside the pool, who you pay and how much stay hidden.</p>
          <RailNotice action="Adding funds privately" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" className="sb-btn sb-btn-ghost" onClick={() => setStep(0)}><ArrowLeft size={16} aria-hidden /> Back</button>
            <button type="button" className="sb-btn sb-btn-primary" disabled><ShieldCheck size={16} aria-hidden /> Approve in your wallet</button>
          </div>
        </div>
      )}
      </div>
    </section>
  );
}
