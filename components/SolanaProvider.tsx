'use client';

import { useCallback, useMemo, type ReactNode } from 'react';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { PhantomWalletAdapter, SolflareWalletAdapter } from '@solana/wallet-adapter-wallets';
import { getRpcUrl } from '@/lib/protocol';

import '@solana/wallet-adapter-react-ui/styles.css';

/**
 * Chain connection + wallet context. Must sit inside <body> (client-only)
 * and above any component that calls useWallet()/useConnection().
 * RPC comes from NEXT_PUBLIC_SOLANA_RPC_URL (mainnet default in lib/protocol).
 */
export default function SolanaProvider({ children }: { children: ReactNode }) {
  const endpoint = useMemo(() => getRpcUrl(), []);
  const wallets = useMemo(
    () => [new PhantomWalletAdapter(), new SolflareWalletAdapter()],
    [],
  );
  // Onboarding happens through the wallet modal, not auto-connect noise.
  // WalletNotSelectedError / WalletNotReadyError ("complete onboarding
  // first") mean no wallet is installed yet — swallow those, surface the rest.
  const onError = useCallback((error: Error) => {
    const name = error?.name ?? '';
    const msg = error?.message ?? '';
    if (
      name === 'WalletNotSelectedError' ||
      name === 'WalletNotReadyError' ||
      msg.includes('not set up yet') ||
      msg.includes('complete onboarding')
    ) {
      return;
    }
    console.error(error);
  }, []);
  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect={false} onError={onError}>
        <WalletModalProvider>{children}</WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
