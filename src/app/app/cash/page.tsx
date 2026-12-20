import type { Metadata } from "next";
import { requireWalletIdentity } from "@/lib/auth-server";
import { PageHeader } from "@/components/app/page-header";
import { CashFlow } from "@/components/app/cash-flow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Cash in and out", robots: { index: false, follow: false } };

export default async function Cash() {
  const identity = await requireWalletIdentity();
  return (
    <div className="sb-page max-w-[720px]">
      <PageHeader title="Cash in and out" description="Turn test USDC into local money, or local money into test USDC, through a partner. A rehearsal on Stellar Testnet: no real money moves." />
      <CashFlow key={identity.address} address={identity.address} />
    </div>
  );
}
