/**
 * Single source of truth for poof.fun protocol parameters.
 *
 * UI, engine math, and (future) on-chain program must all read from here.
 * Values can be overridden with NEXT_PUBLIC_* env vars; the program
 * enforces these on-chain at mainnet — the UI never trusts its own copy.
 */

/** 1e9 base supply per token, matching a standard 9-decimal mint. */
export const TOKEN_SUPPLY = 1_000_000_000;

/** Protocol fee taken off the top of every buy, in basis points (25 = 0.25%). */
export const PROTOCOL_FEE_BPS =
  Number(process.env.NEXT_PUBLIC_PROTOCOL_FEE_BPS ?? 25);

/** Per-leg fee routed to that token's fee bucket, in basis points (100 = 1%). */
export const LEG_FEE_BPS = Number(process.env.NEXT_PUBLIC_LEG_FEE_BPS ?? 100);

/** Allowed market-cap gap before the UI warns (0.05 = 5%). */
export const GAP_BAND = Number(process.env.NEXT_PUBLIC_GAP_BAND ?? 0.05);

/** Combined market cap at which a narrative graduates off the bonding curve. */
export const GRADUATION_THRESHOLD_USD = Number(
  process.env.NEXT_PUBLIC_GRADUATION_THRESHOLD_USD ?? 20_000,
);

/** Fraction of the threshold at/above which a narrative counts as graduating. */
export const GRADUATING_FRACTION = Number(
  process.env.NEXT_PUBLIC_GRADUATING_FRACTION ?? 0.8,
);

/** Solana cluster RPC URL (mainnet default). Set NEXT_PUBLIC_SOLANA_RPC_URL to override. */
export function getRpcUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com"
  );
}

/** Deployed program ID once the Solana program exists. Empty until then. */
export function getProgramId(): string {
  return process.env.NEXT_PUBLIC_POOF_PROGRAM_ID ?? "";
}

/** Human cluster label derived from the RPC URL. */
export function getClusterLabel(): string {
  const url = getRpcUrl();
  if (url.includes("devnet")) return "devnet";
  if (url.includes("testnet")) return "testnet";
  if (url.includes("mainnet")) return "mainnet-beta";
  return "custom";
}

/** True once a program ID is configured and on-chain calls are possible. */
export function isProgramConfigured(): boolean {
  return getProgramId().length > 0;
}

export const PROTOCOL_CONFIG = {
  TOKEN_SUPPLY,
  PROTOCOL_FEE_BPS,
  LEG_FEE_BPS,
  GAP_BAND,
  GRADUATION_THRESHOLD_USD,
  GRADUATING_FRACTION,
  rpcUrl: getRpcUrl(),
  programId: getProgramId(),
} as const;
