import { createState, type EngineState, type FeeDestination } from "./engine";

export interface NarrativeTokenDef {
  name: string;
  ticker: string;
  feeDestination: FeeDestination;
  startMarketCap: number;
}

export interface Narrative {
  slug: string;
  name: string;
  description: string;
  createdAt: string; // ISO date
  volume24h: number;
  change24h: number; // fraction, e.g. 0.12 = +12%
  holders: number;
  tokens: NarrativeTokenDef[];
  /** One allocation leg per basket token; must total 100. */
  allocation: number[];
}

export const FEE_DESTINATION_LABEL: Record<FeeDestination, string> = {
  holder: "Holder rewards",
  creator: "Creator rewards",
  buyback: "Buyback & burn",
};

export const TOKEN_COLORS = ["var(--tok-a)", "var(--tok-b)", "var(--tok-c)"] as const;
export const TOKEN_COLOR_HEX = ["#f5820b", "#4f8ff7", "#3fce6f"] as const;

/* ---------- bonding-curve graduation (single source: lib/protocol.ts) ---------- */

import { GRADUATING_FRACTION, GRADUATION_THRESHOLD_USD } from "./protocol";

// Re-exported so existing `from "@/lib/mock"` imports keep working.
export { GRADUATING_FRACTION, GRADUATION_THRESHOLD_USD };

export type GraduationStatus = "bonding" | "graduating" | "graduated";

export const GRADUATION_LABEL: Record<GraduationStatus, string> = {
  bonding: "Bonding",
  graduating: "Graduating",
  graduated: "Graduated",
};

/** Total market cap of a narrative at its starting prices. */
export function narrativeStartCap(n: Narrative): number {
  return n.tokens.reduce((s, t) => s + t.startMarketCap, 0);
}

/**
 * Graduation status from combined market cap:
 * - graduated: cap >= threshold (finished the bonding curve)
 * - graduating: cap >= 80% of threshold (about to graduate)
 * - bonding: below that (still early on the curve)
 */
export function graduationStatus(n: Narrative): GraduationStatus {
  const cap = narrativeStartCap(n);
  if (cap >= GRADUATION_THRESHOLD_USD) return "graduated";
  if (cap >= GRADUATION_THRESHOLD_USD * GRADUATING_FRACTION) return "graduating";
  return "bonding";
}

/** Progress toward graduation, 0–1 (capped at 1 once graduated). */
export function graduationProgress(n: Narrative): number {
  if (GRADUATION_THRESHOLD_USD <= 0) return 1;
  return Math.min(narrativeStartCap(n) / GRADUATION_THRESHOLD_USD, 1);
}

/* ---------- live data (on-chain once the program deploys) ---------- */

// Narratives are served by the on-chain program. Empty until the first deployment.
export const NARRATIVES: Narrative[] = [];

export function getNarrative(slug: string): Narrative | undefined {
  return NARRATIVES.find((n) => n.slug === slug);
}

/** Fresh engine state for a narrative (used by the narrative page). */
export function engineFor(n: Narrative): EngineState {
  return createState(n.tokens, n.allocation);
}

/* ---------- portfolio (on-chain positions once the program deploys) ---------- */

export interface Holding {
  narrativeSlug: string;
  narrativeName: string;
  ticker: string;
  tokenIndex: number;
  balance: number;
  avgCostUsd: number;
}

export interface RewardEvent {
  id: string;
  narrativeSlug: string;
  narrativeName: string;
  kind: "holder" | "creator" | "buyback";
  ticker: string;
  amountUsd: number;
  detail: string;
  at: string;
  claimed: boolean;
}

// Positions are read from chain once the program deploys. Empty until then.
export const MOCK_HOLDINGS: Holding[] = [];

// Reward events are read from chain once the program deploys. Empty until then.
export const MOCK_REWARDS: RewardEvent[] = [];
