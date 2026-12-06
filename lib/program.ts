"use client";

import type { WalletAdapter } from '@solana/wallet-adapter-base';
import {
  executeBuy,
  executeCoordinatedSell,
  executeIndependentSell,
  previewBuy,
  type BuyPreview,
  type EngineState,
} from './engine';
import {
  createFamily,
  executeFamilyBuy,
  executeFamilySell,
  executeFamilySwap,
  quoteFamilyBuy,
  type FamilyBuyQuote,
  type FamilySellQuote,
  type FamilyState,
} from './family';
import {
  CHAINS,
  getChainRpcUrl,
  getProgramId,
  getRpcUrl,
  isChainConfigured,
  isProgramConfigured,
  type ChainId,
} from './protocol';
import { createPoofUmi, type PoofUmi } from './umi';

/**
 * Program client — the chain boundary for all poof.fun transactions.
 *
 * Codama + UMI stack: the `*OnChain` functions below call the generated
 * client in `clients/js` with the UMI instance from lib/umi.ts.
 */

export type ExecutionMode = 'simulation' | 'devnet' | 'mainnet';

export function getExecutionMode(): ExecutionMode {
  if (!isProgramConfigured()) return 'simulation';
  const rpc = process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? getRpcUrl();
  if (rpc.includes('devnet')) return 'devnet';
  return 'mainnet';
}

export interface ChainResult {
  mode: ExecutionMode;
  /** Base58 signature of the landed transaction. */
  signature: string | null;
}

/* ------------------------------------------------------------------ */
/* LEGACY (old 3-token design). Kept so existing pages keep working.   */
/* ------------------------------------------------------------------ */

export function previewCoordinatedBuy(
  state: EngineState,
  selected: number,
  amountUsd: number,
): BuyPreview {
  return previewBuy(state, selected, amountUsd);
}

export function getUmiForWallet(wallet: WalletAdapter): PoofUmi | null {
  try {
    return createPoofUmi(wallet);
  } catch {
    return null;
  }
}

export async function executeCoordinatedBuyOnChain(
  state: EngineState,
  selected: number,
  amountUsd: number,
  wallet: WalletAdapter | null,
): Promise<{ state: EngineState; preview: BuyPreview; chain: ChainResult }> {
  const mode = getExecutionMode();
  if (mode === 'simulation' || !wallet) {
    const { state: next, preview } = executeBuy(state, selected, amountUsd);
    return { state: next, preview, chain: { mode: 'simulation', signature: null } };
  }
  // Program deployed: build + send via the Codama-generated client:
  //   const umi = getUmiForWallet(wallet);
  //   const tx = await poofBuy(umi, { narrative, selected, amountUsd, ... }).sendAndConfirm(umi);
  //   const next = await fetchEngineState(umi, narrative);
  //   return { state: next, preview: previewCoordinatedBuy(next, selected, amountUsd), chain: { mode, signature: bs58.encode(tx.signature) } };
  void getProgramId;
  throw new Error('Program not configured — set NEXT_PUBLIC_POOF_PROGRAM_ID.');
}

export async function executeSellOnChain(
  state: EngineState,
  selected: number,
  amountTokens: number,
  sellMode: 'independent' | 'coordinated',
  wallet: WalletAdapter | null,
): Promise<{ state: EngineState; usdOut: number; chain: ChainResult }> {
  const mode = getExecutionMode();
  if (mode === 'simulation' || !wallet) {
    if (sellMode === 'independent') {
      const { state: next, result } = executeIndependentSell(state, selected, amountTokens);
      return { state: next, usdOut: result.usdOut, chain: { mode: 'simulation', signature: null } };
    }
    const { state: next, usdOut } = executeCoordinatedSell(state, selected, amountTokens);
    return { state: next, usdOut, chain: { mode: 'simulation', signature: null } };
  }
  // Build + send sell tx (independent: one pool;
  // coordinated: trader leg + protocol inventory matching legs).
  throw new Error('Program not configured — set NEXT_PUBLIC_POOF_PROGRAM_ID.');
}

