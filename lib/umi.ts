'use client';

import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { walletAdapterIdentity } from '@metaplex-foundation/umi-signer-wallet-adapters';
import type { WalletAdapter } from '@solana/wallet-adapter-base';
import { getRpcUrl } from './protocol';

/**
 * UMI instance bound to the configured RPC + connected wallet.
 * This is the client the Codama-generated program client will use.
 * Re-created per wallet — cheap, no global singleton.
 */
export function createPoofUmi(wallet: WalletAdapter) {
  const umi = createUmi(getRpcUrl());
  umi.use(walletAdapterIdentity(wallet));
  return umi;
}

export type PoofUmi = ReturnType<typeof createPoofUmi>;
