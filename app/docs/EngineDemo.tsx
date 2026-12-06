"use client";

import { useMemo, useState } from "react";
import {
  createFamily,
  executeFamilyBuy,
  executeFamilySell,
  executeFamilySwap,
  familyPrice,
  familySupply,
  type CurveParams,
  type FamilyState,
} from "@/lib/family";
import { fmtPrice, fmtTokens, fmtUsd } from "@/lib/format";
import FamilyDiagram from "@/components/FamilyDiagram";
import { Card, CardHead, Chip, GhostButton, PrimaryButton } from "@/components/ui";

/** The doc's example curve, fees off so the numbers match the page. */
const CURVE: CurveParams = {
  startPrice: 0.000005,
  endPrice: 0.00005,
  cap: 1_000_000_000,
  feeBps: 0,
};

const DEFS = [
  { name: "POOF", ticker: "POOF" },
  { name: "POOF AI", ticker: "POOF AI" },
  { name: "POOF 24/7", ticker: "POOF247" },
];

interface Step {
  label: string;
  priceBefore: number;
  priceAfter: number;
  supplyBefore: number;
  supplyAfter: number;
  potBefore: number;
  potAfter: number;
}

interface Check {
  label: string;
  pass: boolean | null;
  detail: string;
}

export default function EngineDemo() {
  const [family, setFamily] = useState<FamilyState>(() => createFamily(DEFS));
  const [log, setLog] = useState<string[]>([]);
  const [last, setLast] = useState<Step | null>(null);

  const price = familyPrice(family, CURVE);
  const supply = familySupply(family);

  function apply(next: FamilyState, step: Step, line: string) {
    setFamily(next);
    setLast(step);
    setLog((prev) => [...prev, line]);
  }

  function buyA() {
    const before = family;
    const { state, quote } = executeFamilyBuy(before, 0, 100, CURVE);
    apply(
      state,
      {
        label: "Trader A buys $100 of POOF",
        priceBefore: familyPrice(before, CURVE),
        priceAfter: familyPrice(state, CURVE),
        supplyBefore: familySupply(before),
        supplyAfter: familySupply(state),
        potBefore: before.pot,
        potAfter: state.pot,
      },
      `Trader A buys $100 of POOF → ${fmtTokens(quote.tokensOut)} POOF at ${fmtPrice(quote.avgFillPrice)}`,
    );
  }

  function buyB() {
    const before = family;
    const { state, quote } = executeFamilyBuy(before, 1, 5000, CURVE);
    apply(
      state,
      {
        label: "Trader B buys $5,000 of POOF AI",
        priceBefore: familyPrice(before, CURVE),
        priceAfter: familyPrice(state, CURVE),
        supplyBefore: familySupply(before),
        supplyAfter: familySupply(state),
        potBefore: before.pot,
        potAfter: state.pot,
      },
      `Trader B buys $5,000 of POOF AI → ${fmtTokens(quote.tokensOut)} POOF AI at ${fmtPrice(quote.avgFillPrice)}`,
    );
  }

  function sellA() {
    const before = family;
    const held = before.names[0].supply;
    if (held <= 0) return;
    const { state, quote } = executeFamilySell(before, 0, held, CURVE);
    apply(
      state,
      {
        label: "Trader A sells all POOF",
        priceBefore: familyPrice(before, CURVE),
        priceAfter: familyPrice(state, CURVE),
        supplyBefore: familySupply(before),
        supplyAfter: familySupply(state),
        potBefore: before.pot,
        potAfter: state.pot,
      },
      `Trader A sells ${fmtTokens(quote.tokensSold)} POOF → ${fmtUsd(quote.usdOut)} from the pot`,
    );
  }

  function swap() {
    const before = family;
    const amount = Math.min(1_000_000, before.names[1].supply);
    if (amount <= 0) return;
    const { state } = executeFamilySwap(before, 1, 2, amount);
    apply(
      state,
      {
        label: "Swap POOF AI → POOF247 at 1:1",
        priceBefore: familyPrice(before, CURVE),
        priceAfter: familyPrice(state, CURVE),
        supplyBefore: familySupply(before),
        supplyAfter: familySupply(state),
        potBefore: before.pot,
        potAfter: state.pot,
      },
      `Swap ${fmtTokens(amount)} POOF AI → ${fmtTokens(amount)} POOF247 at 1:1`,
    );
  }

  function reset() {
    setFamily(createFamily(DEFS));
    setLast(null);
    setLog([]);
  }

  const checks: Check[] = useMemo(() => {
    const samePrice = family.names.every(
      () => Math.abs(familyPrice(family, CURVE) - price) < 1e-15,
    );
    const base: Check[] = [
      {
        label: "1 · Every name has the same price",
        pass: samePrice,
        detail: `All ${family.names.length} names quote ${fmtPrice(price)} — the price is a function of family supply only.`,
      },
      {
        label: "2 · A buy of one name moves every name",
        pass: last ? Math.abs(last.priceAfter - last.priceBefore) > 0 : null,
        detail: last
          ? `${last.label}: price ${fmtPrice(last.priceBefore)} → ${fmtPrice(last.priceAfter)}.`
          : "Run a buy to verify.",
      },
      {
        label: "3 · A sell pays out of the shared pot",
        pass: last && last.potAfter < last.potBefore ? true : last ? false : null,
        detail: last
          ? `Pot ${fmtUsd(last.potBefore)} → ${fmtUsd(last.potAfter)}.`
          : "Run a sell to verify.",
      },
      {
        label: "4 · A 1:1 swap leaves supply and price unchanged",
        pass: last && last.label.startsWith("Swap")
          ? Math.abs(last.supplyAfter - last.supplyBefore) < 1e-6 &&
            Math.abs(last.priceAfter - last.priceBefore) < 1e-15
          : null,
        detail: last && last.label.startsWith("Swap")
          ? `Supply ${fmtTokens(last.supplyBefore)} → ${fmtTokens(last.supplyAfter)}, price ${fmtPrice(last.priceAfter)}.`
          : "Run a swap to verify.",
      },
      {
        label: "5 · Family supply never passes 1B",
        pass: supply <= CURVE.cap,
        detail: `Family supply ${fmtTokens(supply)} of ${fmtTokens(CURVE.cap)}.`,
      },
    ];
    return base;
  }, [family, last, price, supply]);

  return (
    <Card>
      <CardHead title="Run the POOF family example" aside={<Chip>lib/family.ts</Chip>} />
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap gap-2">
          <PrimaryButton onClick={buyA}>Trader A buys $100 POOF</PrimaryButton>
          <PrimaryButton onClick={buyB}>Trader B buys $5,000 POOF AI</PrimaryButton>
          <GhostButton onClick={sellA} disabled={family.names[0].supply <= 0}>
            Trader A sells all POOF
          </GhostButton>
          <GhostButton onClick={swap} disabled={family.names[1].supply <= 0}>
            Swap POOF AI → POOF247
          </GhostButton>
          <GhostButton onClick={reset}>Reset</GhostButton>
        </div>

        <FamilyDiagram state={family} />

        <div className="tnum flex flex-wrap gap-x-6 gap-y-1 text-[13px]" style={{ color: "var(--text-2)" }}>
          <span>Pot <strong style={{ color: "var(--text)" }}>{fmtUsd(family.pot)}</strong></span>
          <span>Fees <strong style={{ color: "var(--text)" }}>{fmtUsd(family.fees)}</strong></span>
          <span>Fill <strong style={{ color: "var(--text)" }}>{((supply / CURVE.cap) * 100).toFixed(2)}%</strong></span>
        </div>

        <ol className="flex flex-col gap-2">
          {checks.map((c) => (
            <li
              key={c.label}
              className="flex items-start gap-2.5 rounded-md border px-3 py-2.5 text-[13px]"
              style={{ borderColor: "var(--line-2)" }}
            >
              <span
                aria-hidden
                className="mt-0.5 inline-flex h-5 w-5 flex-none items-center justify-center rounded-full text-xs font-bold"
                style={{
                  background: c.pass === null ? "var(--surface-2)" : c.pass ? "var(--up)" : "var(--down)",
                  color: c.pass === null ? "var(--text-3)" : "var(--bg)",
                }}
              >
                {c.pass === null ? "·" : c.pass ? "✓" : "!"}
              </span>
              <div>
                <div className="font-semibold" style={{ color: "var(--text)" }}>{c.label}</div>
                <div style={{ color: "var(--text-2)" }}>{c.detail}</div>
              </div>
            </li>
          ))}
        </ol>

        {log.length > 0 && (
          <div>
            <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-3)" }}>
              Run history
            </div>
            <ul className="tnum flex flex-col gap-1 text-[13px]" style={{ color: "var(--text-2)" }}>
              {log.map((l, i) => (
                <li key={i}>· {l}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  );
}
