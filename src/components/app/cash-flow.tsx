"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, ExternalLink, Loader2 } from "lucide-react";
import type { AnchorClient, AnchorTransfer, AnchorTransferKind, AnchorTransferRecord } from "@stealthbridge/sdk/anchor";
import { AmountInput } from "@/components/ui/amount-input";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Form } from "@/components/ui/form";
import { Receipt } from "@/components/ui/receipt";
import { ErrorState, LoadingPanel } from "@/components/ui/states";
import { HideSenderToggle, useHideSender } from "@/components/app/hide-sender";
import { ConfirmedReceipt, OperationError, OperationProgress, UnlockPrivate, useOperation, usePrivatePayments } from "@/components/app/private-provider";
import { validAmountInput } from "@/lib/amount-input";
import { CASH_ASSET, PARTNER_NAME, cashClient, fromUnits, savedTransfers, saveTransfer, units, type SavedTransfer } from "@/lib/cash";
import { reportClientError } from "@/lib/error-report";
import { readPublicAccount } from "@/lib/horizon";
import { privateErrorMessage } from "@/lib/private-payments";

const POLL_MS = 5000;
const STATUS: Record<AnchorTransferRecord["status"], { label: string; tone: BadgeTone }> = {
  started: { label: "Not finished at the partner", tone: "pending" },
  needs_action: { label: "Waiting for you", tone: "pending" },
  processing: { label: "The partner is working on it", tone: "pending" },
  completed: { label: "Completed", tone: "private" },
  failed: { label: "Stopped by the partner", tone: "failed" },
};
const ended = (s: string) => s === "completed" || s === "failed";
type Limits = { min: string | null; max: string | null; enabled: boolean };
type Open = { id: string; record: AnchorTransferRecord; url: string | null; latest: AnchorTransfer | null };

/** The user's public USDC, or null when the account can't hold it yet. */
async function publicUsdc(address: string): Promise<string | null> {
  const account = await readPublicAccount(address);
  return account.status === "not-found" ? null : account.balances.find((b) => b.code === CASH_ASSET.code && b.issuer === CASH_ASSET.issuer)?.amount ?? null;
}

export function CashFlow({ address }: { address: string }) {
  const { mode } = usePrivatePayments();
  const [limits, setLimits] = useState<{ state: "loading" } | { state: "error"; message: string } | { state: "ready"; deposit: Limits; withdrawal: Limits }>({ state: "loading" });
  const [revision, setRevision] = useState(0);
  const [kind, setKind] = useState<AnchorTransferKind>("withdrawal");
  const [open, setOpen] = useState<Open | null>(null);
  const client = useRef<Promise<AnchorClient> | null>(null);
  const anchor = useCallback(() => {
    client.current ??= cashClient(address);
    client.current.catch(() => { client.current = null; });
    return client.current;
  }, [address]);
  const passkey = mode === "passkey";
  useEffect(() => {
    if (passkey) return;
    let live = true;
    anchor().then((c) => c.assets()).then((list) => {
      if (!live) return;
      const usdc = list.find((a) => a.code === CASH_ASSET.code && a.issuer === CASH_ASSET.issuer);
      setLimits(usdc ? { state: "ready", deposit: usdc.deposit, withdrawal: usdc.withdrawal } : { state: "error", message: "The partner doesn't handle test USDC right now." });
    }).catch((e: unknown) => { if (live) { reportClientError(e); setLimits({ state: "error", message: privateErrorMessage(e) }); } });
    return () => { live = false; };
  }, [anchor, passkey, revision]);

  if (passkey) return <section className="sb-panel md:!p-8"><p className="m-0 text-[15px] text-ink-2">Cash in and cash out don&apos;t work with a passkey account yet, because the partner can&apos;t recognise one. Move money to a Stellar wallet first, then sign in with that wallet.</p></section>;
  return (
    <div className="grid gap-6">
      <section className="sb-panel grid gap-3 md:!p-8" aria-labelledby="cash-who" data-testid="cash-disclosure">
        <h2 id="cash-who" className="sb-section-title">Before you start: this part isn&apos;t private</h2>
        <ul className="m-0 grid gap-2 pl-5 text-[15px] text-ink-2">
          <li><strong>The partner sees who you are</strong>, your account, the amount and your payout details. Partners have to check identity.</li>
          <li><strong>Anyone can see</strong> the payment between your account and the partner, with the amount. Moving money out of your private balance is public too.</li>
          <li>StealthBridge keeps the partner&apos;s name, its reference and a status. Not the amount or your details.</li>
        </ul>
      </section>
      {open ? <TransferView key={open.id} address={address} anchor={anchor} open={open} onClose={() => setOpen(null)} />
        : limits.state === "loading" ? <LoadingPanel label="Asking the partner what it offers" />
        : limits.state === "error" ? <ErrorState title="Cash in and cash out aren't available right now." onRetry={() => { setLimits({ state: "loading" }); setRevision((n) => n + 1); }}>{limits.message}</ErrorState>
        : <Start anchor={anchor} kind={kind} setKind={setKind} limits={limits[kind]} onOpen={setOpen} />}
      {open ? null : <Saved onOpen={(t) => setOpen({ id: t.id, url: null, latest: null, record: { anchorDomain: t.anchor_domain, anchorTransactionId: t.anchor_transaction_id, kind: t.kind, status: t.status } })} />}
    </div>
  );
}

