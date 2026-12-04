"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MAX_TOKENS,
  MIN_TOKENS,
  assertAllocation,
  defaultAllocation,
  type FeeDestination,
} from "@/lib/engine";
import { addLaunch } from "@/lib/launches";
import { FEE_DESTINATION_LABEL, TOKEN_COLORS } from "@/lib/mock";
import { Card, CardHead, Field, inputStyle, Notice, PrimaryButton } from "@/components/ui";

const FEE_OPTIONS: FeeDestination[] = ["holder", "creator", "buyback"];

function tokenLabel(i: number): string {
  return `Token ${i + 1}`;
}

/** Ordinal words for the first ten token placeholders. */
const ORDINALS = [
  "First",
  "Second",
  "Third",
  "Fourth",
  "Fifth",
  "Sixth",
  "Seventh",
  "Eighth",
  "Ninth",
  "Tenth",
] as const;

interface TokenDraft {
  name: string;
  ticker: string;
  fee: FeeDestination;
  startCap: string;
  alloc: string;
}

const DEFAULT_FEES: FeeDestination[] = ["holder", "creator", "buyback"];

/**
 * Starting caps sized so a fresh basket lands in "bonding" (well under the
 * $20K threshold). Cycles for baskets larger than three.
 */
function defaultStartCap(i: number): string {
  const base = [5000, 4000, 3000][i % 3];
  const scale = Math.floor(i / 3);
  return String(Math.max(500, Math.round(base / (scale + 1))));
}

const blankToken = (i: number, count: number): TokenDraft => ({
  name: "",
  ticker: "",
  fee: DEFAULT_FEES[i % DEFAULT_FEES.length],
  startCap: defaultStartCap(i),
  alloc: String(defaultAllocation(count)[i]),
});

