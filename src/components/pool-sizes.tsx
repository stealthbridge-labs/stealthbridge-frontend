"use client";
import { useEffect, useState } from "react";
import { poolNote, readPoolSizes, type PoolAsset, type PoolSizes } from "@/lib/pool-sizes";

type Read = { state: "loading" } | { state: "done"; sizes: PoolSizes | null };
function usePoolSizes(): Read {
  const [read, setRead] = useState<Read>({ state: "loading" });
  useEffect(() => {
    let live = true;
    void readPoolSizes().then((sizes) => { if (live) setRead({ state: "done", sizes }); });
    return () => { live = false; };
  }, []);
  return read;
}
const number = (n: number | null) => (n === null ? "Unknown" : n.toLocaleString("en"));
const ReadAt = ({ at }: { at: number }) => <time dateTime={new Date(at).toISOString()}>{new Date(at).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}</time>;

/** One pool, next to the choice of which stablecoin to add. */
export function PoolSizeNote({ asset }: { asset: PoolAsset }) {
  const read = usePoolSizes();
  if (read.state === "loading") return <p className="m-0 text-[14px] text-ink-2" role="status">Reading how many deposits this pool has…</p>;
  const deposits = read.sizes?.deposits[asset] ?? null;
  return (
    <p className="m-0 text-[14px] text-ink-2" data-testid="pool-size">
      <strong>Deposits in the {asset} pool: {number(deposits)}.</strong> {poolNote(deposits)}
      {read.sizes && deposits !== null ? <> Read <ReadAt at={read.sizes.readAt} />.</> : null}
    </p>
  );
}

/** Every pool, for the Privacy page. */
export function PoolSizeTable() {
  const read = usePoolSizes();
  const sizes = read.state === "done" ? read.sizes : null;
  return (
    <div className="grid gap-4" data-testid="pool-sizes">
      <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-3" aria-busy={read.state === "loading"}>
        {(["EURC", "USDC", "XLM"] as const).map((asset) => {
          const deposits = sizes?.deposits[asset] ?? null;
          return (
            <li key={asset} className="sb-panel grid content-start gap-2 !p-7" data-testid={`pool-${asset}`}>
              <h3 className="sb-h3 !text-[20px]">{asset} pool</h3>
              {read.state === "loading" ? <p className="text-[15px] text-ink-2">Reading…</p> : <>
                <p className="text-[17px]"><strong>{number(deposits)}</strong>{deposits === null ? "" : deposits === 1 ? " deposit" : " deposits"}</p>
                <p className="text-[15px] text-ink-2">{poolNote(deposits)}</p>
              </>}
            </li>
          );
        })}
      </ul>
      <p className="text-[14px] text-ink-2">
        {sizes ? <>Counted from public Stellar data on <ReadAt at={sizes.readAt} />. </> : null}
        One person can make many deposits, so the number of people is lower.
      </p>
    </div>
  );
}
