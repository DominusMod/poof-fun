import type { FamilyState } from "./family";
import type { ChainId } from "./protocol";

/**
 * A family is the launch unit: 1–10 names that share one price, one supply
 * count and one pot. Index 0 is the main token (#1).
 */
export interface FamilyName {
  name: string;
  ticker: string;
  /** Tokens of this name in circulation. */
  supply: number;
  /** Holders of this name. The family contract adds them up. */
  holders: number;
}

export interface Family {
  slug: string;
  /** Family name, e.g. "POOF". */
  name: string;
  /** The narrative the creator entered at launch. */
  description: string;
  chain: ChainId;
  createdAt: string; // ISO date
  volume24h: number;
  change24h: number; // fraction, e.g. 0.12 = +12%
  names: FamilyName[];
  /** USD held for holders. Always equals the area under the curve. */
  pot: number;
  /** Cumulative fees collected (USD), kept outside the pot. */
  fees: number;
}

export const FAMILY_COLORS = ["var(--tok-a)", "var(--tok-b)", "var(--tok-c)"] as const;
export const FAMILY_COLOR_HEX = ["#f5820b", "#4f8ff7", "#3fce6f"] as const;

/** Family holders: every name counts its own, the family adds them up. */
export function familyHolders(f: Family): number {
  return f.names.reduce((sum, n) => sum + n.holders, 0);
}

/** The engine state for a launched family. */
export function familyStateOf(f: Family): FamilyState {
  return {
    names: f.names.map((n) => ({ ...n })),
    pot: f.pot,
    fees: f.fees,
  };
}

/* ---------- live data (on-chain once the contracts deploy) ---------- */

// Families are served by the contracts. Empty until the first deployment.
export const FAMILIES: Family[] = [];

export function getFamily(slug: string): Family | undefined {
  return FAMILIES.find((f) => f.slug === slug);
}

/* ---------- portfolio (on-chain positions once the contracts deploy) ---------- */

export interface Holding {
  familySlug: string;
  familyName: string;
  ticker: string;
  nameIndex: number;
  balance: number;
  avgCostUsd: number;
}

// Positions are read from chain once the contracts deploy. Empty until then.
export const MOCK_HOLDINGS: Holding[] = [];
