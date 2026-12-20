import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SiteShell } from "@/components/site/site-shell";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { CEREMONY_URL, LOCK_URL, STALE_MS, type Proof, type Run } from "@/lib/proof";

const when = (v: string | number) => new Date(v).toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";
const Out = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noreferrer" className="sb-link inline-flex items-center gap-1.5">{children} <ArrowUpRight size={14} aria-hidden /><span className="sb-sr-only">(opens in a new tab)</span></a>
);
function Fact({ id, title, tone, label, children }: { id: string; title: string; tone: BadgeTone; label: string; children: React.ReactNode }) {
  return (
    <li className="sb-panel grid content-start gap-3 !p-6" data-testid={`proof-${id}`}>
      <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="sb-h3 m-0 !text-[19px]">{title}</h3><Badge tone={tone}>{label}</Badge></div>
      <div className="grid gap-2 text-[15px] text-ink-2 [&>p]:m-0">{children}</div>
    </li>
  );
}
function state(run: Run | null, readAt: number): { tone: BadgeTone; label: string } {
  if (!run) return { tone: "neutral", label: "Unknown" };
  if (!run.ok) return { tone: "failed", label: "Failed" };
  return readAt - Date.parse(run.at) > STALE_MS ? { tone: "public", label: "Old result" } : { tone: "private", label: "Passed" };
}
const unread = "We couldn't read this record right now. Open the source to check it yourself.";

/** Public facts about what runs on Testnet, each with its source and date. */
export function ProofPage({ proof }: { proof: Proof }) {
  const { lock, ceremony, lockCheck, browserCheck, readAt } = proof;
  return (
    <SiteShell current="proof">
      <div className="sb-container grid gap-12 pb-24 pt-14 md:pt-20">
        <header className="grid gap-4">
          <span className="sb-kicker"><span className="sb-dot" aria-hidden /> Proof <span className="sb-kicker-rule" aria-hidden /></span>
          <h1 className="sb-display sb-display-page m-0">Check it yourself.</h1>
          <p className="sb-lead m-0">What runs on Stellar Testnet, whether it is the version we checked, and where each fact comes from. Read {when(readAt)}.</p>
        </header>

        <section aria-labelledby="checks" className="grid gap-5">
          <h2 id="checks" className="sb-h2 m-0">Latest checks</h2>
          <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
            <Fact id="lock" title="Contracts match the versions we checked" {...state(lockCheck, readAt)}>
              <p>Once a day, a public job downloads the code of every contract we rely on from Stellar Testnet and compares it with our record.</p>
              {lockCheck ? <p>Last run {when(lockCheck.at)}. <Out href={lockCheck.url}>See the run</Out></p> : <p>{unread}</p>}
            </Fact>
            <Fact id="browser" title="The live site works in a real browser" {...state(browserCheck, readAt)}>
              <p>A public job opens this site in a real browser, reads its status, and loads the files and payment history that private payments need. It doesn&apos;t send a payment.</p>
              {browserCheck ? <p>Last run {when(browserCheck.at)}. <Out href={browserCheck.url}>See the run</Out></p> : <p>{unread}</p>}
            </Fact>
            <Fact id="payments" title="Automatic test payments" tone="neutral" label="Not running yet">
              <p>We don&apos;t run regular automatic payments on Testnet yet, so there are none to list here.</p>
            </Fact>
            <Fact id="setup" title="The setup behind the proofs" tone={ceremony ? "public" : "neutral"} label={!ceremony ? "Unknown" : ceremony.keysVerified && ceremony.contributionsVerified ? "Checked" : "Partly checked"}>
              {ceremony ? <>
                <p>The proof system needs a one-time setup. Nethermind ran it with a small group; if everyone in it had colluded, they could create false proofs.</p>
                <p>{ceremony.keysVerified ? "We checked that the keys on Testnet are the ones that setup published." : "We haven't confirmed that the keys on Testnet are the ones that setup published."} {ceremony.contributionsVerified ? "We also checked each person's contribution." : "We haven't checked each person's contribution."} Recorded {ceremony.checkedAt}.</p>
              </> : <p>{unread}</p>}
              <p><Out href={CEREMONY_URL}>See the record</Out></p>
            </Fact>
          </ul>
        </section>

        <section aria-labelledby="contracts" className="grid gap-5">
          <div className="grid gap-2">
            <h2 id="contracts" className="sb-h2 m-0">What is on Stellar Testnet</h2>
            <p className="m-0 text-ink-2">{lock ? `${lock.contracts.length} contracts, recorded ${lock.recordedAt}. The shared private payment contracts are built and run by Nethermind. StealthBridge runs the USDC pool, with the same code.` : unread}</p>
            <p className="m-0"><Out href={LOCK_URL}>See the full record</Out></p>
          </div>
          {lock ? (
            <ul className="m-0 grid list-none gap-3 p-0" data-testid="proof-contracts">
              {lock.contracts.map((c) => (
                <li key={c.id} className="sb-panel !p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3"><strong>{c.name}</strong><span className="text-[14px] text-ink-2">Run by {c.operator}</span></div>
                  <details className="mt-2 text-[14px] text-ink-2">
                    <summary className="min-h-11 cursor-pointer py-3">Details<span className="sb-sr-only"> of {c.name}</span></summary>
                    <dl className="sb-details !mt-0">
                      <dt>Contract</dt><dd><code className="sb-mono sb-break">{c.id}</code></dd>
                      <dt>Code SHA-256</dt><dd><code className="sb-mono sb-break">{c.hash}</code></dd>
                    </dl>
                    <p><Out href={`https://stellar.expert/explorer/testnet/contract/${c.id}`}>View on stellar.expert</Out></p>
                  </details>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <section aria-labelledby="limits" className="sb-panel grid gap-3">
          <h2 id="limits" className="sb-h3 m-0">What this doesn&apos;t prove</h2>
          <ul className="m-0 grid gap-2 pl-5 text-[15px] text-ink-2">
            <li>The private pool has not been audited. Matching code means it is the version we checked, not that it is free of mistakes.</li>
            <li>Everything here is Stellar Testnet with test assets. Real money is switched off.</li>
            <li>Adding funds and moving them back to a public balance are public. Only payments inside the pool hide who is paid and how much.</li>
          </ul>
          <p className="m-0 text-[15px]"><Link href="/privacy" className="sb-link">How privacy works</Link></p>
        </section>
      </div>
    </SiteShell>
  );
}