function Start({ anchor, kind, setKind, limits, onOpen }: { anchor: () => Promise<AnchorClient>; kind: AnchorTransferKind; setKind: (k: AnchorTransferKind) => void; limits: Limits; onOpen: (o: Open) => void }) {
  const [amount, setAmount] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const out = kind === "withdrawal";
  const problem = !amount ? "Enter an amount." : !validAmountInput(amount) ? "Use a positive amount with up to 7 decimals."
    : limits.min && units(amount) < units(limits.min) ? `The smallest amount is ${limits.min} USDC.` : limits.max && units(amount) > units(limits.max) ? `The largest amount is ${limits.max} USDC.` : "";
  async function start() {
    setTouched(true);
    if (problem || busy) return;
    setBusy(true); setError("");
    try {
      const { url, transfer } = await (await anchor()).start(kind, CASH_ASSET, amount);
      onOpen({ id: crypto.randomUUID(), record: transfer, url, latest: null });
    } catch (e) { reportClientError(e); setError(privateErrorMessage(e)); setBusy(false); }
  }
  return (
    <section className="sb-panel grid gap-6 md:!p-8" aria-labelledby="cash-start">
      <h2 id="cash-start" className="sb-section-title">What do you want to do?</h2>
      <div className="flex flex-wrap gap-3" role="group" aria-labelledby="cash-start">
        {([["withdrawal", "Cash out", ArrowUpFromLine], ["deposit", "Cash in", ArrowDownToLine]] as const).map(([k, label, Icon]) => (
          <button key={k} type="button" className={`sb-btn ${kind === k ? "sb-btn-primary" : "sb-btn-secondary"}`} aria-pressed={kind === k} disabled={busy} onClick={() => { setKind(k); setError(""); setTouched(false); }}><Icon size={16} aria-hidden /> {label}</button>
        ))}
      </div>
      {limits.enabled ? (
        <Form className="grid gap-5" noValidate onSubmit={(e) => { e.preventDefault(); void start(); }}>
          <div className="sb-field">
            <label htmlFor="cash-amount" className="sb-label">How much USDC?</label>
            <AmountInput id="cash-amount" value={amount} onChange={setAmount} asset="USDC" invalid={touched && !!problem} describedBy="cash-hint" />
            <p id="cash-hint" className={touched && problem ? "sb-field-error" : "sb-field-hint"}>{touched && problem ? problem : `${limits.min && limits.max ? `Between ${limits.min} and ${limits.max} USDC. ` : ""}${out ? "Nothing leaves your balance in this step." : "It arrives in your public balance. Add it to your private balance afterwards."}`}</p>
          </div>
          <ol className="m-0 grid gap-1 pl-5 text-[15px] text-ink-2">
            {(out ? ["Your wallet signs in to the partner. This can't move money.", "You give your details on the partner's page.", "If needed, you move USDC from your private to your public balance.", "You pay the partner, and it pays you out."]
              : ["Your wallet signs in to the partner. This can't move money.", "You give your details and pay on the partner's page.", "The partner sends USDC to your Stellar account."]).map((s) => <li key={s}>{s}</li>)}
          </ol>
          {error ? <p className="sb-field-error m-0" role="alert">{error}</p> : null}
          <div><button type="submit" className="sb-btn sb-btn-primary" disabled={busy} aria-busy={busy}>{busy ? <><Loader2 size={16} className="animate-spin" aria-hidden /> Approve in your wallet…</> : out ? "Start cash out" : "Start cash in"}</button></div>
        </Form>
      ) : <p className="m-0 text-[15px] text-ink-2">The partner isn&apos;t offering this for test USDC right now.</p>}
    </section>
  );
}

