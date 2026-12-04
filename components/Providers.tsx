'use client';

import type { ReactNode } from 'react';
import { ThemeProvider } from './ThemeProvider';
import SolanaProvider from './SolanaProvider';

/**
 * Client-side providers: theme + Solana connection/wallet.
 * Mounted inside <body> from the server root layout.
 */
export default function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <SolanaProvider>{children}</SolanaProvider>
    </ThemeProvider>
  );
}
