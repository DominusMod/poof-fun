"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { createFamily } from "@/lib/family";
import { addLaunch } from "@/lib/launches";
import { launchFamilyOnChain } from "@/lib/program";
import {
  CHAIN_IDS,
  CHAINS,
  CURVE_START_PRICE_USD,
  FAMILY_FEE_BPS,
  FAMILY_SUPPLY_CAP,
  MAX_FAMILY_NAMES,
  MIN_FAMILY_NAMES,
  getTreasuryAddress,
  launchCostUsd,
  type ChainId,
} from "@/lib/protocol";
import { fmtPrice, fmtTokens, fmtUsd } from "@/lib/format";
import { getSolPriceUsd, usdToLamports } from "@/lib/price";
import { Card, CardHead, Chip, Field, inputStyle, Notice, PrimaryButton } from "@/components/ui";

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

interface NameDraft {
  name: string;
  ticker: string;
}

const blankName = (): NameDraft => ({ name: "", ticker: "" });

export default function CreatePage() {
  const router = useRouter();
  const { wallet, connected } = useWallet();
  const { setVisible } = useWalletModal();
  const [chain, setChain] = useState<ChainId>("solana");
  const [familyName, setFamilyName] = useState("");
  const [narrative, setNarrative] = useState("");
  const [nameCount, setNameCount] = useState<number>(3);
  const [names, setNames] = useState<NameDraft[]>(() =>
    Array.from({ length: MAX_FAMILY_NAMES }, blankName),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const visible = names.slice(0, nameCount);
  const cost = launchCostUsd(chain, nameCount);
  const treasury = getTreasuryAddress(chain);
  const [solPrice, setSolPrice] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    getSolPriceUsd().then((p) => alive && setSolPrice(p));
    return () => {
      alive = false;
    };
  }, []);

  const deployLamports = solPrice ? usdToLamports(cost.deployFee, solPrice) : 0;
  const deploySol = deployLamports / 1_000_000_000;

  function setName(i: number, patch: Partial<NameDraft>) {
    setNames((prev) => prev.map((n, j) => (j === i ? { ...n, ...patch } : n)));
  }

  function resize(count: number) {
    setNameCount(count);
    setNames((prev) => Array.from({ length: count }, (_, i) => prev[i] ?? blankName()));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!familyName.trim()) return setError("Give your family a name.");
    const defs = visible.map((n) => ({ name: n.name.trim(), ticker: n.ticker.trim().toUpperCase() }));
    for (let i = 0; i < defs.length; i++) {
      if (!defs[i].name) return setError(`Name ${i + 1} needs a name.`);
      if (!defs[i].ticker) return setError(`Name ${i + 1} needs a ticker.`);
    }
    try {
      createFamily(defs);
    } catch (err) {
      return setError(err instanceof Error ? err.message : "Check the names and tickers.");
    }
    if (!connected) {
      setError("Connect a wallet to sign the launch.");
      setVisible(true);
      return;
    }
    setPending(true);
    try {
      // One transaction creates the family contract and all the name tokens.
      await launchFamilyOnChain(chain, defs, wallet?.adapter ?? null);
      const slug = addLaunch({
        name: familyName.trim(),
        description: narrative.trim() || "A brand-new poof.fun family.",
        chain,
        names: defs,
      });
      router.push(`/narrative/${slug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Launch failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Launch</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-2)" }}>
          One price, one supply count, one pot. Read more in the{" "}
          <Link href="/docs" className="font-semibold underline underline-offset-2">
            docs
          </Link>
          .
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5">
        <Card>
          <CardHead title="Chain" />
          <div className="flex flex-col gap-4 p-4 sm:p-5">
            <Field label="A family lives on one chain">
              <select
                className="w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                style={inputStyle}
                value={chain}
                onChange={(e) => setChain(e.target.value as ChainId)}
              >
                {CHAIN_IDS.map((id) => (
                  <option key={id} value={id}>
                    {CHAINS[id].label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </Card>

        <Card>
          <CardHead title="Family" />
          <div className="flex flex-col gap-4 p-4 sm:p-5">
            <Field label="Family name">
              <input
                className="w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                style={inputStyle}
                placeholder="e.g. POOF"
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
              />
            </Field>
            <Field label="Narrative">
              <textarea
                className="w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                style={inputStyle}
                rows={3}
                placeholder="What ties these names together?"
                value={narrative}
                onChange={(e) => setNarrative(e.target.value)}
              />
            </Field>
          </div>
        </Card>

        <Card>
          <CardHead title="Names" aside={<Chip>{nameCount} of {MAX_FAMILY_NAMES}</Chip>} />
          <div className="flex flex-col gap-4 p-4 sm:p-5">
            <Field label="How many names">
              <select
                className="w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                style={inputStyle}
                value={nameCount}
                onChange={(e) => resize(parseInt(e.target.value, 10))}
              >
                {Array.from({ length: MAX_FAMILY_NAMES }, (_, n) => n + MIN_FAMILY_NAMES).map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "name" : "names"}
                  </option>
                ))}
              </select>
            </Field>
            <p className="text-[13px]" style={{ color: "var(--text-3)" }}>
              The first name is the main token (#1). Each name is its own token with its own
              contract address.
            </p>
          </div>
        </Card>

        {visible.map((n, i) => (
          <Card key={i}>
            <CardHead
              title={`Name ${i + 1}${i === 0 ? " — main token" : ""}`}
              aside={<Chip>{ORDINALS[i]}</Chip>}
            />
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5">
              <Field label="Name">
                <input
                  className="w-full rounded-md border px-3 py-2.5 text-sm outline-none"
                  style={inputStyle}
                  placeholder={i === 0 ? "e.g. POOF" : "e.g. POOF AI"}
                  value={n.name}
                  onChange={(e) => setName(i, { name: e.target.value })}
                />
              </Field>
              <Field label="Ticker">
                <input
                  className="w-full rounded-md border px-3 py-2.5 text-sm uppercase outline-none"
                  style={inputStyle}
                  placeholder={i === 0 ? "POOF" : "POOFAI"}
                  value={n.ticker}
                  onChange={(e) => setName(i, { ticker: e.target.value })}
                />
              </Field>
            </div>
          </Card>
        ))}

        <Card>
          <CardHead title="Launch summary" />
          <div className="p-4 text-[13px] sm:p-5" style={{ color: "var(--text-2)" }}>
            <dl className="flex flex-col gap-1.5">
              <div className="flex justify-between gap-2">
                <dt>Chain</dt>
                <dd className="font-semibold" style={{ color: "var(--text)" }}>{CHAINS[chain].label}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Family</dt>
                <dd className="font-semibold" style={{ color: "var(--text)" }}>{familyName.trim() || "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Names</dt>
                <dd className="font-semibold" style={{ color: "var(--text)" }}>
                  {visible.map((n) => n.ticker.trim().toUpperCase() || "—").join(" · ")}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Starting price (all names)</dt>
                <dd className="tnum">{fmtPrice(CURVE_START_PRICE_USD)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Family supply cap</dt>
                <dd className="tnum">{fmtTokens(FAMILY_SUPPLY_CAP)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Trade fee (buys only)</dt>
                <dd className="tnum">{(FAMILY_FEE_BPS / 100).toFixed(2)}%</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Deploy fee</dt>
                <dd className="tnum">
                  {fmtUsd(cost.deployFee)}
                  {chain === "solana" && solPrice ? ` (${deploySol.toFixed(4)} SOL)` : ""}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Network gas (est., {nameCount} {nameCount === 1 ? "name" : "names"})</dt>
                <dd className="tnum">{fmtUsd(cost.gas)}</dd>
              </div>
              <div className="flex justify-between gap-2 border-t pt-1.5" style={{ borderColor: "var(--line)" }}>
                <dt className="font-semibold" style={{ color: "var(--text)" }}>Total to launch</dt>
                <dd className="tnum font-semibold" style={{ color: "var(--text)" }}>{fmtUsd(cost.total)}</dd>
              </div>
            </dl>
            <p className="mt-3" style={{ color: "var(--text-3)" }}>
              One transaction creates the family contract and all the name tokens. Nothing is
              pre-minted. The deploy fee and the {((FAMILY_FEE_BPS / 100).toFixed(2))}% buy fee go to
              the treasury{treasury ? ` (${treasury.slice(0, 4)}…${treasury.slice(-4)})` : ""}; gas
              goes to the network.
            </p>
          </div>
        </Card>

        {error && <Notice tone="warn">{error}</Notice>}

        <div>
          <PrimaryButton type="submit" disabled={pending}>
            {pending ? "Signing…" : "Deploy"}
          </PrimaryButton>
        </div>
      </form>
    </div>
  );
}