export default function CreatePage() {
  const router = useRouter();
  const [narrativeName, setNarrativeName] = useState("");
  const [narrativeDesc, setNarrativeDesc] = useState("");
  const [tokenCount, setTokenCount] = useState<number>(MAX_TOKENS);
  const [tokens, setTokens] = useState<TokenDraft[]>(() =>
    Array.from({ length: MAX_TOKENS }, (_, i) => blankToken(i, MAX_TOKENS)),
  );
  const [error, setError] = useState<string | null>(null);

  const visible = tokens.slice(0, tokenCount);
  const allocTotal = useMemo(
    () => visible.reduce((s, t) => s + (parseFloat(t.alloc) || 0), 0),
    [visible],
  );
  const allocValid = Math.abs(allocTotal - 100) < 1e-9;

  function setToken(i: number, patch: Partial<TokenDraft>) {
    setTokens((prev) => prev.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  }

  function resizeBasket(count: number) {
    setTokenCount(count);
    setTokens((prev) => {
      const next: TokenDraft[] = Array.from(
        { length: count },
        (_, i) => prev[i] ?? blankToken(i, count),
      );
      const defaults = defaultAllocation(count);
      return next.map((t, i) => ({ ...t, alloc: String(defaults[i]) }));
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!narrativeName.trim()) return setError("Give your narrative a name.");
    for (let i = 0; i < tokenCount; i++) {
      if (!tokens[i].name.trim()) return setError(`Token ${tokenLabel(i)} needs a name.`);
      if (!tokens[i].ticker.trim()) return setError(`Token ${tokenLabel(i)} needs a ticker.`);
      const cap = parseFloat(tokens[i].startCap);
      if (!isFinite(cap) || cap <= 0) return setError(`Token ${tokenLabel(i)} needs a starting market cap above zero.`);
    }
    const alloc = tokens.slice(0, tokenCount).map((t) => parseFloat(t.alloc) || 0);
    try {
      assertAllocation(alloc, tokenCount);
    } catch {
      return setError(`Buy allocation must total 100 percent — currently ${allocTotal.toFixed(2)}%.`);
    }
    const slug = addLaunch({
      name: narrativeName.trim(),
      description: narrativeDesc.trim() || "A brand-new poof.fun narrative.",
      allocation: alloc,
      tokens: tokens.slice(0, tokenCount).map((t) => ({
        name: t.name.trim(),
        ticker: t.ticker.trim().toUpperCase(),
        feeDestination: t.fee,
        startMarketCap: parseFloat(t.startCap),
      })),
    });
    router.push(`/narrative/${slug}`);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Deploy</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-2)" }}>
          Read more about deployment{" "}
          <Link href="/docs/creator-launch-guide" className="font-semibold underline underline-offset-2">
            Docs
          </Link>
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5">
        <Card>
          <CardHead title="Narrative" />
          <div className="flex flex-col gap-4 p-4 sm:p-5">
            <Field label="Name">
              <input
                className="w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                style={inputStyle}
                placeholder="e.g. BREAKTHROUGH ENERGY"
                value={narrativeName}
                onChange={(e) => setNarrativeName(e.target.value)}
              />
            </Field>
            <Field label="Description">
              <textarea
                className="w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                style={inputStyle}
                rows={3}
                placeholder="What ties this basket together?"
                value={narrativeDesc}
                onChange={(e) => setNarrativeDesc(e.target.value)}
              />
            </Field>
          </div>
        </Card>

        <Card>
          <CardHead title="Basket size" />
          <div className="flex flex-col gap-4 p-4 sm:p-5">
            <Field label="Number of tokens">
              <select
                className="w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                style={inputStyle}
                value={tokenCount}
                onChange={(e) => resizeBasket(parseInt(e.target.value, 10))}
              >
                {Array.from({ length: MAX_TOKENS }, (_, n) => n + MIN_TOKENS).map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "token" : "tokens"}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </Card>

        {visible.map((t, i) => (
          <Card key={i}>
            <CardHead
              title={tokenLabel(i)}
              aside={
                <span
                  className="inline-block h-3 w-3 rounded-full"
                  style={{ background: TOKEN_COLORS[i % TOKEN_COLORS.length] }}
                  aria-hidden
                />
              }
            />
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5">
              <Field label="Name">
                <input
                  className="w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                  style={inputStyle}
                  placeholder={`${ORDINALS[i % ORDINALS.length]} token`}
                  value={t.name}
                  onChange={(e) => setToken(i, { name: e.target.value })}
                />
              </Field>
              <Field label="Ticker">
                <input
                  className="w-full rounded-md border px-3 py-2.5 text-sm uppercase outline-none"
                  style={inputStyle}
                  placeholder={ORDINALS[i % ORDINALS.length].toUpperCase()}
                  value={t.ticker}
                  onChange={(e) => setToken(i, { ticker: e.target.value })}
                />
              </Field>
              <Field label="Fee destination">
                <select
                  className="w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                  style={inputStyle}
                  value={t.fee}
                  onChange={(e) => setToken(i, { fee: e.target.value as FeeDestination })}
                >
                  {FEE_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {FEE_DESTINATION_LABEL[f]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Starting market cap (USD)">
                <input
                  type="number"
                  min="1"
                  step="any"
                  className="tnum w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                  style={inputStyle}
                  value={t.startCap}
                  onChange={(e) => setToken(i, { startCap: e.target.value })}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Buy allocation (%)">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    className="tnum w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                    style={inputStyle}
                    value={t.alloc}
                    onChange={(e) => setToken(i, { alloc: e.target.value })}
                  />
                </Field>
              </div>
            </div>
          </Card>
        ))}

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2 p-4 sm:px-5">
            <span className="text-sm font-semibold" style={{ color: "var(--text-2)" }}>
              Total allocation
            </span>
            <span
              className="tnum text-sm font-bold"
              style={{ color: allocValid ? "var(--up)" : "var(--down)" }}
            >
              {allocTotal.toFixed(2)}% {allocValid ? "✓" : "— must total 100%"}
            </span>
          </div>
        </Card>

        {error && (
          <Notice tone="warn">
            {error}
          </Notice>
        )}

        <div>
          <PrimaryButton type="submit">Deploy</PrimaryButton>
        </div>
      </form>
    </div>
  );
}
