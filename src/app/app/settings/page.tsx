import type { Metadata } from "next";
import { requireWalletIdentity } from "@/lib/auth-server";
import { ReportProblem } from "@/components/report-problem";
import { Section } from "@/components/settings/section";
import { Account } from "@/components/settings/account";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Account settings", robots: { index: false, follow: false } };
export default async function SettingsPage() {
  const account = await requireWalletIdentity();
  return (
    <>
      <Account address={account.address} />
      <Section id="report" title="Report a problem"><ReportProblem /></Section>
    </>
  );
}
