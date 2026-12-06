"use client";

import type { WalletAdapter } from '@solana/wallet-adapter-base';
import { generateSigner, lamports, publicKey, transactionBuilder } from '@metaplex-foundation/umi';
import { base58 } from '@metaplex-foundation/umi/serializers';
import { createMint, transferSol } from '@metaplex-foundation/mpl-toolbox';
import { createMetadataAccountV3 } from '@metaplex-foundation/mpl-token-metadata';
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
  DEPLOY_FEE_PER_NAME_USD,
  getChainRpcUrl,
  getRpcUrl,
  getTreasuryAddress,
  isChainConfigured,
  isProgramConfigured,
  type ChainId,
} from './protocol';
import { getSolPriceUsd, usdToLamports } from './price';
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

export function getUmiForWallet(wallet: WalletAdapter): PoofUmi | null {
  try {
    return createPoofUmi(wallet);
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Token families. Simulation until the contracts exist.               */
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

/**
 * Launch a family of 1–10 names on the chosen chain. The first name is the main token.
 *
 * Solana: one transaction creates every SPL mint + metadata and pays the deploy
 * fee (USD→SOL at market price) to the treasury. The family curve program is
 * invoked once its ID is configured; until then this stays in simulation.
 */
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
  if (chainId !== 'solana') return notWired(chainId);

  const adapter = wallet as WalletAdapter;
  const umi = createPoofUmi(adapter);
  const treasury = getTreasuryAddress('solana');
  if (!treasury) throw new Error('Treasury address is not configured.');

  const solPrice = await getSolPriceUsd();
  const feeLamports = usdToLamports(DEPLOY_FEE_PER_NAME_USD * defs.length, solPrice);

  const mints = defs.map(() => generateSigner(umi));
  let builder = transactionBuilder();
  for (let i = 0; i < defs.length; i++) {
    builder = builder.add(
      createMint(umi, {
        mint: mints[i],
        decimals: 6,
        mintAuthority: umi.identity.publicKey,
        freezeAuthority: null,
      }),
    );
    builder = builder.add(
      createMetadataAccountV3(umi, {
        mint: mints[i].publicKey,
        mintAuthority: umi.identity,
        data: {
          name: defs[i].name,
          symbol: defs[i].ticker,
          uri: '',
          sellerFeeBasisPoints: 0,
          creators: null,
          collection: null,
          uses: null,
        },
        isMutable: true,
        collectionDetails: null,
      }),
    );
  }
  if (feeLamports > 0) {
    builder = builder.add(
      transferSol(umi, {
        source: umi.identity,
        destination: publicKey(treasury),
        amount: lamports(feeLamports),
      }),
    );
  }

  const { signature } = await builder.sendAndConfirm(umi);
  const txId = base58.deserialize(signature)[0];
  return { state: createFamily(defs), chain: { chain: chainId, mode, txId } };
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