/* ------------------------------------------------------------------ */
/* Token families (the new design). Simulation until contracts exist.  */
/* ------------------------------------------------------------------ */

/** A Solana wallet adapter, or any wallet object that exposes an address (EVM). */
export type FamilyWallet = WalletAdapter | { address: string } | null;

export interface FamilyChainResult {
  chain: ChainId;
  mode: ExecutionMode;
  /** Solana signature or EVM transaction hash. Null in simulation. */
  txId: string | null;
}

export function getFamilyExecutionMode(chainId: ChainId): ExecutionMode {
  if (!isChainConfigured(chainId)) return 'simulation';
  const rpc = getChainRpcUrl(chainId);
  if (chainId === 'solana') return rpc.includes('devnet') ? 'devnet' : 'mainnet';
  return rpc.includes('testnet') || rpc.includes('sepolia') ? 'devnet' : 'mainnet';
}

function notWired(chainId: ChainId): never {
  throw new Error(`${CHAINS[chainId].label} contract calls are not wired yet.`);
}

export function previewFamilyBuy(
  state: FamilyState,
  nameIndex: number,
  amountUsd: number,
): FamilyBuyQuote {
  return quoteFamilyBuy(state, nameIndex, amountUsd);
}

/** Launch a family of 1–10 names on the chosen chain. The first name is the main token. */
export async function launchFamilyOnChain(
  chainId: ChainId,
  defs: { name: string; ticker: string }[],
  wallet: FamilyWallet,
): Promise<{ state: FamilyState; chain: FamilyChainResult }> {
  const mode = getFamilyExecutionMode(chainId);
  if (mode === 'simulation' || !wallet) {
    return {
      state: createFamily(defs),
      chain: { chain: chainId, mode: 'simulation', txId: null },
    };
  }
  return notWired(chainId);
}

export async function buyFamilyOnChain(
  chainId: ChainId,
  state: FamilyState,
  nameIndex: number,
  amountUsd: number,
  wallet: FamilyWallet,
): Promise<{ state: FamilyState; quote: FamilyBuyQuote; chain: FamilyChainResult }> {
  const mode = getFamilyExecutionMode(chainId);
  if (mode === 'simulation' || !wallet) {
    const { state: next, quote } = executeFamilyBuy(state, nameIndex, amountUsd);
    return { state: next, quote, chain: { chain: chainId, mode: 'simulation', txId: null } };
  }
  return notWired(chainId);
}

export async function sellFamilyOnChain(
  chainId: ChainId,
  state: FamilyState,
  nameIndex: number,
  amountTokens: number,
  wallet: FamilyWallet,
): Promise<{ state: FamilyState; quote: FamilySellQuote; chain: FamilyChainResult }> {
  const mode = getFamilyExecutionMode(chainId);
  if (mode === 'simulation' || !wallet) {
    const { state: next, quote } = executeFamilySell(state, nameIndex, amountTokens);
    return { state: next, quote, chain: { chain: chainId, mode: 'simulation', txId: null } };
  }
  return notWired(chainId);
}

/** Swap one name for another at 1:1. Price and family supply do not change. */
export async function swapFamilyNameOnChain(
  chainId: ChainId,
  state: FamilyState,
  fromIndex: number,
  toIndex: number,
  amountTokens: number,
  wallet: FamilyWallet,
): Promise<{ state: FamilyState; chain: FamilyChainResult }> {
  const mode = getFamilyExecutionMode(chainId);
  if (mode === 'simulation' || !wallet) {
    const { state: next } = executeFamilySwap(state, fromIndex, toIndex, amountTokens);
    return { state: next, chain: { chain: chainId, mode: 'simulation', txId: null } };
  }
  return notWired(chainId);
}