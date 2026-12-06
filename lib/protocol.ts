/**
 * Single source of truth for poof.fun protocol parameters.
 *
 * UI, engine math, and (future) on-chain contracts must all read from here.
 * Values can be overridden with NEXT_PUBLIC_* env vars; the contracts
 * enforce these on-chain — the UI never trusts its own copy.
 */

/** Total supply across ALL names in one family (not per name). */
export const FAMILY_SUPPLY_CAP = 1_000_000_000;

/** A family holds between 1 and 10 names. The first name is the main token (#1). */
export const MAX_FAMILY_NAMES = 10;
export const MIN_FAMILY_NAMES = 1;

/** One trading fee, taken on buys only, in basis points (100 = 1%). Goes to the treasury. */
export const FAMILY_FEE_BPS = Number(process.env.NEXT_PUBLIC_FAMILY_FEE_BPS ?? 100);

/**
 * Protocol deploy fee per name, in USD. Charged on top of network gas and paid
 * in the chain's native token at market price (e.g. $1.50/name worth of SOL).
 */
export const DEPLOY_FEE_PER_NAME_USD = Number(
  process.env.NEXT_PUBLIC_DEPLOY_FEE_PER_NAME_USD ?? 1.5,
);

/**
 * Rough network gas per name, in USD. A family pays this × name count.
 * Solana: mint + token-account rent + metadata ≈ 0.009 SOL per name.
 * EVM: one ERC-20 deploy ≈ 1M gas. Both are estimates — override per chain.
 */
export const GAS_PER_NAME_USD: Record<ChainId, number> = {
  solana: Number(process.env.NEXT_PUBLIC_GAS_PER_NAME_SOLANA_USD ?? 1.5),
  robinhood: Number(process.env.NEXT_PUBLIC_GAS_PER_NAME_EVM_USD ?? 0.15),
};

/** Curve: price starts here when family supply is 0 (USD). */
export const CURVE_START_PRICE_USD = Number(
  process.env.NEXT_PUBLIC_CURVE_START_PRICE_USD ?? 0.000005,
);

/** Curve: price reaches this when family supply hits the cap (USD). */
export const CURVE_END_PRICE_USD = Number(
  process.env.NEXT_PUBLIC_CURVE_END_PRICE_USD ?? 0.00005,
);

/** Chains a creator can launch on. A family lives on one chain. */
export type ChainId = "solana" | "robinhood";

export const CHAINS: Record<
  ChainId,
  { label: string; nativeSymbol: string; kind: "svm" | "evm" }
> = {
  solana: { label: "Solana", nativeSymbol: "SOL", kind: "svm" },
  robinhood: { label: "Robinhood Chain", nativeSymbol: "ETH", kind: "evm" },
};

export const CHAIN_IDS: ChainId[] = ["solana", "robinhood"];

/** Solana cluster RPC URL (mainnet default). Set NEXT_PUBLIC_SOLANA_RPC_URL to override. */
export function getRpcUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com"
  );
}

/** Deployed Solana program ID once the program exists. Empty until then. */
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

/** Program (Solana) or factory contract (Robinhood Chain) address. Empty until deployed. */
export function getFamilyContract(chain: ChainId): string {
  if (chain === "solana") return getProgramId();
  return process.env.NEXT_PUBLIC_POOF_FACTORY_ADDRESS ?? "";
}

/** RPC URL per chain. Robinhood Chain has no default: set NEXT_PUBLIC_ROBINHOOD_RPC_URL. */
export function getChainRpcUrl(chain: ChainId): string {
  if (chain === "solana") return getRpcUrl();
  return process.env.NEXT_PUBLIC_ROBINHOOD_RPC_URL ?? "";
}

/** True once the chain has a deployed contract configured. */
export function isChainConfigured(chain: ChainId): boolean {
  return getFamilyContract(chain).length > 0;
}

/** Treasury wallet that receives the buy fee and the deploy fee. Empty until set. */
export function getTreasuryAddress(chain: ChainId): string {
  if (chain === "solana") return process.env.NEXT_PUBLIC_TREASURY_SOLANA ?? "";
  return process.env.NEXT_PUBLIC_TREASURY_EVM ?? "";
}

/** What a creator pays to launch: deploy fee + estimated network gas, in USD. */
export function launchCostUsd(chain: ChainId, nameCount: number): {
  deployFee: number;
  gas: number;
  total: number;
} {
  const deployFee = DEPLOY_FEE_PER_NAME_USD * nameCount;
  const gas = GAS_PER_NAME_USD[chain] * nameCount;
  return { deployFee, gas, total: deployFee + gas };
}

export const PROTOCOL_CONFIG = {
  FAMILY_SUPPLY_CAP,
  MIN_FAMILY_NAMES,
  MAX_FAMILY_NAMES,
  FAMILY_FEE_BPS,
  DEPLOY_FEE_PER_NAME_USD,
  GAS_PER_NAME_USD,
  CURVE_START_PRICE_USD,
  CURVE_END_PRICE_USD,
  rpcUrl: getRpcUrl(),
  programId: getProgramId(),
} as const;