function TransferView({ address, anchor, open, onClose }: { address: string; anchor: () => Promise<AnchorClient>; open: Open; onClose: () => void }) {
  const { status, data } = usePrivatePayments();
  const op = useOperation();
  const [hideSender, setHideSender] = useHideSender();
  const [record, setRecord] = useState(open.record);
  const [latest, setLatest] = useState(open.latest);
  // A transfer opened from the list waits for a click: asking the partner can open the wallet.
  const [watching, setWatching] = useState(open.url !== null);
  const [saved, setSaved] = useState(true);
  const [readError, setReadError] = useState("");
  const [usdc, setUsdc] = useState<string | null | undefined>(undefined);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [paid, setPaid] = useState<string | null>(null);
  const out = record.kind === "withdrawal";
  const done = ended(record.status);
  // Not `latest` itself: each answer would restart the polling below without its pause.
  const finished = done && latest !== null;

  useEffect(() => {
    if (finished || !watching) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const read = async () => {
      try {
        const t = await (await anchor()).transfer(open.record.anchorTransactionId, open.record.kind);
        if (!live) return;
        setLatest(t); setRecord(t.record); setReadError("");
        if (ended(t.record.status)) return;
      } catch (e) {
        if (!live) return;
        reportClientError(e); setReadError(privateErrorMessage(e));
        // Declined or refused: don't open the wallet again by itself.
        setWatching(false);
        return;
      }
      timer = setTimeout(() => void read(), POLL_MS);
    };
    void read();
    return () => { live = false; clearTimeout(timer); };
  }, [watching, anchor, open.record, finished]);

  // Our server's copy follows the partner's answer.
  useEffect(() => {
    let live = true;
    void saveTransfer(open.id, record).then((ok) => { if (live) setSaved(ok); });
    return () => { live = false; };
  }, [open.id, record.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const asked = out && record.status === "needs_action" ? latest?.payment ?? null : null;
  const askedAmount = asked?.amount ?? null;
  const moved = op.receipt?.txHash;
  useEffect(() => {
    if (!askedAmount) return;
    let live = true;
    publicUsdc(address).then((b) => { if (live) setUsdc(b); }, () => { if (live) setPayError("We couldn't read your public balance from Stellar. Try again in a moment."); });
    return () => { live = false; };
  }, [address, askedAmount, moved]);

  const short = askedAmount && usdc !== undefined ? units(askedAmount) - units(usdc ?? "0") : BigInt(0);
  const held = data.balances?.private.find((b) => b.asset === "USDC")?.amount ?? null;
  async function pay() {
    if (!askedAmount || paying) return;
    setPaying(true); setPayError("");
    try { setPaid((await (await anchor()).pay(record.anchorTransactionId, CASH_ASSET, askedAmount)).txHash); }
    catch (e) { reportClientError(e); setPayError(privateErrorMessage(e)); }
    finally { setPaying(false); }
  }
  return (
    <section className="sb-panel grid gap-5 md:!p-8" aria-labelledby="cash-transfer" data-testid="cash-transfer">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="cash-transfer" className="sb-section-title">{out ? "Cash out" : "Cash in"} with {PARTNER_NAME}</h2>
        <span role="status"><Badge tone={STATUS[record.status].tone}>{STATUS[record.status].label}</Badge></span>
      </div>
      {open.url && record.status === "started" ? (
        <div className="grid gap-3">
          <p className="m-0 text-[15px] text-ink-2">Give your details on the partner&apos;s page. It opens in a new tab; keep this one open. It is a test: don&apos;t enter real personal details.</p>
          <div><a className="sb-btn sb-btn-primary" href={open.url} target="_blank" rel="noopener noreferrer">Continue at the partner <ExternalLink size={16} aria-hidden /><span className="sb-sr-only">(opens in a new tab)</span></a></div>
        </div>
      ) : null}
      {!open.url && !latest && !done ? <p className="m-0 text-[15px] text-ink-2">This is the last status we saved. Ask the partner for the current one; your wallet may ask you to sign in to it.</p> : null}
      {latest?.message ? <p className="sb-break m-0 text-[15px] text-ink-2">The partner says: {latest.message}</p> : null}
      {readError ? <p className="sb-field-error m-0" role="alert">{readError}</p> : null}
      {!watching && !done ? <div><button type="button" className="sb-btn sb-btn-secondary" onClick={() => { setReadError(""); setWatching(true); }}>Check with the partner</button></div> : null}

      {askedAmount && !paid ? (
        <div className="grid gap-4 border-t border-line pt-5">
          {usdc === undefined && !payError ? <p className="m-0 text-ink-2" role="status">Reading your public balance…</p> : null}
          {usdc !== undefined && short > BigInt(0) ? (
            <div className="grid gap-4" data-testid="cash-move">
              <h3 className="sb-h3 m-0 !text-[18px]">Move {fromUnits(short)} USDC to your public balance</h3>
              <p className="m-0 text-[15px] text-ink-2">The partner is paid from your public balance, which has {usdc ?? "0"} USDC. This move is public: anyone can see your address received it.</p>
              {usdc === null ? <p className="sb-alert m-0" data-tone="warning">Your Stellar account can&apos;t hold USDC yet. Add USDC in your wallet first.</p> : null}
              <UnlockPrivate compact />
              {status.state === "ready" ? <p className="m-0 text-[14px] text-ink-2">{held === null ? "Reading your private balance…" : `Private USDC on this device: ${held}.`}</p> : null}
              <HideSenderToggle checked={hideSender} onChange={(v) => { op.reset(); setHideSender(v); }} disabled={op.busy} />
              <OperationProgress event={op.progress} />
              <OperationError op={op} />
              <div><button type="button" className="sb-btn sb-btn-primary" disabled={status.state !== "ready" || op.busy || !!op.unconfirmed || usdc === null} aria-busy={op.busy}
                onClick={() => void op.run((c, onProgress) => c.withdraw(address, "USDC", fromUnits(short), { onProgress, hideSender }))}>Move to public balance</button></div>
            </div>
          ) : null}
          {op.receipt ? <ConfirmedReceipt receipt={op.receipt} /> : null}
          {usdc !== undefined && short <= BigInt(0) ? (
            <div className="grid gap-4" data-testid="cash-pay">
              <h3 className="sb-h3 m-0 !text-[18px]">Pay the partner</h3>
              <Receipt rows={[{ label: "To", value: PARTNER_NAME, visibility: "public" }, { label: "Amount", value: `${askedAmount} USDC`, visibility: "public" }]} />
              <div><button type="button" className="sb-btn sb-btn-primary" disabled={paying} aria-busy={paying} onClick={() => void pay()}>{paying ? <><Loader2 size={16} className="animate-spin" aria-hidden /> Approve in your wallet…</> : `Pay ${askedAmount} USDC`}</button></div>
            </div>
          ) : null}
          {payError ? <p className="sb-field-error m-0" role="alert">{payError}</p> : null}
        </div>
      ) : null}
      {paid ? <p className="sb-alert m-0" data-tone="success" role="status">Your payment to the partner is confirmed on Stellar Testnet. <a className="sb-link" href={`https://stellar.expert/explorer/testnet/tx/${paid}`} target="_blank" rel="noreferrer">See it on Stellar Expert</a></p> : null}
      {record.status === "completed" ? <p className="m-0 text-[15px]">{out ? "The partner says your payout is done." : "The partner says it sent the USDC to your Stellar account."}</p> : null}
      {record.status === "failed" ? <p className="m-0 text-[15px]">The partner stopped this transfer. {paid || out ? "If you already paid it, ask the partner about a refund." : "Nothing was added to your balance."}</p> : null}
      {!saved && !done ? <p className="sb-alert m-0" data-tone="warning">We couldn&apos;t save this transfer to your list. Keep this page open until it ends, or note the partner&apos;s reference: <span className="sb-mono sb-break">{record.anchorTransactionId}</span></p> : null}
      <div className="flex flex-wrap gap-3">
        {latest?.moreInfoUrl ? <a className="sb-btn sb-btn-ghost" href={latest.moreInfoUrl} target="_blank" rel="noopener noreferrer">Details at the partner <ExternalLink size={15} aria-hidden /></a> : null}
        <button type="button" className="sb-btn sb-btn-ghost" disabled={op.busy || paying} onClick={onClose}>Back to cash in and out</button>
      </div>
    </section>
  );
}

function Saved({ onOpen }: { onOpen: (t: SavedTransfer) => void }) {
  const [list, setList] = useState<{ state: "loading" } | { state: "error" } | { state: "ready"; items: SavedTransfer[] }>({ state: "loading" });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const ctl = new AbortController();
    savedTransfers(ctl.signal).then((items) => setList({ state: "ready", items }), () => { if (!ctl.signal.aborted) setList({ state: "error" }); });
    return () => ctl.abort();
  }, [revision]);
  return (
    <section className="sb-panel grid gap-4 md:!p-8" aria-labelledby="cash-saved">
      <h2 id="cash-saved" className="sb-section-title">Your transfers</h2>
      {list.state === "loading" ? <span className="sb-skeleton block h-12" role="status" aria-label="Loading your transfers" /> : null}
      {list.state === "error" ? <ErrorState title="Your transfers couldn't be loaded." onRetry={() => { setList({ state: "loading" }); setRevision((n) => n + 1); }}>Nothing was changed.</ErrorState> : null}
      {list.state === "ready" && !list.items.length ? <p className="m-0 text-[15px] text-ink-2">None yet.</p> : null}
      {list.state === "ready" && list.items.length ? (
        <ul className="sb-list rounded-[12px] border border-line" aria-label="Transfers">
          {list.items.map((t) => (
            <li key={t.id} className="sb-row flex-wrap">
              <span className="grid flex-1 gap-0.5"><strong>{t.kind === "withdrawal" ? "Cash out" : "Cash in"}</strong><span className="text-[14px] text-ink-2">{new Date(t.created_at_unix * 1000).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}</span></span>
              <Badge tone={STATUS[t.status].tone}>{STATUS[t.status].label}</Badge>
              <button type="button" className="sb-btn sb-btn-ghost sb-btn-sm" onClick={() => onOpen(t)}>Open</button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
