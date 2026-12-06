"use client";

/**
 * Live SOL/USD price, used to quote the deploy fee in SOL at market price.
 * Falls back to a static estimate if both feeds fail.
 */

const FALLBACK_SOL_USD = 150;

let cached: { price: number; at: number } | null = null;
const TTL_MS = 60_000;

async function fromJupiter(): Promise<number | null> {
  try {
    const res = await fetch("https://price.jup.ag/v6/price?ids=SOL", { cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: { SOL?: { price?: number } } };
    const p = json.data?.SOL?.price;
    return typeof p === "number" && p > 0 ? p : null;
  } catch {
    return null;
  }
}

async function fromCoinGecko(): Promise<number | null> {
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd",
      { cache: "no-store" },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { solana?: { usd?: number } };
    const p = json.solana?.usd;
    return typeof p === "number" && p > 0 ? p : null;
  } catch {
    return null;
  }
}

/** Current SOL price in USD. Cached for 60s. */
export async function getSolPriceUsd(): Promise<number> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.price;
  const price = (await fromJupiter()) ?? (await fromCoinGecko()) ?? FALLBACK_SOL_USD;
  cached = { price, at: Date.now() };
  return price;
}

/** Convert a USD amount to lamports at the given SOL price. */
export function usdToLamports(usd: number, solPriceUsd: number): number {
  if (!(solPriceUsd > 0)) return 0;
  return Math.round((usd / solPriceUsd) * 1_000_000_000);
}

/** Convert lamports to USD at the given SOL price. */
export function lamportsToUsd(lamports: number, solPriceUsd: number): number {
  return (lamports / 1_000_000_000) * solPriceUsd;
}
