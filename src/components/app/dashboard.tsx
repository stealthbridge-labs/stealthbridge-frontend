"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowDownLeft, ExternalLink, EyeOff, Plus, Receipt as ReceiptIcon, RefreshCw, Send, Wallet } from "lucide-react";
import { formatAmount, readPublicAccount, type PublicAccount } from "@/lib/horizon";
import { sortBalances } from "@/lib/assets";
import { PRIVATE_PAYMENTS_WIRED } from "@/lib/private-payments";
import { Badge } from "@/components/ui/badge";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { PageHeader } from "@/components/app/page-header";

type Load = { status: "loading" } | { status: "error"; timedOut: boolean } | { status: "ready"; account: PublicAccount };

/**
 * Balance: public and private side by side on desktop, stacked on mobile,
 * recent activity underneath. The public side is read from Stellar Testnet
 * with a timeout; the private side comes from the shielded pool once the
 * SDK's private module is wired. Nothing is invented.
 */
export function Dashboard({ address }: { address: string }) {
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [revision, setRevision] = useState(0);
  const retry = useCallback(() => { setLoad({ status: "loading" }); setRevision((n) => n + 1); }, []);
  useEffect(() => {
    const ctl = new AbortController();
    readPublicAccount(address, ctl.signal)
      .then((account) => { if (!ctl.signal.aborted) setLoad({ status: "ready", account }); })
      .catch((e: unknown) => { if (!ctl.signal.aborted) setLoad({ status: "error", timedOut: e instanceof DOMException && e.name === "TimeoutError" }); });
    return () => ctl.abort();
  }, [address, revision]);

  return (
    <div className="sb-page">
      <PageHeader title="Balance" description="What you hold privately in the shielded pool, and publicly on Stellar." />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="sb-panel grid content-start gap-6 md:!p-8" aria-labelledby="private-title">
          <div className="sb-card-row">
            <h2 id="private-title" className="sb-section-title flex items-center gap-2"><EyeOff size={18} className="text-mint" aria-hidden /> Private balance</h2>
            <Badge tone="private">Only you can see it</Badge>
          </div>
          <EmptyState compact icon={<EyeOff size={20} aria-hidden />} title="No private funds yet"
            action={<Link href="/app/shield" className="sb-btn sb-btn-primary"><Plus size={16} aria-hidden /> Add funds privately</Link>}>
            {PRIVATE_PAYMENTS_WIRED ? "Move test EURC or USDC into the shielded pool to send it privately." : "Move test EURC or USDC into the shielded pool to send it privately. Adding funds opens on Stellar Testnet soon."} Adding funds is public; what you do inside the pool is not.
          </EmptyState>
        </section>

        <section className="sb-panel grid content-start gap-5 md:!p-8" aria-labelledby="public-title" aria-busy={load.status === "loading"}>
          <div className="sb-card-row">
            <h2 id="public-title" className="sb-section-title flex items-center gap-2"><Wallet size={18} className="text-public" aria-hidden /> Public balance</h2>
            <Badge tone="public">Visible on Stellar</Badge>
          </div>
          {load.status === "loading" ? (
            <ul className="m-0 grid list-none gap-2 p-0" role="status" aria-label="Loading your public balance" data-testid="balance-skeleton">
              {[0, 1].map((i) => (
                <li key={i} className="flex items-baseline justify-between gap-4 border-b border-line py-3 last:border-0" aria-hidden>
                  <Skeleton h={20} w={48} /><Skeleton h={40} w={130} />
                </li>
              ))}
            </ul>
          ) : load.status === "error" ? (
            <ErrorState title="We couldn't read your balance from Stellar." onRetry={retry}>
              {load.timedOut ? "Stellar Testnet didn't answer in time." : "Stellar Testnet may be busy."} Nothing was changed.
            </ErrorState>
          ) : load.account.status === "not-found" ? (
            <EmptyState compact icon={<Wallet size={20} aria-hidden />} title="This account isn't on Testnet yet"
              action={<div className="flex flex-wrap justify-center gap-3">
                <a className="sb-btn sb-btn-secondary" href={`https://friendbot.stellar.org/?addr=${address}`} target="_blank" rel="noreferrer">Fund it with Friendbot <ExternalLink size={15} aria-hidden /></a>
                <button type="button" className="sb-btn sb-btn-ghost" onClick={retry}><RefreshCw size={15} aria-hidden /> Check again</button>
              </div>}>
              Stellar accounts exist once they hold some XLM. Friendbot sends free test XLM; then check again.
            </EmptyState>
          ) : (
            <ul className="m-0 grid list-none gap-2 p-0">
              {sortBalances(load.account.balances).map((b) => (
                <li key={`${b.code}:${b.issuer ?? ""}`} className="flex items-baseline justify-between gap-4 border-b border-line py-3 last:border-0">
                  <span className="text-ink-2">{b.code}</span>
                  <span className="sb-amount sb-amount-lg">{formatAmount(b.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/app/send" className="sb-btn sb-btn-secondary"><Send size={16} aria-hidden /> Send privately</Link>
        <Link href="/app/receive" className="sb-btn sb-btn-secondary"><ArrowDownLeft size={16} aria-hidden /> Receive</Link>
      </div>

      <section className="sb-panel sb-card-flush" aria-labelledby="recent-title">
        <div className="sb-card-head">
          <h2 id="recent-title" className="sb-section-title">Recent activity</h2>
          <Link href="/app/activity" className="sb-link">All activity</Link>
        </div>
        <EmptyState compact icon={<ReceiptIcon size={20} aria-hidden />} title="No payments yet">
          Private payments appear here once Stellar confirms them, never before.
        </EmptyState>
      </section>
    </div>
  );
}
