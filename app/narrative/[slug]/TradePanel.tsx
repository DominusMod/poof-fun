"use client";

import { useMemo, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import {
  familyPrice,
  familyStatus,
  familySupply,
  fillProgress,
  quoteFamilyBuy,
  quoteFamilySell,
  type FamilyBuyQuote,
  type FamilySellQuote,
  type FamilyState,
} from "@/lib/family";
import { buyFamilyOnChain, sellFamilyOnChain, swapFamilyNameOnChain } from "@/lib/program";
import { CHAINS, FAMILY_SUPPLY_CAP, type ChainId } from "@/lib/protocol";
import { fmtPct, fmtPrice, fmtTokens, fmtUsd } from "@/lib/format";
import { Card, CardHead, Chip, Field, GhostButton, inputStyle, Notice, PrimaryButton, Stat } from "@/components/ui";

const COLORS = ["var(--tok-a)", "var(--tok-b)", "var(--tok-c)"] as const;
const colorFor = (i: number) => COLORS[i % COLORS.length];

export default function TradePanel({
  initial,
  chain,
}: {
  initial: FamilyState;
  chain: ChainId;
}) {
  const { wallet, connected } = useWallet();
  const { setVisible } = useWalletModal();
  const [state, setState] = useState<FamilyState>(initial);
  const [selected, setSelected] = useState<number>(0);
  const [amount, setAmount] = useState("100");
  const [sellAmount, setSellAmount] = useState("");
  const [swapFrom, setSwapFrom] = useState(0);
  const [swapTo, setSwapTo] = useState(1);
  const [swapAmount, setSwapAmount] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const count = state.names.length;
  const selection = selected >= count ? 0 : selected;
  const price = familyPrice(state);
  const supply = familySupply(state);
  const status = familyStatus(state);
  const fill = Math.round(fillProgress(state) * 100);

  const amountNum = parseFloat(amount);
  const buyQuote: FamilyBuyQuote | null = useMemo(() => {
    if (!isFinite(amountNum) || amountNum <= 0) return null;
    try {
      return quoteFamilyBuy(state, selection, amountNum);
    } catch {
      return null;
    }
  }, [state, selection, amountNum]);

  const sellNum = parseFloat(sellAmount);
  const sellQuote: FamilySellQuote | null = useMemo(() => {
    if (!isFinite(sellNum) || sellNum <= 0) return null;
    try {
      return quoteFamilySell(state, selection, sellNum);
    } catch {
      return null;
    }
  }, [state, selection, sellNum]);

  function requireWallet(): boolean {
    if (connected) return true;
    setError("Connect a wallet to trade.");
    setVisible(true);
    return false;
  }

  async function doBuy() {
    setError(null);
    setMessage(null);
    if (!buyQuote) {
      setError("Enter a buy amount above zero.");
      return;
    }
    if (!requireWallet()) return;
    setPending(true);
    try {
      const { state: next, quote, chain: result } = await buyFamilyOnChain(
        chain,
        state,
        selection,
        amountNum,
        wallet?.adapter ?? null,
      );
      setState(next);
      const ticker = next.names[selection].ticker;
      const refund = quote.refund > 0 ? ` ${fmtUsd(quote.refund)} refunded — the family filled up.` : "";
      setMessage(
        `Bought ${fmtTokens(quote.tokensOut)} ${ticker} for ${fmtUsd(quote.grossSpent)}.${refund}` +
          (result.txId ? ` (tx ${result.txId})` : ""),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Buy failed.");
    } finally {
      setPending(false);
    }
  }

  async function doSell() {
    setError(null);
    setMessage(null);
    if (!sellQuote) {
      setError("Enter a sell amount above zero.");
      return;
    }
    if (!requireWallet()) return;
    setPending(true);
    try {
      const { state: next, quote, chain: result } = await sellFamilyOnChain(
        chain,
        state,
        selection,
        sellNum,
        wallet?.adapter ?? null,
      );
      setState(next);
      setMessage(
        `Sold ${fmtTokens(quote.tokensSold)} ${next.names[selection].ticker} for ${fmtUsd(quote.usdOut)} from the shared pot.` +
          (result.txId ? ` (tx ${result.txId})` : ""),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sell failed.");
    } finally {
      setPending(false);
    }
  }

  async function doSwap() {
    setError(null);
    setMessage(null);
    const n = parseFloat(swapAmount);
    if (!isFinite(n) || n <= 0) {
      setError("Enter a swap amount above zero.");
      return;
    }
    if (swapFrom === swapTo) {
      setError("Pick two different names to swap.");
      return;
    }
    if (!requireWallet()) return;
    setPending(true);
    try {
      const { state: next, chain: result } = await swapFamilyNameOnChain(
        chain,
        state,
        swapFrom,
        swapTo,
        n,
        wallet?.adapter ?? null,
      );
      setState(next);
      setMessage(
        `Swapped ${fmtTokens(n)} ${next.names[swapFrom].ticker} for ${fmtTokens(n)} ${next.names[swapTo].ticker} at 1:1. Family supply and price did not change.` +
          (result.txId ? ` (tx ${result.txId})` : ""),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Swap failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* one price, one supply, one pot */}
      <Card>
        <CardHead
          title="Family"
          aside={<Chip>{CHAINS[chain].label}</Chip>}
        />
        <div className="p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Price (all names)" value={fmtPrice(price)} />
            <Stat label="Family supply" value={fmtTokens(supply)} sub={`of ${fmtTokens(FAMILY_SUPPLY_CAP)}`} />
            <Stat label="Pot" value={fmtUsd(state.pot)} sub="pays every sell" />
            <Stat label="Status" value={status === "full" ? "Full" : "Active"} sub={`${fill}% filled`} />
          </div>
          <div
            className="mt-4 h-1.5 w-full overflow-hidden rounded-full"
            style={{ background: "var(--surface-2)" }}
            role="progressbar"
            aria-valuenow={fill}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Family fill ${fill}%`}
          >
            <div
              className="h-full rounded-full"
              style={{ width: `${fill}%`, background: status === "full" ? "var(--up)" : "var(--tok-a)" }}
            />
          </div>
        </div>
      </Card>

      {/* names side by side */}
      <div className={`grid grid-cols-1 gap-4 ${count >= 3 ? "lg:grid-cols-3" : count === 2 ? "lg:grid-cols-2" : ""}`}>
        {state.names.map((n, i) => (
          <Card key={n.ticker}>
            <div className="p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded-full" style={{ background: colorFor(i) }} aria-hidden />
                <span className="font-display text-base font-semibold">{n.ticker}</span>
                {i === 0 && <Chip>#1 main</Chip>}
              </div>
              <div className="mt-1 text-[13px]" style={{ color: "var(--text-2)" }}>{n.name}</div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Stat label="Price" value={fmtPrice(price)} />
                <Stat label="Supply" value={fmtTokens(n.supply)} sub={n.ticker} />
              </div>
              <button
                onClick={() => { setSelected(i); setMessage(null); }}
                aria-pressed={selection === i}
                className="mt-4 h-10 w-full rounded-md border text-sm font-semibold"
                style={
                  selection === i
                    ? { borderColor: colorFor(i), background: "var(--surface-2)", color: "var(--text)" }
                    : { borderColor: "var(--line-2)", background: "transparent", color: "var(--text-2)" }
                }
              >
                {selection === i ? `Selected — you trade ${n.ticker}` : `Select ${n.ticker}`}
              </button>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* buy */}
        <Card>
          <CardHead title="Buy" aside={<Chip>Moves every name</Chip>} />
          <div className="flex flex-col gap-4 p-4 sm:p-5">
            <Field label={`Amount (USD) — buying ${state.names[selection].ticker}`}>
              <input
                type="number"
                min="0"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="tnum w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                style={inputStyle}
              />
              <div className="mt-2 flex gap-1.5">
                {[100, 300, 900].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setAmount(String(p))}
                    className="rounded border px-2.5 py-1 text-xs font-semibold"
                    style={{ borderColor: "var(--line-2)", color: "var(--text-2)" }}
                  >
                    ${p}
                  </button>
                ))}
              </div>
            </Field>

            {buyQuote ? (
              <div className="rounded-md border p-3.5 text-[13px]" style={{ borderColor: "var(--line-2)" }}>
                <div className="mb-2 font-semibold">Before you sign</div>
                <dl className="flex flex-col gap-1.5" style={{ color: "var(--text-2)" }}>
                  <div className="flex justify-between gap-2">
                    <dt>You pay</dt>
                    <dd className="tnum font-semibold" style={{ color: "var(--text)" }}>{fmtUsd(buyQuote.grossSpent)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Fee</dt>
                    <dd className="tnum">{fmtUsd(buyQuote.fee)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Into the pot</dt>
                    <dd className="tnum">{fmtUsd(buyQuote.netToPot)}</dd>
                  </div>
                  <div className="flex justify-between gap-2 border-t pt-1.5" style={{ borderColor: "var(--line)" }}>
                    <dt>You receive</dt>
                    <dd className="tnum font-semibold" style={{ color: colorFor(selection) }}>
                      {fmtTokens(buyQuote.tokensOut)} {state.names[selection].ticker}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Avg fill price</dt>
                    <dd className="tnum">{fmtPrice(buyQuote.avgFillPrice)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Price after (all names)</dt>
                    <dd className="tnum">{fmtPrice(buyQuote.priceAfter)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Price impact</dt>
                    <dd className="tnum" style={{ color: buyQuote.priceImpact > 0.05 ? "var(--down)" : "var(--text)" }}>
                      {fmtPct(buyQuote.priceImpact)}
                    </dd>
                  </div>
                  {buyQuote.refund > 0 && (
                    <div className="flex justify-between gap-2">
                      <dt>Refund (family fills)</dt>
                      <dd className="tnum">{fmtUsd(buyQuote.refund)}</dd>
                    </div>
                  )}
                </dl>
              </div>
            ) : (
              <p className="text-[13px]" style={{ color: "var(--text-3)" }}>
                Enter an amount to see the quote.
              </p>
            )}

            <PrimaryButton onClick={() => void doBuy()} disabled={!buyQuote || pending}>
              {pending ? "Working…" : `Buy ${state.names[selection].ticker}`}
            </PrimaryButton>
          </div>
        </Card>

        {/* sell */}
        <Card>
          <CardHead title="Sell" aside={<Chip>Paid from the pot</Chip>} />
          <div className="flex flex-col gap-4 p-4 sm:p-5">
            <Field label={`Amount (${state.names[selection].ticker} tokens)`}>
              <input
                type="number"
                min="0"
                step="any"
                value={sellAmount}
                onChange={(e) => setSellAmount(e.target.value)}
                placeholder="e.g. 100000"
                className="tnum w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                style={inputStyle}
              />
            </Field>
            {sellQuote ? (
              <div className="rounded-md border p-3.5 text-[13px]" style={{ borderColor: "var(--line-2)" }}>
                <dl className="flex flex-col gap-1.5" style={{ color: "var(--text-2)" }}>
                  <div className="flex justify-between gap-2">
                    <dt>You sell</dt>
                    <dd className="tnum font-semibold" style={{ color: "var(--text)" }}>
                      {fmtTokens(sellQuote.tokensSold)} {state.names[selection].ticker}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 border-t pt-1.5" style={{ borderColor: "var(--line)" }}>
                    <dt>You receive</dt>
                    <dd className="tnum font-semibold" style={{ color: "var(--text)" }}>{fmtUsd(sellQuote.usdOut)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Avg sell price</dt>
                    <dd className="tnum">{fmtPrice(sellQuote.avgSellPrice)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Price after (all names)</dt>
                    <dd className="tnum">{fmtPrice(sellQuote.priceAfter)}</dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className="text-[13px]" style={{ color: "var(--text-3)" }}>
                Nothing is pre-minted — buy a name before you can sell it.
              </p>
            )}
            <GhostButton onClick={() => void doSell()} disabled={!sellQuote || pending}>
              {pending ? "Working…" : `Sell ${state.names[selection].ticker}`}
            </GhostButton>
          </div>
        </Card>
      </div>

      {/* 1:1 swap */}
      {count > 1 && (
        <Card>
          <CardHead title="Swap names 1:1" aside={<Chip>Price does not move</Chip>} />
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end sm:p-5">
            <Field label="From">
              <select
                className="w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                style={inputStyle}
                value={swapFrom}
                onChange={(e) => setSwapFrom(parseInt(e.target.value, 10))}
              >
                {state.names.map((n, i) => (
                  <option key={n.ticker} value={i}>{n.ticker}</option>
                ))}
              </select>
            </Field>
            <Field label="To">
              <select
                className="w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                style={inputStyle}
                value={swapTo}
                onChange={(e) => setSwapTo(parseInt(e.target.value, 10))}
              >
                {state.names.map((n, i) => (
                  <option key={n.ticker} value={i}>{n.ticker}</option>
                ))}
              </select>
            </Field>
            <Field label="Amount (tokens)">
              <input
                type="number"
                min="0"
                step="any"
                value={swapAmount}
                onChange={(e) => setSwapAmount(e.target.value)}
                className="tnum w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                style={inputStyle}
              />
            </Field>
            <GhostButton onClick={() => void doSwap()} disabled={pending}>
              Swap
            </GhostButton>
          </div>
        </Card>
      )}

      {message && <Notice>{message}</Notice>}
      {error && <Notice tone="warn">{error}</Notice>}
    </div>
  );
}
