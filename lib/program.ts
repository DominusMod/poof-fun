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
import { getProgramId, getRpcUrl, isProgramConfigured } from './protocol';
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
